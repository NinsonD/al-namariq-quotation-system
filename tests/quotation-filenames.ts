import assert from 'node:assert/strict';
import { quotationContentDisposition, quotationFilename } from '../src/lib/exporters/filename';

assert.equal(quotationFilename({clientName:'  SRR Star Technical Services L.L.C ',quoteNumber:'ANM-SKY-2026-000012'},'pdf'),'SRR Star Technical Services L.L.C - ANM-SKY-2026-000012.pdf');
assert.equal(quotationFilename({clientName:'',companyName:'Company',projectName:'Project',quoteNumber:'ANM-1'},'xlsx'),'Company - ANM-1.xlsx');
assert.equal(quotationFilename({projectName:'Project',quoteNumber:'ANM-1'},'pdf'),'Project - ANM-1.pdf');
assert.equal(quotationFilename({quoteNumber:'ANM-1'},'pdf'),'ANM-1.pdf');
assert.equal(quotationFilename({clientName:'A/B\r\n"C"',quoteNumber:'ANM-1'},'pdf'),'A B C - ANM-1.pdf');
const header=quotationContentDisposition({clientName:'شركة',quoteNumber:'ANM-1'},'pdf');
assert.ok(header.includes("filename*=UTF-8''%D8%B4"));
assert.ok(!/[\r\n]/.test(header));
assert.ok(quotationFilename({clientName:'Customer',quoteNumber:'ANM-1'},'xlsx','INTERNAL COSTING').endsWith(' - INTERNAL COSTING.xlsx'));
console.log('Quotation filename, fallback, Unicode and safe-header checks passed.');
