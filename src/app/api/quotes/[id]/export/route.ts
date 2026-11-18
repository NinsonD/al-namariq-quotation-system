import { requireApiUser } from '@/lib/auth/security';
import { NextRequest, NextResponse } from 'next/server';
import { loadExport } from '@/lib/exporters/load-quote';
import { generateAlNamariqExcel } from '@/lib/exporters/excel-generator';
import { quotationContentDisposition } from '@/lib/exporters/filename';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
export async function GET(_req:NextRequest,{params}:{params:Promise<{id:string}>}){
 const access = await requireApiUser(_req); if (access instanceof NextResponse) return access;
 try{const {id}=await params;const {meta,system,calculation}=await loadExport(id);const logo=await readFile(join(process.cwd(),'public/logo/logo.png'));const data=await generateAlNamariqExcel(meta,system,calculation,logo);return new NextResponse(new Uint8Array(data),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':quotationContentDisposition(meta,'xlsx'),'Cache-Control':'no-store'}});}
 catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Export failed.'},{status:400});}
}
