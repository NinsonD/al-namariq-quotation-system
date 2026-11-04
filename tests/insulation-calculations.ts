import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
import ExcelJS from 'exceljs';
import { defaultInsulationQuote, calculateInsulation, insulationDocument, newItem } from '../src/lib/insulation/calculator';
import { generateAlNamariqPDF } from '../src/lib/exporters/pdf-generator';
import { generateAlNamariqExcel } from '../src/lib/exporters/excel-generator';
import { prepareInsulationQuote } from '../src/lib/insulation/storage';
async function main(){
 const q={...defaultInsulationQuote(),quoteNumber:'ANM-INS-2026-000001',pricingMode:'LEGACY' as const,projectName:'Insulation sample',clientName:'Sample customer',salesman:'Sales team'};
 q.items[0]={...q.items[0],unit:'pack',quantity:101,coverage:7.2,allowance:5,rate:120,thickness:50,density:48,conductivity:0.035,application:'Partition infill',facing:'Unfaced',standard:'Refer to manufacturer datasheet'};
 const r=calculateInsulation(q);assert.equal(r.items[0].supplyQuantity,15);assert.equal(r.total,1800);assert.ok(Math.abs(r.items[0].resistance!-0.05/0.035)<1e-10);
 q.items.push({...newItem('accessory','Accessories'),description:'Fixing pins',unit:'piece',quantity:50,rate:0.5});assert.equal(calculateInsulation(q).total,1825);
 assert.throws(()=>calculateInsulation({...q,items:[{...q.items[0],coverage:0}]}));assert.throws(()=>calculateInsulation({...q,items:[{...q.items[0],rate:-1}]}));assert.throws(()=>calculateInsulation({...q,status:'ISSUED',items:[{...q.items[0],rate:0}]}));assert.throws(()=>calculateInsulation({...q,items:[q.items[0],q.items[0]]}));assert.throws(()=>prepareInsulationQuote(q,'SALES'));assert.throws(()=>calculateInsulation({...q,items:[{...q.items[0],quantity:NaN}]}));
 const fractional=calculateInsulation({...q,items:[{...q.items[0],unit:'m2',quantity:10.2,allowance:0}]});assert.equal(fractional.items[0].supplyQuantity,10.2);
 const {meta,system,calc}=insulationDocument(q);assert.equal(calc.grandTotalAed,1825);assert.match(calc.baseItems[0].productName,/50 mm/);assert.match(meta.terms!.join(' '),/No product compliance/);
 mkdirSync('work/insulation',{recursive:true});writeFileSync('work/insulation/quotation-sample.pdf',await generateAlNamariqPDF(meta,system,calc));
 const buffer=await generateAlNamariqExcel(meta,system,calc);const wb=new ExcelJS.Workbook();await wb.xlsx.load(buffer as never);assert.match(String(wb.worksheets[0].getCell('A8').value),/INSULATION/);assert.equal((wb.worksheets[0].getCell('J14').value as ExcelJS.CellFormulaValue).result,1800);writeFileSync('work/insulation/quotation-sample.xlsx',buffer);
 console.log('Insulation quantities, pack rounding, fractional units, R-values, validation, role protection, PDF and Excel checks passed.');
}main();
