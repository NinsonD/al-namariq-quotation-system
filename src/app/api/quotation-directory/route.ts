import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {requireApiUser} from '@/lib/auth/security';
import {canCreateQuote,canManagePrices} from '@/lib/auth/permissions';
import {customerDirectorySchema,productDirectorySchema} from '@/lib/quotation/directory';
import prisma from '@/lib/db';

const requestSchema=z.discriminatedUnion('type',[
 z.object({type:z.literal('customer'),id:z.string().max(100).optional(),updatedAt:z.iso.datetime().optional(),data:customerDirectorySchema}).strict(),
 z.object({type:z.literal('product'),id:z.string().max(100).optional(),updatedAt:z.iso.datetime().optional(),data:productDirectorySchema}).strict(),
]);
export async function GET(req:NextRequest){
 const user=await requireApiUser(req);if(user instanceof NextResponse)return user;
 if(!canCreateQuote(user.role))return NextResponse.json({error:'You do not have access to these records.'},{status:403});
 const includeInactive=user.role==='ADMIN'&&req.nextUrl.searchParams.get('all')==='1';
 try{const [customers,products]=await Promise.all([
  prisma.customerDirectory.findMany({where:includeInactive?{}:{active:true},orderBy:{name:'asc'},take:1000}),
  prisma.quotationProduct.findMany({where:includeInactive?{}:{active:true},orderBy:{description:'asc'},take:1000}),
 ]);return NextResponse.json({customers,products},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'The directories are unavailable. Try again later.'},{status:503});}
}
export async function POST(req:NextRequest){
 const user=await requireApiUser(req);if(user instanceof NextResponse)return user;
 if(!canManagePrices(user.role))return NextResponse.json({error:'Only an administrator can change directory records.'},{status:403});
 const result=requestSchema.safeParse(await req.json().catch(()=>null));
 if(!result.success)return NextResponse.json({error:'Check all required fields, the rate and the effective date.'},{status:400});
 const value=result.data;if(value.id&&!value.updatedAt)return NextResponse.json({error:'Reload this record before saving.'},{status:409});
 try{
  if(value.type==='customer'){
   if(!value.id)return NextResponse.json(await prisma.customerDirectory.create({data:value.data}),{status:201});
   const changed=await prisma.customerDirectory.updateMany({where:{id:value.id,updatedAt:new Date(value.updatedAt!)},data:value.data});
   if(!changed.count)return NextResponse.json({error:'This record changed. Reload it before saving.'},{status:409});
   return NextResponse.json(await prisma.customerDirectory.findUnique({where:{id:value.id}}));
  }
  if(!value.id)return NextResponse.json(await prisma.quotationProduct.create({data:value.data}),{status:201});
  const changed=await prisma.quotationProduct.updateMany({where:{id:value.id,updatedAt:new Date(value.updatedAt!)},data:value.data});
  if(!changed.count)return NextResponse.json({error:'This record changed. Reload it before saving.'},{status:409});
  return NextResponse.json(await prisma.quotationProduct.findUnique({where:{id:value.id}}));
 }catch{return NextResponse.json({error:'Could not save the record. Please try again.'},{status:503});}
}
