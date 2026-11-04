import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import ExcelJS from 'exceljs';
import { PDFDocument } from 'pdf-lib';
import { skylineDocument, skylineExcel, skylinePdf, skylineCostingExcel } from '../src/lib/skyline/exporters';
import { defaultSkylineQuote, calculateSkyline } from '../src/lib/skyline/calculator';
import { generateAlNamariqPDF } from '../src/lib/exporters/pdf-generator';
import { generateAlNamariqExcel } from '../src/lib/exporters/excel-generator';
import { calculateQuotation } from '../src/lib/engine/calculator';
import systems from '../src/data/knauf-systems.json';
import type { KnaufSystemDefinition } from '../src/lib/engine/types';
import { quotationDetails } from '../src/lib/exporters/document-details';
async function main() {
 mkdirSync('work/export-branding', {recursive:true});
 for (const code of ['SKY-RGLW-045','SKY-MRH2-045'] as const) {
 const data = {...defaultSkylineQuote(code), quoteNumber:'ANM-SKY-2026-000002',clientName:'Sample customer',projectName:'Ceiling project',salesman:'Sales team',paymentTerms:'As agreed in the confirmed order'};
 const adapted = skylineDocument(data); const expected = calculateSkyline(data);
 assert.equal(adapted.calc.grandTotalAed,expected.total);
 const fields = quotationDetails(adapted.meta, adapted.system, adapted.calc);
 assert.equal(fields.project.length,4);
 assert.equal(fields.technical.length,9);
 assert.equal([...fields.commercial,...fields.project].filter(field=>field.label==='STATUS').length,0);
 const pdf = await skylinePdf(data);const doc=await PDFDocument.load(pdf);assert.equal(doc.getPage(0).getWidth(),595.28);
 writeFileSync(`work/export-branding/${code}.pdf`,pdf);
 const buffer=await skylineExcel(data);const wb=new ExcelJS.Workbook();await wb.xlsx.load(buffer as never);
 assert.equal(wb.worksheets.length,1);const ws=wb.worksheets[0];assert.equal(ws.getCell('A8').value,'OFFICIAL COMMERCIAL QUOTATION');assert.equal(ws.getCell('H11').value,data.quoteNumber);assert.equal(ws.getImages().length,1);
 let contents=''; ws.eachRow(row=>row.eachCell(cell=>{contents+=JSON.stringify(cell.value)}));assert.ok(!/NBM cost|Markup %|Internal costing/.test(contents));
 expected.items.forEach((item,i)=>{assert.equal((ws.getCell(`J${14+i}`).value as ExcelJS.CellFormulaValue).result,item.total)});
 let vatValue: ExcelJS.CellValue | undefined, grossValue: ExcelJS.CellValue | undefined;
 ws.eachRow(row => { if (row.getCell('I').value === 'VAT (5%)') vatValue = row.getCell('J').value; if (row.getCell('I').value === 'TOTAL INCLUDING VAT') grossValue = row.getCell('J').value; });
 const tax = Math.round(expected.total * 5) / 100;
 assert.equal((vatValue as ExcelJS.CellFormulaValue).result, tax);
 assert.equal((grossValue as ExcelJS.CellFormulaValue).result, Math.round((expected.total + tax) * 100) / 100);

 writeFileSync(`work/export-branding/${code}.xlsx`,buffer);
 const internal=new ExcelJS.Workbook();await internal.xlsx.load(await skylineCostingExcel(data) as never);assert.match(String(internal.worksheets[0].getCell('B14').value),/Internal costing/);
 }
 const long = {...defaultSkylineQuote('SKY-MRH2-045'), quoteNumber:'ANM-SKY-2026-000099',projectName:'Long project description '.repeat(12).slice(0,300),clientName:'CUSTOMER'.repeat(37).slice(0,296),salesman:'Salesperson '.repeat(12).slice(0,150),projectCode:'PROJECT'.repeat(14),supplier:'Supplier '.repeat(16),acousticRating:'Acoustic '.repeat(10),fireRating:'Rating '.repeat(13)};
 const longPdf=await skylinePdf(long);
 writeFileSync('work/export-branding/long-details.pdf',longPdf);
 assert.ok((await PDFDocument.load(longPdf)).getPageCount()>=2,'Long metadata can flow onto additional pages');
 const system=systems[0] as KnaufSystemDefinition; const calc=calculateQuotation(system,100,{},false); const meta={quoteNumber:'ANM-KNF-2026-000001',clientName:'Sample customer',projectName:'Partition project',salesman:'Sales team',date:'2026-10-21'};
 writeFileSync('work/export-branding/KNAUF.pdf',await generateAlNamariqPDF(meta,system,calc));
 writeFileSync('work/export-branding/KNAUF.xlsx',await generateAlNamariqExcel(meta,system,calc,readFileSync('public/logo/logo.png')));
 console.log('Shared branding, A4 PDF, customer Excel, totals and separate costing checks passed.');
} main();
