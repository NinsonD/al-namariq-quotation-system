import { requirePageUser } from '@/lib/auth/security';
import { canCreateQuote, canEditQuoteItems } from '@/lib/auth/permissions';
import { redirect, notFound } from 'next/navigation';
import InsulationQuoteEditor from '@/components/insulation/InsulationQuoteEditor';
import { defaultInsulationQuote, insulationSchema } from '@/lib/insulation/calculator';
import prisma from '@/lib/db';

export default async function NewInsulationQuote({searchParams}:{searchParams:Promise<{duplicate?:string}>}) {
  const user=await requirePageUser();
  if(!canCreateQuote(user.role))redirect('/insulation/quotes');
  const {duplicate}=await searchParams;
  if(duplicate){
    if(!canEditQuoteItems(user.role))redirect('/insulation/quotes');
    const source=await prisma.insulationQuotation.findUnique({where:{id:duplicate}});
    if(!source)notFound();
    const quote=insulationSchema.parse(JSON.parse(source.payload));
    const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dubai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    return <InsulationQuoteEditor key={`copy-${source.id}`} initial={{...quote,roundTotal:false,authorizedBy:'',quoteNumber:'Assigned on save',revisionNumber:0,revisionOf:'',date,status:'DRAFT'}}/>;
  }
  const initial=defaultInsulationQuote();initial.salesman=user.name;
  return <InsulationQuoteEditor initial={initial}/>;
}
