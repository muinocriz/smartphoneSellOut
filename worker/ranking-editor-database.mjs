import '../js/iso-sales-week.js';
import '../js/brand-utils.js';
import SalesSeries from '../js/sales-series.js';
import CsvUtils from '../js/csv-utils.js';
import { EditorError, readEditorSheet, saveEditorRelease } from './sales-editor-database.mjs';

const { HEADER, col, parseCSV } = SalesSeries;
const BrandUtils = globalThis.BrandUtils;
const DATASET_FIELDS = [...HEADER.slice(0, col.rank), ...HEADER.slice(col.fit_k)];
const ENTRY_FIELDS = ['dataset_id', ...HEADER.slice(col.rank, col.fit_k)];
const DATASET_NUMBERS = new Set(['top_n', 'actual_count', 'calibration_count', 'accepted_count']);

function validateRanking(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.some(row =>
    !Array.isArray(row) || row.length !== HEADER.length ||
    row.some(value => typeof value !== 'string' || value.includes('\0')))) {
    throw new EditorError(400, '需要完整的一期榜单。');
  }
  try {
    const csv = CsvUtils.stringifyCSV([HEADER, ...rows], { eol: '\n', headerQuote: 'minimal' });
    const parsed = parseCSV(csv);
    if (parsed.some(row => row[col.dataset_id] !== parsed[0][col.dataset_id])) {
      throw new Error('每次只能保存同一来源、系列和周期的一期榜单。');
    }
    return parsed;
  } catch (error) {
    throw new EditorError(400, error.message);
  }
}

function rankingStatements(db, rows) {
  const row = rows[0];
  const update = DATASET_FIELDS.slice(1).map(field => field + ' = excluded.' + field);
  const dataset = db.prepare(`
    INSERT INTO ranking_datasets (${DATASET_FIELDS.join(', ')})
    VALUES (${DATASET_FIELDS.map(() => '?').join(', ')})
    ON CONFLICT (dataset_id) DO UPDATE SET ${update.join(', ')}
  `).bind(...DATASET_FIELDS.map(field => {
    const value = row[col[field]];
    // The original schema requires an integer; the public query exposes an unspecified TOP as null.
    return DATASET_NUMBERS.has(field) ? Number(value) : value;
  }));
  const remove = db.prepare('DELETE FROM ranking_entries WHERE dataset_id = ?').bind(row[col.dataset_id]);
  const insert = db.prepare(`
    INSERT INTO ranking_entries (${ENTRY_FIELDS.join(', ')})
    VALUES (${ENTRY_FIELDS.map(() => '?').join(', ')})
  `);
  return [dataset, remove, ...rows.map(entry => insert.bind(
    ...ENTRY_FIELDS.map(field => field === 'rank' ? Number(entry[col[field]]) : entry[col[field]])
  ))];
}

export function rankingPatchStatements(db, datasets) {
  const ids = new Set();
  return datasets.flatMap(dataset => {
    const rows = validateRanking(dataset);
    const id = rows[0][col.dataset_id];
    if (ids.has(id)) throw new EditorError(400, '同一榜单重复出现在 GitHub 同步中。');
    ids.add(id);
    return rankingStatements(db, rows);
  });
}

async function editRankingModels(db, readQuery, email, input) {
  if (!Number.isSafeInteger(input.revision) || input.revision < 0 || !Array.isArray(input.edits)) {
    throw new EditorError(400, '缺少有效的榜单版本或机型修改列表。');
  }
  const seen = new Set();
  const normalizedEdits = input.edits.map((item, index) => {
    const datasetId = item?.dataset_id;
    const rank = item?.rank;
    const model = typeof item?.model === 'string' ? item.model.trim() : '';
    if (typeof datasetId !== 'string' || !datasetId || datasetId.includes('\0') ||
        !Number.isSafeInteger(rank) || rank < 1 || !model || item.model.includes('\0')) {
      throw new EditorError(400, '第 ' + (index + 1) + ' 条榜单机型修改无效。');
    }
    const key = datasetId + '\0' + rank;
    if (seen.has(key)) throw new EditorError(400, '同一期榜单的同一排名重复提交。');
    seen.add(key);
    return { dataset_id: datasetId, rank, model };
  });

  const { revision, data } = await readEditorSheet(db, 'rankings', readQuery);
  const conflict = () => new EditorError(409, '榜单历史已有更新。请重新读取并核对改动后再保存。');
  if (!normalizedEdits.length) return { revision, added: 0, updated: 0, removed: 0, datasets: 0 };

  const byDataset = new Map();
  const byKey = new Map();
  for (const record of data) {
    const row = HEADER.map(field => String(record[field] ?? ''));
    const id = row[col.dataset_id];
    if (!byDataset.has(id)) byDataset.set(id, []);
    byDataset.get(id).push(row);
    byKey.set(id + '\0' + Number(row[col.rank]), row);
  }

  const touchedDatasets = new Set();
  const changed = [];
  for (const edit of normalizedEdits) {
    const row = byKey.get(edit.dataset_id + '\0' + edit.rank);
    if (!row) {
      throw new EditorError(400, '待修改的榜单记录不存在：' + edit.dataset_id + ' / 第 ' + edit.rank + ' 名。');
    }
    const nextBrand = BrandUtils.classify(edit.model, row[col.brand_group]) || row[col.brand_group];
    if (row[col.model] === edit.model && row[col.brand_group] === nextBrand) continue;
    row[col.model] = edit.model;
    row[col.brand_group] = nextBrand;
    touchedDatasets.add(edit.dataset_id);
    changed.push({ dataset_id: edit.dataset_id, rank: edit.rank, model: edit.model, brand_group: nextBrand });
  }

  for (const id of touchedDatasets) {
    validateRanking(byDataset.get(id));
  }

  if (!changed.length) return { revision, added: 0, updated: 0, removed: 0, datasets: 0 };
  if (input.revision !== revision) throw conflict();
  if (input.action === 'review-models') {
    return { revision, added: 0, updated: changed.length, removed: 0, datasets: touchedDatasets.size };
  }

  const savedAt = new Date().toISOString();
  const updateEntry = db.prepare(
    'UPDATE ranking_entries SET model = ?, brand_group = ? WHERE dataset_id = ? AND rank = ?'
  );
  const updateDataset = db.prepare(
    'UPDATE ranking_datasets SET saved_at = ? WHERE dataset_id = ?'
  );
  const statements = [
    ...changed.map(item => updateEntry.bind(item.model, item.brand_group, item.dataset_id, item.rank)),
    ...Array.from(touchedDatasets, id => updateDataset.bind(savedAt, id))
  ];
  const counts = { added: 0, updated: changed.length, removed: 0 };
  const saved = await saveEditorRelease(db, 'rankings', revision, email, counts, statements, conflict);
  return { revision: saved.revision, ...counts, datasets: touchedDatasets.size };
}

export async function publishRanking(db, readQuery, email, input) {
  if (input && ['review-models', 'save-models'].includes(input.action)) {
    return editRankingModels(db, readQuery, email, input);
  }
  if (!input || !['review', 'save'].includes(input.action) ||
      (input.action === 'save' && (!Number.isSafeInteger(input.revision) || input.revision < 0))) {
    throw new EditorError(400, '缺少有效的保存操作或核对版本。');
  }

  const rows = validateRanking(input.rows);
  const id = rows[0][col.dataset_id];
  const { revision, data } = await readEditorSheet(
    db, 'rankings', `SELECT * FROM (${readQuery}) WHERE dataset_id = ? ORDER BY rank`, id
  );
  const unchanged = data.length === rows.length && rows.every((row, index) =>
    HEADER.every((field, column) => field === 'saved_at' || row[column] === String(data[index][field] ?? '')));
  const existingCount = data.length;
  const conflict = () => new EditorError(409, '榜单历史已有更新，请重新核对这期榜单后再保存。');
  if (input.sourceRows !== undefined) {
    const source = validateRanking(input.sourceRows);
    if (source.length !== rows.length || rows.some((row, i) =>
      row.slice(0, col.rank).some((value, j) => value !== source[i][j]) ||
      Number(row[col.rank]) !== Number(source[i][col.rank]) ||
      Number(row[col.pixels]) !== Number(source[i][col.pixels]))) {
      throw new EditorError(400, '重新估算必须沿用原榜单信息、排名和柱长。');
    }
    if (!unchanged) {
      if (!existingCount) throw conflict();
      const current = validateRanking(data.map(record => HEADER.map(field => String(record[field] ?? ''))));
      if (source.length !== current.length || source.some((row, i) =>
        row.some((value, j) => value !== current[i][j]))) throw conflict();
    }
  }
  if (input.action === 'review' || unchanged) return { revision, existingCount, unchanged };

  if (input.revision !== revision) throw conflict();

  const counts = { added: existingCount ? 0 : 1, updated: existingCount ? 1 : 0, removed: 0 };
  const saved = await saveEditorRelease(
    db, 'rankings', revision, email, counts, rankingStatements(db, rows), conflict
  );
  return { revision: saved.revision, existingCount, unchanged: false };
}
