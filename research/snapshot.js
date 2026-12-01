(function (root) {
  'use strict';
  const namespace = root.SalesResearch;

  function create(fields, rows) {
    const { config, ...publication } = fields;
    const effective = publication.effectivePeriods.join(' / ');
    const csv = [
      [...rows[0], '发布所选区间', '发布图表区间', '发布有效周次'],
      ...rows.slice(1).map(row => [...row, config.selectedRange, config.chartRange, effective])
    ];
    // Match the publication protocol and detach the payload from topic state.
    return JSON.parse(JSON.stringify({schemaVersion: 2, config, ready: true, ...publication, csv}));
  }

  namespace.snapshot = Object.freeze({ create });
})(window);
