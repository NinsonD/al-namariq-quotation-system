import { Prisma } from '@prisma/client';
import { recordQuotation, insulationSnapshot } from '@/lib/quotation/register';

export async function changeIssuedStatus(tx:Prisma.TransactionClient, previous:{id:string;status:string;payload:string;updatedAt:Date}, status:'DRAFT'|'ISSUED'|'APPROVED'|'REVISED'|'CANCELLED', actor:{id:string;name:string}) {
 if(previous.status==='DRAFT')throw new Error('Issue the draft before using this status control.');
 const payload={...JSON.parse(previous.payload),status};
 const result=await tx.insulationQuotation.updateMany({where:{id:previous.id,updatedAt:previous.updatedAt,status:previous.status},data:{status,payload:JSON.stringify(payload)}});
 if(!result.count)return false;
 const saved=await tx.insulationQuotation.findUniqueOrThrow({where:{id:previous.id}});
 await recordQuotation(tx,insulationSnapshot(saved),actor,'STATUS_CHANGED');
 return true;
}
