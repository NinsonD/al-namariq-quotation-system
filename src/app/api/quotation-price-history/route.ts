import {NextRequest,NextResponse} from 'next/server';
import {requireApiUser} from '@/lib/auth/security';
import {canEditQuoteItems} from '@/lib/auth/permissions';
import prisma from '@/lib/db';
import {unitLabels,itemDescription} from '@/lib/insulation/calculator';

export async function GET(req:NextRequest){
 const user=await requireApiUser(req);if(user instanceof NextResponse)return user;
 if(!canEditQuoteItems(user.role))return NextResponse.json({error:'You do not have access to quotation prices.'},{status:403});
 const search=(req.nextUrl.searchParams.get('q')||'').trim().toLocaleLowerCase();
 if(search.length<2||search.length>100)return NextResponse.json({error:'Enter at least two characters.'},{status:400});
 try{
  const select={quoteNumber:true,status:true,payload:true,updatedAt:true} as const;
  const [ins,sky]=await Promise.all([prisma.insulationQuotation.findMany({take:250,orderBy:{updatedAt:'desc'},select}),prisma.skylineQuotation.findMany({take:250,orderBy:{updatedAt:'desc'},select})]);
  const found:{description:string;unit:string;rate:number;reference:string;status:string;date:string}[]=[];
  for(const [division,rows] of [['ins',ins],['sky',sky]] as const)for(const row of rows){
   if(row.status==='CANCELLED')continue;
   let payload;try{payload=JSON.parse(row.payload);}catch{continue;}
   if(!Array.isArray(payload.items))continue;
   for(const item of payload.items){
    if(!item||typeof item!=='object')continue;
    const description=division==='ins'?itemDescription(item):item.productName;
    const unit=division==='ins'?unitLabels[item.unit]||item.unit:item.unit;
    const rate=division==='ins'?item.rate:item.sellingPrice;
    if(typeof description!=='string'||!description.trim()||description.length>300||!description.toLocaleLowerCase().includes(search)||typeof unit!=='string'||!unit.trim()||unit.length>20||typeof rate!=='number'||!Number.isFinite(rate)||rate<=0||item.pricePending)continue;
    found.push({description,unit,rate,reference:row.quoteNumber,status:row.status,date:row.updatedAt.toISOString().slice(0,10)});
   }
  }
  found.sort((a,b)=>b.date.localeCompare(a.date));
  return NextResponse.json({products:found.slice(0,50)},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Could not load quotation prices.'},{status:503});}
}
