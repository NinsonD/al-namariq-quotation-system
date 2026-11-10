import {NextRequest,NextResponse} from 'next/server';
import {requireApiUser} from '@/lib/auth/security';
import {canCreateQuote} from '@/lib/auth/permissions';
import {quoteTransaction} from '@/lib/quotation/register';
import {createInsulationRevision} from '@/lib/insulation/revisions';
export async function POST(req:NextRequest,{params}:{params:Promise<{id:string}>}){
 const user=await requireApiUser(req);if(user instanceof NextResponse)return user;
 if(!canCreateQuote(user.role))return NextResponse.json({error:'You cannot create quotations.'},{status:403});
 const paramsId=(await params).id;
 try{const quote=await quoteTransaction(tx=>createInsulationRevision(tx,(paramsId),user));return NextResponse.json({id:quote.id,quoteNumber:quote.quoteNumber});}
 catch(error){return NextResponse.json({error:error instanceof Error&&['Quotation not found.','Issue this quotation before creating a revision.','Revision limit reached.'].includes(error.message)?error.message:'Could not create revision. Please try again.'},{status:409});}
}
