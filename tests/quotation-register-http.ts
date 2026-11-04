import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PrismaClient } from '@prisma/client';
import ExcelJS from 'exceljs';
import { defaultSkylineQuote } from '../src/lib/skyline/calculator';
import { allocateSerial, quoteTransaction, serialYear } from '../src/lib/quotation/register';

// This suite deliberately consumes serials, so it may run only against an isolated copy.
assert.ok(process.env.DATABASE_URL?.includes('register-test.db'), 'Use the isolated register-test.db database.');
const db = new PrismaClient(); const base = 'http://localhost:3101';
const marker = `Register QA ${crypto.randomUUID()}`;
async function main() {
  const loginFile = await readFile('work/LOCAL-LOGIN.txt', 'utf8');
  const response = await fetch(base + '/api/auth/login', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: loginFile.match(/Email: (.*)/)![1].trim(), password: loginFile.match(/Password: (.*)/)![1].trim() }) });
  assert.equal(response.status, 200); const cookie = response.headers.get('set-cookie')!.split(';')[0];
  const request = (path: string, method = 'GET', body?: unknown) => fetch(base + path, { method, headers: { Cookie: cookie, Origin: base, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  assert.equal((await fetch(base + '/api/reports/quotations')).status, 401);
  assert.equal((await request('/api/reports/quotations?from=2026-10-22&to=2026-10-21')).status, 400);
  const before = await db.quotationSequence.findMany();
  await assert.rejects(quoteTransaction(async tx => { await allocateSerial(tx, 'SKY'); throw new Error('Rollback test'); }));
  assert.deepEqual(await db.quotationSequence.findMany(), before, 'Failed save must not consume a serial');
  const serials: string[] = []; const skyline: { id: string; data: ReturnType<typeof defaultSkylineQuote> }[] = []; const knauf: string[] = [];
  const skyBody = { ...defaultSkylineQuote(), quoteNumber: 'UNTRUSTED-CLIENT-ID', projectName: marker, clientName: marker, salesman: 'Report QA' };
  const skyResponses = await Promise.all(Array.from({ length: 4 }, () => request('/api/skyline/quotes', 'POST', skyBody)));
  for (const res of skyResponses) { const body = await res.json(); assert.equal(res.status, 201, JSON.stringify(body)); const read = await (await request(`/api/skyline/quotes/${body.id}`)).json(); skyline.push({ id: body.id, data: read.data }); serials.push(read.data.quoteNumber); }
  const catalog = await (await request('/api/catalog')).json();
  const unitPrices = Object.fromEntries(Object.keys(catalog.prices).map(name => [name, 1]));
  const knaufResponses = await Promise.all(Array.from({ length: 3 }, () => request('/api/quotes', 'POST', { quoteNumber: 'FORGED', projectName: marker, clientName: marker, salesman: 'Report QA', systemCode: 'KW111', scaleM2: 100, includeDeflection: false, unitPrices, status: 'DRAFT' })));
  for (const res of knaufResponses) { const body = await res.json(); assert.equal(res.status, 201, JSON.stringify(body)); knauf.push(body.id); serials.push(body.quoteNumber); }
  assert.equal(new Set(serials).size, 7);
  assert.ok(serials.every(serial => new RegExp(`^ANM-(KNF|SKY)-${serialYear()}-\\d{6}$`).test(serial)));
  const skySuffixes = serials.filter(s => s.startsWith('ANM-SKY')).map(s => Number(s.split('-').at(-1))).sort((a, b) => a - b);
  assert.deepEqual(skySuffixes, Array.from({ length: 4 }, (_, index) => skySuffixes[0] + index), 'Concurrent saves produce consecutive unique serials');
  const first = skyline[0];
  assert.equal((await request(`/api/skyline/quotes/${first.id}`, 'PATCH', { ...first.data, quoteNumber: 'RENUMBER-ATTEMPT', date: '2027-01-01', status: 'APPROVED' })).status, 200);
  const reread = await (await request(`/api/skyline/quotes/${first.id}`)).json(); assert.equal(reread.data.quoteNumber, first.data.quoteNumber, 'Serial is immutable');
  assert.equal((await request(`/api/quotes/${knauf[0]}`, 'PUT', { status: 'CANCELLED', quoteNumber: 'RENUMBER' })).status, 200);
  assert.equal((await request(`/api/skyline/quotes/${skyline[1].id}`, 'DELETE')).status, 204);
  const qs = `search=${encodeURIComponent(marker)}`;
  const report = await (await request(`/api/reports/quotations?${qs}`)).json(); assert.equal(report.count, 6);
  const all = await (await request(`/api/reports/quotations?${qs}&deleted=yes`)).json(); assert.equal(all.count, 7); assert.equal(all.deletedCount, 1);
  const rows = await db.quotationRegister.findMany({ where: { projectName: marker } });
  const active = rows.filter(row => !row.deletedAt && row.status !== 'CANCELLED');
  assert.ok(Math.abs(all.totalValue - active.reduce((sum, row) => sum + row.totalAed, 0)) < 1e-8);
  assert.ok(Math.abs(all.approvedValue - active.filter(row => row.status === 'APPROVED').reduce((sum, row) => sum + row.totalAed, 0)) < 1e-8);
  assert.equal((await (await request(`/api/reports/quotations?${qs}&brand=KNF`)).json()).count, 3);
  assert.equal((await (await request(`/api/reports/quotations?${qs}&status=APPROVED`)).json()).count, 1);
  assert.equal((await (await request(`/api/reports/quotations?${qs}&salesperson=Report%20QA`)).json()).count, 6);
  const deleted = rows.find(row => row.sourceId === skyline[1].id)!;
  assert.ok(deleted.deletedAt);
  assert.equal(await db.quotationEvent.count({ where: { registerId: deleted.id, action: 'DELETED' } }), 1);
  const history = await request(`/reports/quotations/${deleted.id}`); assert.equal(history.status, 200); assert.ok((await history.text()).includes('history retained'));
  const csv = await (await request(`/api/reports/quotations?${qs}&deleted=yes&format=csv`)).text(); assert.equal(csv.trim().split('\r\n').length, 8);
  const excel = await request(`/api/reports/quotations?${qs}&deleted=yes&format=xlsx`); assert.equal(excel.status, 200);
  const workbook = new ExcelJS.Workbook(); await workbook.xlsx.load(Buffer.from(await excel.arrayBuffer()) as unknown as Parameters<typeof workbook.xlsx.load>[0]);
  assert.equal(workbook.getWorksheet('Quotations')!.rowCount, 8); assert.equal(workbook.getWorksheet('Summary')!.getCell('B10').value, 7);
  const afterDelete = await request('/api/skyline/quotes', 'POST', skyBody); const afterBody = await afterDelete.json(); assert.equal(afterDelete.status, 201); assert.ok(!serials.includes(afterBody.quoteNumber), 'Deleted serial is never reused');
  const nextYear = await quoteTransaction(tx => allocateSerial(tx, 'GYP', new Date('2027-01-01T00:00:00Z'))); assert.equal(nextYear, 'ANM-GYP-2027-000001');
  const currentYear = await quoteTransaction(tx => allocateSerial(tx, 'GYP', new Date('2026-10-21T00:00:00Z'))); assert.equal(currentYear, 'ANM-GYP-2026-000001');
  console.log('Register HTTP tests passed: concurrent serials, rollback, immutable references, separate years/brands, history/deletion, filters, reconciled totals and complete CSV/Excel exports.');
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
