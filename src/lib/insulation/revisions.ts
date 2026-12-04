import { Prisma } from '@prisma/client';
import { insulationSchema } from './calculator';
import { recordQuotation } from '@/lib/quotation/register';

export function revisionRoot(reference: string) { return reference.replace(/-R\d{2,4}$/, ''); }
export function isIssued(status: string) { return status !== 'DRAFT'; }
export async function createInsulationRevision(tx: Prisma.TransactionClient, id: string, actor: {id:string;name:string}) {
 const source=await tx.insulationQuotation.findUnique({where:{id}});
 if(!source)throw new Error('Quotation not found.');
 if(!['ISSUED','APPROVED','REVISED'].includes(source.status))throw new Error('Issue this quotation before creating a revision.');
 const root=revisionRoot(source.quoteNumber);
 const relatives=await tx.insulationQuotation.findMany({where:{quoteNumber:{startsWith:`${root}-R`}}});
 const siblings=relatives.filter(row=>revisionRoot(row.quoteNumber)===root);
 const open=siblings.find(row=>row.status==='DRAFT');
 if(open)return open;
 const scope=`REVISION-INS-${root}`;
 const high=siblings.reduce((max,row)=>Math.max(max,Number(row.quoteNumber.match(/-R(\d+)$/)?.[1]||0)),0);
 await tx.quotationSequence.upsert({where:{scope},create:{scope,lastNumber:high},update:{}});
 await tx.quotationSequence.updateMany({where:{scope,lastNumber:{lt:high}},data:{lastNumber:high}});
 const sequence=await tx.quotationSequence.update({where:{scope},data:{lastNumber:{increment:1}}});
 if(sequence.lastNumber>9999)throw new Error('Revision limit reached.');
 const quoteNumber=`${root}-R${String(sequence.lastNumber).padStart(2,'0')}`;
 const data=insulationSchema.parse({...JSON.parse(source.payload),quoteNumber,status:'DRAFT',authorizedBy:'',revisionNumber:sequence.lastNumber,revisionOf:root,date:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dubai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())});
 const created=await tx.insulationQuotation.create({data:{quoteNumber,projectName:source.projectName,clientName:source.clientName,systemCode:source.systemCode,status:'DRAFT',payload:JSON.stringify(data),totalAed:source.totalAed,ratePerM2:source.ratePerM2,userId:actor.id}});
 await recordQuotation(tx,{brand:'INS',sourceId:created.id,reference:quoteNumber,projectName:created.projectName,clientName:created.clientName,salesperson:data.salesman,systemCode:created.systemCode,status:'DRAFT',area:data.area,totalAed:created.totalAed,quotedAt:created.createdAt},actor,'REVISION_CREATED',quoteNumber);
 return created;
}
