import { McpServer, createMcpHandler } from '@modelcontextprotocol/server';
import { z } from 'zod';

const ORIGIN = 'https://smartphonesellout.zirconium.workers.dev';
const sheets = ['models', 'tracking', 'rankings', 'market-share'];
const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };

async function read(path) {
  const response = await fetch(ORIGIN + '/api/' + path, { redirect: 'error', cache: 'no-store' });
  if (!response.ok) throw new Error('Public data API HTTP ' + response.status);
  return response.json();
}
const result = value => ({ content: [{ type: 'text', text: JSON.stringify(value) }] });
function createServer() {
  const server = new McpServer({ name: 'smartphone-sales-data', version: '1.0.0' });
  server.registerTool('get_data_status', {
    description: 'Read current public D1 row counts and source URL.',
    inputSchema: z.object({}), annotations
  }, async () => result({ source: ORIGIN, ...(await read('counts')) }));
  server.registerTool('query_sales_data', {
    description: 'Read published D1 rows with exact field filters and pagination. Tracking values are in ten thousand units; respect metric and operator, never treat missing data as zero. Rankings are estimates. Filter fields must be actual column names; values compare as strings. Use offset to retrieve additional rows.',
    inputSchema: z.object({
      table: z.enum(sheets),
      filters: z.record(z.string(), z.string()).optional(),
      offset: z.number().int().min(0).default(0),
      limit: z.number().int().min(1).max(100).default(50)
    }), annotations
  }, async ({ table, filters = {}, offset, limit }) => {
    const payload = await read(table);
    if (!Array.isArray(payload.data)) throw new Error('Invalid public data response');
    const columns = Object.keys(payload.data[0] ?? {});
    if (payload.data.length && Object.keys(filters).some(key => !columns.includes(key))) {
      return { isError: true, ...result({ error: 'Unknown filter field', columns }) };
    }
    const rows = payload.data.filter(row => Object.entries(filters).every(([key, value]) =>
      Object.hasOwn(row, key) && row[key] !== null && String(row[key]) === value));
    const data = rows.slice(offset, offset + limit);
    return result({ source: ORIGIN + '/api/' + table, fetched_at: new Date().toISOString(),
      columns, total: rows.length, offset, next_offset: offset + data.length < rows.length ? offset + data.length : null, data });
  });
  return server;
}
export default createMcpHandler(createServer);
