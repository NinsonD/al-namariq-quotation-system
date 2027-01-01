import assert from 'node:assert/strict';
import { mkdirSync,writeFileSync } from 'node:fs';
import ExcelJS from 'exceljs';
import { defaultInsulationQuote,newItem,calculateInsulation,insulationSchema,insulationTerms,insulationTermFields,insulationDocument } from '../src/lib/insulation/calculator';
import { insulationPdf,insulationExcel } from '../src/lib/insulation/exporters';
import { amountInWords } from '../src/lib/insulation/words';
async function main(){const q={...defaultInsulationQuote(),roundTotal:true,quoteNumber:'ANM-INS-2026-000001',clientName:'Sample customer',projectName:'',salesman:'Sample salesperson',date:'2026-10-22',items:[{...newItem('one'),description:'SAUDIROCKWOOL PANEL: 150 MM THICK - 128 KG/M3 DENSITY - UNFACED - SIZE: (600MM X 1200MM)',quantity:31000.32,rate:81},{...newItem('two'),description:'SAUDIROCKWOOL PANEL: 150 MM THICK - 50 KG/M3 DENSITY - UNFACED - SIZE: (600MM X 1200MM)',quantity:14001.12,rate:34}]};
const projectOnly=calculateInsulation({...q,clientName:'',projectName:'Project quotation',netAdjustment:-0.04,vatPercent:0,roundTotal:false});assert.equal(projectOnly.total,2987063.96);assert.equal(projectOnly.tax,0);assert.throws(()=>calculateInsulation({...q,clientName:'',projectName:''}));
const oldQuote=JSON.parse(JSON.stringify(q));delete oldQuote.termTitles;
assert.deepEqual(insulationSchema.parse(oldQuote).termTitles,defaultInsulationQuote().termTitles);
const custom={...q,termTitles:{...q.termTitles},validityTerms:'Thirty days'};
custom.pricesTerms='Delivered to your yard.';
for(const {key} of insulationTermFields) custom.termTitles[key]=`Custom ${key}`;
const reopened=insulationSchema.parse(JSON.parse(JSON.stringify(calculateInsulation(custom).data)));
for(const {key} of insulationTermFields){assert.equal(reopened.termTitles[key],custom.termTitles[key]);assert.ok(insulationTerms(reopened).includes(`Custom ${key}: ${custom[key]}`));}
assert.ok(insulationDocument(reopened).meta.terms!.includes(`Custom paymentTerms: ${q.paymentTerms}`));
assert.ok(insulationTerms({...custom,termTitles:{...custom.termTitles,paymentTerms:''}}).includes(q.paymentTerms));
assert.ok(!insulationTerms({...custom,paymentTerms:''}).some(term=>term.startsWith('Custom paymentTerms:')));
assert.throws(()=>insulationSchema.parse({...custom,termTitles:{...custom.termTitles,delivery:'x'.repeat(301)}}));
const customWorkbook=new ExcelJS.Workbook();await customWorkbook.xlsx.load(await insulationExcel(reopened) as never);
const exportedText=JSON.stringify(customWorkbook.worksheets[0].getSheetValues());
for(const {key} of insulationTermFields){assert.ok(exportedText.includes(`Custom ${key}:`));assert.ok(exportedText.includes(custom[key]));}
const customPdf=await insulationPdf(reopened);assert.ok(customPdf.byteLength>0);
const r=calculateInsulation(q);assert.equal(r.items[0].total,2511025.92);assert.equal(r.items[1].total,476038.08);assert.equal(r.total,2987064);assert.equal(r.tax,149353.2);assert.equal(r.grandTotal,3136417.2);assert.equal(r.roundedTotal,3136417);assert.equal(r.roundingAdjustment,-0.2);assert.match(amountInWords(r.roundedTotal),/Three Million, One Hundred and Thirty Six Thousand, Four Hundred and Seventeen/);
assert.equal(calculateInsulation({...q,roundTotal:false}).roundedTotal,3136417.2);assert.equal(calculateInsulation({...q,vatPercent:0}).tax,0);assert.equal(calculateInsulation({...q,items:[{...q.items[0],unit:'pack',quantity:2,coverage:7.2,allowance:10,rate:25}]}).total,50,'Direct packs must use quantity times rate');assert.equal(calculateInsulation({...q,items:[{...q.items[0],quantity:1.25,rate:2.5}]}).total,3.13);
const legacy=JSON.parse(JSON.stringify(q));delete legacy.vatPercent;delete legacy.roundTotal;delete legacy.pricingMode;assert.equal(insulationSchema.parse(legacy).vatPercent,0);assert.equal(insulationSchema.parse(legacy).pricingMode,'LEGACY');assert.equal(calculateInsulation({...q,items:[{...q.items[0],quantity:0.1,rate:0.2}]}).total,0.02);
mkdirSync('work/insulation/erp',{recursive:true});writeFileSync('work/insulation/erp/quotation.pdf',await insulationPdf(q));const buffer=await insulationExcel(q);writeFileSync('work/insulation/erp/quotation.xlsx',Buffer.from(buffer));const wb=new ExcelJS.Workbook();await wb.xlsx.load(buffer as never);assert.deepEqual((wb.worksheets[0].getRow(11).values as unknown[]).slice(1),['S.No.','Description','Qty','UOM','Rate (AED)','Amount (AED)']);assert.equal((wb.worksheets[0].getCell('F12').value as ExcelJS.CellFormulaValue).result,2511025.92);console.log('ERP reference matches both line amounts, net total, tax, grand total, rounded total and amount in words. Direct quantities, legacy defaults and PDF/Excel passed.');}
main();
