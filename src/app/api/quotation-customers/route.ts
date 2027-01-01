import { NextRequest, NextResponse } from 'next/server';
import { requireApiUser } from '@/lib/auth/security';
import { canCreateQuote } from '@/lib/auth/permissions';
import prisma from '@/lib/db';
import type { CustomerSuggestion } from '@/lib/quotation/customer-suggestions';

export async function GET(req:NextRequest){
 const user=await requireApiUser(req);if(user instanceof NextResponse)return user;
 if(!canCreateQuote(user.role))return NextResponse.json({error:'You do not have access to customer suggestions.'},{status:403});
 try{
  const [ins,sky,knauf,directory]=await Promise.all([
   prisma.insulationQuotation.findMany({orderBy:{updatedAt:'desc'},take:300,select:{clientName:true,payload:true,updatedAt:true}}),
   prisma.skylineQuotation.findMany({orderBy:{updatedAt:'desc'},take:300,select:{clientName:true,payload:true,updatedAt:true}}),
   prisma.quotation.findMany({orderBy:{updatedAt:'desc'},take:300,select:{clientName:true,updatedAt:true}}),
   prisma.customerDirectory.findMany({orderBy:{name:'asc'},take:1000}),
  ]);
  const text=(value:unknown)=>typeof value==='string'?value.trim():'';
  const records=[...ins,...sky].flatMap(row=>{try{const p=JSON.parse(row.payload);return [{updatedAt:row.updatedAt,customer:{name:text(row.clientName),address:text(p.customerAddress),trn:text(p.customerTrn),contactPerson:text(p.contactPerson),phone:text(p.contactPhone),email:text(p.contactEmail)}}];}catch{return [];}});
  records.push(...knauf.map(row=>({updatedAt:row.updatedAt,customer:{name:text(row.clientName),address:'',trn:'',contactPerson:'',phone:'',email:''}})));
  records.sort((a,b)=>b.updatedAt.getTime()-a.updatedAt.getTime());
  const unique=new Map<string,CustomerSuggestion>();
  const inactive=new Set(directory.filter(row=>!row.active).map(row=>row.name.trim().toLocaleLowerCase()));
  for(const row of directory){const key=row.name.trim().toLocaleLowerCase();if(row.active&&key&&!unique.has(key))unique.set(key,{name:row.name,address:row.address,trn:row.trn,contactPerson:row.contactPerson,phone:row.phone,email:row.email});}
  for(const row of records){const key=row.customer.name.toLocaleLowerCase();if(key&&!inactive.has(key)&&!unique.has(key))unique.set(key,row.customer);}
  return NextResponse.json({customers:[...unique.values()]},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Could not load customer suggestions.'},{status:503});}
}
