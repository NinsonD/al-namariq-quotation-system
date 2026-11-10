import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiUser } from '@/lib/auth/security';
import { quoteTransaction } from '@/lib/quotation/register';
import { changeIssuedStatus } from '@/lib/insulation/status';
import prisma from '@/lib/db';

const statusSchema=z.object({status:z.enum(['DRAFT','ISSUED','APPROVED','REVISED','CANCELLED'])}).strict();
export async function PATCH(req:NextRequest,{params}:{params:Promise<{id:string}>}) {
 const user=await requireApiUser(req);if(user instanceof NextResponse)return user;
 if(user.role!=='ADMIN')return NextResponse.json({error:'Only administrators can change an issued quotation status.'},{status:403});
 const parsed=statusSchema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:'Select a valid issued quotation status.'},{status:400});
 const {id}=await params;const previous=await prisma.insulationQuotation.findUnique({where:{id}});
 if(!previous)return NextResponse.json({error:'Quotation not found.'},{status:404});
 if(previous.status==='DRAFT')return NextResponse.json({error:'Issue the draft before using this status control.'},{status:409});
 if(previous.status===parsed.data.status)return NextResponse.json({status:previous.status});
 try {
  const changed=await quoteTransaction(tx=>changeIssuedStatus(tx,previous,parsed.data.status,user));
  if(!changed)return NextResponse.json({error:'This quotation changed. Reload before saving.'},{status:409});
  return NextResponse.json({status:parsed.data.status});
 }catch{return NextResponse.json({error:'Could not update the quotation status.'},{status:503});}
}
