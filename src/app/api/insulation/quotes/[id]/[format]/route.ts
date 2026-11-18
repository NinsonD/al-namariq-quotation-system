import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireApiUser } from '@/lib/auth/security';
import { insulationSchema } from '@/lib/insulation/calculator';
import { insulationPdf, insulationExcel } from '@/lib/insulation/exporters';
import { quotationContentDisposition } from '@/lib/exporters/filename';
export const runtime='nodejs';
export async function GET(req:NextRequest,{params}:{params:Promise<{id:string;format:string}>}) {
 const user=await requireApiUser(req);if(user instanceof NextResponse)return user;
 const {id,format}=await params;if(!['pdf','export'].includes(format))return new NextResponse(null,{status:404});
 const quote=await prisma.insulationQuotation.findUnique({where:{id}});if(!quote)return new NextResponse(null,{status:404});
 const data=insulationSchema.parse(JSON.parse(quote.payload));
 const bytes=format==='pdf'?await insulationPdf(data):await insulationExcel(data);
 return new NextResponse(new Uint8Array(bytes),{headers:{'Content-Type':format==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':quotationContentDisposition(data,format==='pdf'?'pdf':'xlsx'),'Cache-Control':'no-store'}});
}
