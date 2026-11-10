import assert from 'node:assert/strict';
import prisma from '../src/lib/db';
import {defaultInsulationQuote,insulationSchema} from '../src/lib/insulation/calculator';
import {prepareInsulationQuote} from '../src/lib/insulation/storage';
import {createInsulationRevision} from '../src/lib/insulation/revisions';
import {quoteTransaction} from '../src/lib/quotation/register';
import {insulationPdf,insulationExcel} from '../src/lib/insulation/exporters';
import ExcelJS from 'exceljs';
async function main(){
 if(!process.env.DATABASE_URL?.includes('work/'))throw Error('Use an isolated work database.');
 const actor={id:'production-admin',name:'Revision test'};
 const number=`TEST-REV-${Date.now()}`;
 const input={...defaultInsulationQuote(),quoteNumber:number,clientName:'Revision customer',status:'ISSUED' as const};input.items[0].rate=12;
 const {record}=prepareInsulationQuote(input,'ADMIN');
 const original=await prisma.insulationQuotation.create({data:{...record,userId:actor.id}});
 const first=await quoteTransaction(tx=>createInsulationRevision(tx,original.id,actor));
 assert.equal(first.quoteNumber,number+'-R01');assert.equal(first.status,'DRAFT');
 const payload=insulationSchema.parse(JSON.parse(first.payload));assert.equal(payload.revisionNumber,1);assert.deepEqual(payload.items,input.items);
 const repeat=await quoteTransaction(tx=>createInsulationRevision(tx,original.id,actor));assert.equal(repeat.id,first.id);
 await assert.rejects(()=>quoteTransaction(tx=>createInsulationRevision(tx,first.id,actor)),/Issue this quotation/);
 await prisma.insulationQuotation.update({where:{id:first.id},data:{status:'ISSUED',payload:JSON.stringify({...payload,status:'ISSUED'})}});
 const second=await quoteTransaction(tx=>createInsulationRevision(tx,first.id,actor));assert.equal(second.quoteNumber,number+'-R02');
 const preserved=await prisma.insulationQuotation.findUniqueOrThrow({where:{id:original.id}});assert.equal(preserved.payload,original.payload);assert.equal(preserved.updatedAt.getTime(),original.updatedAt.getTime());
 const wb=new ExcelJS.Workbook();await wb.xlsx.load(await insulationExcel(payload) as never);assert.match(String(wb.worksheets[0].getCell('B8').value),/Revision: R01/);
 assert.ok((await insulationPdf(payload)).length>1000);
 console.log('Revision numbering, draft reuse, issued source preservation and exports passed.');
}
main().finally(()=>prisma.$disconnect());
