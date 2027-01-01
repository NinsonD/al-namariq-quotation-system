import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {defaultInsulationQuote,calculateInsulation} from '../src/lib/insulation/calculator';
import {insulationPdf,insulationExcel} from '../src/lib/insulation/exporters';
import {defaultSkylineQuote,validateSkylineQuote} from '../src/lib/skyline/calculator';
import {skylineFormattedExcel,skylineFormattedPdf} from '../src/lib/skyline/formatted-exporters';
import {latestIssuedVersions,reportFilters,reportWhere} from '../src/lib/quotation/reports';
import {validUntilDate,validityDaysBetween} from '../src/lib/quotation/validity';

async function contents(bytes:Buffer|ArrayBuffer){const wb=new ExcelJS.Workbook();await wb.xlsx.load(bytes as never);const values:string[]=[];wb.worksheets[0].eachRow(row=>row.eachCell(cell=>values.push(String(cell.value))));return values;}
async function main(){
 const ins=defaultInsulationQuote();ins.clientName='Test customer';ins.items[0].description='Test material';
 assert.equal(ins.roundTotal,false);assert.equal(ins.items[0].pricePending,true);assert.equal(calculateInsulation(ins).hasPending,true);
 assert.throws(()=>calculateInsulation({...ins,status:'ISSUED'}),/selling price/);
 let values=await contents(await insulationExcel(ins) as never);assert.ok(values.includes('Pending'));assert.ok(values.includes('Amount: Pending prices'));await writeFile(join(tmpdir(),'anm-ins-pending.pdf'),await insulationPdf(ins));
 const priced={...ins,items:[{...ins.items[0],pricePending:false,rate:12.34}]};const calc=calculateInsulation(priced);assert.equal(calc.roundedTotal,12.96);assert.equal(calculateInsulation({...priced,roundTotal:true}).roundedTotal,13);
 values=await contents(await insulationExcel(priced) as never);assert.ok(!values.includes('Pending'));
 const withTrn={...priced,customerTrn:'123456789012345'};values=await contents(await insulationExcel(withTrn) as never);assert.ok(values.some(x=>x.includes('TRN: 123456789012345')));await writeFile(join(tmpdir(),'anm-ins-trn.pdf'),await insulationPdf(withTrn));
 const sky=defaultSkylineQuote('SKY-TILE-PRODUCT');sky.quoteNumber='TEST';sky.clientName='Customer';sky.items[0].productName='Material';sky.items[0].sellingPrice=null;
 assert.throws(()=>validateSkylineQuote({...sky,status:'ISSUED'}),/selling price/);values=await contents(await skylineFormattedExcel(sky) as never);assert.ok(values.includes('Pending'));assert.ok(values.includes('Amount: Pending prices'));await writeFile(join(tmpdir(),'anm-sky-pending.pdf'),await skylineFormattedPdf(sky));
 sky.customerTrn='123456789012345';values=await contents(await skylineFormattedExcel(sky) as never);assert.ok(values.some(x=>x.includes('TRN: 123456789012345')));await writeFile(join(tmpdir(),'anm-sky-trn.pdf'),await skylineFormattedPdf(sky));
 assert.equal(validUntilDate('2026-12-16',15),'2026-12-31');assert.equal(validityDaysBetween('2026-12-16','2026-12-31'),15);assert.equal(validityDaysBetween('2026-12-16','2026-12-15'),null);
 const q=(reference:string,status:string,deletedAt:Date|null=null)=>({brand:'INS',reference,status,deletedAt,quotedAt:new Date('2027-01-01')});
 const chosen=latestIssuedVersions([q('NBM-2027-0000001','ISSUED'),q('NBM-2027-0000001-R01','ISSUED'),q('NBM-2027-0000001-R02','DRAFT'),q('NBM-2027-0000002','CANCELLED'),q('NBM-2027-0000003','ISSUED',new Date())]);assert.deepEqual(chosen.map(x=>x.reference),['NBM-2027-0000001-R01']);
 const filters=reportFilters.parse({view:'issued'});assert.equal(reportWhere(filters).status,'ISSUED');
 console.log('Pending prices, safe issuance, historical rounding and issued-only reports passed.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
