import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import {defaultInsulationQuote,insulationSchema} from '../src/lib/insulation/calculator';
import {insulationExcel} from '../src/lib/insulation/exporters';
import {defaultSkylineQuote,skylineQuoteSchema} from '../src/lib/skyline/calculator';
import {skylineFormattedExcel} from '../src/lib/skyline/formatted-exporters';
import {skylineExcel} from '../src/lib/skyline/exporters';
import {duplicateQuotation} from '../src/lib/quotation/drafts';

async function main(){
 const insulation={...defaultInsulationQuote(),clientName:'Customer'};
 const skyline={...defaultSkylineQuote('SKY-TILE-PRODUCT'),quoteNumber:'TEST',clientName:'Customer'};
 const legacyIns={...insulation} as Partial<typeof insulation>;delete legacyIns.authorizedBy;
 const legacySky={...skyline} as Partial<typeof skyline>;delete legacySky.authorizedBy;
 assert.equal(insulationSchema.parse(legacyIns).authorizedBy,'');assert.equal(skylineQuoteSchema.parse(legacySky).authorizedBy,'');
 const fresh={quoteNumber:'TEST',projectName:'Project',clientName:'Customer',salesman:'Sales',authorizedBy:'Previous authorizer',date:'2026-12-04'};
 assert.equal(duplicateQuotation({calculationVersion:'workbook-v1',clientName:'Customer',projectName:'Project',salesman:'Sales',items:[]},fresh).meta.authorizedBy,'');
 for(const authorizedBy of ['Authorized Person Example','']){
  const i={...insulation,authorizedBy};const s={...skyline,authorizedBy};
  for(const buffer of [await insulationExcel(i),await skylineFormattedExcel(s),await skylineExcel(s)]){
   const wb=new ExcelJS.Workbook();await wb.xlsx.load(buffer as never);let text='';wb.worksheets[0].eachRow(row=>row.eachCell(cell=>{text+=String(cell.value)+'\n';}));
   assert.equal(text.includes('Authorized Person Example'),Boolean(authorizedBy));assert.ok(!text.includes('Acknowledged by:'));
  }
 }
 console.log('Legacy quotations, new duplicates and filled/blank authorizer exports passed.');
}
main().catch(error=>{console.error(error);process.exitCode=1});
