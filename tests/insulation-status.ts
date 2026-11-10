import assert from 'node:assert/strict';
import prisma from '../src/lib/db';
import {defaultInsulationQuote} from '../src/lib/insulation/calculator';
import {prepareInsulationQuote} from '../src/lib/insulation/storage';
import {changeIssuedStatus} from '../src/lib/insulation/status';
import {quoteTransaction} from '../src/lib/quotation/register';
async function main(){
 if(!process.env.DATABASE_URL?.includes('work/'))throw Error('Use isolated test database.');
 const actor={id:'production-admin',name:'Status test'};
 const data={...defaultInsulationQuote(),quoteNumber:`TEST-STATUS-${Date.now()}`,clientName:'Test customer',status:'ISSUED' as const};data.items[0].rate=12;
 const {record}=prepareInsulationQuote(data,'ADMIN');const original=await prisma.insulationQuotation.create({data:{...record,userId:actor.id}});
 assert.equal(await quoteTransaction(tx=>changeIssuedStatus(tx,original,'APPROVED',actor)),true);
 const updated=await prisma.insulationQuotation.findUniqueOrThrow({where:{id:original.id}});
 assert.equal(updated.status,'APPROVED');const before=JSON.parse(original.payload),after=JSON.parse(updated.payload);assert.deepEqual(after,{...before,status:'APPROVED'});
 const registry=await prisma.quotationRegister.findUniqueOrThrow({where:{brand_sourceId:{brand:'INS',sourceId:original.id}},include:{events:true}});assert.equal(registry.status,'APPROVED');assert.equal(registry.events.at(-1)?.action,'STATUS_CHANGED');
 assert.equal(await quoteTransaction(tx=>changeIssuedStatus(tx,original,'CANCELLED',actor)),false);
 await assert.rejects(()=>quoteTransaction(tx=>changeIssuedStatus(tx,{...updated,status:'DRAFT'},'CANCELLED',actor)),/Issue the draft/);
 console.log('Issued status update, immutable content, audit event and stale-write protection passed.');
}main().finally(()=>prisma.$disconnect());
