import {NextRequest,NextResponse} from 'next/server';
import {requireApiUser} from '@/lib/auth/security';
import {canEditQuoteItems} from '@/lib/auth/permissions';
import {validateSkylineQuote} from '@/lib/skyline/calculator';
import {skylineFormattedPdf} from '@/lib/skyline/formatted-exporters';
export async function POST(req:NextRequest){
 const user=await requireApiUser(req);if(user instanceof NextResponse)return user;
 if(!canEditQuoteItems(user.role))return NextResponse.json({error:'You cannot preview an unsaved quotation.'},{status:403});
 try{const body=await req.json();const {data}=validateSkylineQuote({...body,quoteNumber:'UNSAVED PREVIEW',status:'DRAFT'});const bytes=await skylineFormattedPdf(data);return new NextResponse(new Uint8Array(bytes),{headers:{'Content-Type':'application/pdf','Cache-Control':'no-store'}});}catch{return NextResponse.json({error:'Complete the customer and product details before previewing.'},{status:400});}
}
