import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import ExcelJS from 'exceljs';
import { defaultSkylineQuote, skylineQuoteSchema } from '../src/lib/skyline/calculator';
import { skylineFormattedExcel, skylineFormattedPdf } from '../src/lib/skyline/formatted-exporters';

async function main(){
 const original={...defaultSkylineQuote('SKY-TILE-PRODUCT'),quoteNumber:'ANM-SKY-2026-TEST'};
 const legacy={...original} as Partial<typeof original>;delete legacy.customerAddress;
 assert.equal(skylineQuoteSchema.parse(legacy).customerAddress,'');
 for(const [name,address] of [['filled','Warehouse 14, Sharjah'],['blank','']] as const){
  const quote={...original,quoteNumber:'ANM-SKY-2026-TEST',clientName:'Example Customer',customerAddress:address,projectName:'Example Project',supplier:'Example Supplier',brandName:'Example Brand',contactPerson:'Example Attention'};
  const wb=new ExcelJS.Workbook();await wb.xlsx.load(await skylineFormattedExcel(quote) as never);
  const details=String(wb.worksheets[0].getCell('B7').value);
  assert.equal(details.includes('Address:'),Boolean(address));
  if(address){assert.ok(details.includes(`Address: ${address}`));assert.ok(details.indexOf('Customer:')<details.indexOf('Address:'));assert.ok(details.indexOf('Address:')<details.indexOf('Project:'));assert.ok(details.indexOf('Brand:')<details.indexOf('Attention:'));}
  writeFileSync(`tmp/skyline-address-${name}.pdf`,await skylineFormattedPdf(quote));
 }
 console.log('Legacy quote defaults and filled/blank Excel address checks passed.');
}
main();
