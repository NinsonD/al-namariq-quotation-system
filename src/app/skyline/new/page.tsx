import { redirect, notFound } from 'next/navigation';
import { requirePageUser } from '@/lib/auth/security';
import { canCreateQuote, canEditQuoteItems } from '@/lib/auth/permissions';
import { defaultSkylineQuote, skylineQuoteSchema } from '@/lib/skyline/calculator';
import prisma from '@/lib/db';
import SkylineQuoteEditor from '@/components/skyline/SkylineQuoteEditor';

export default async function NewSkylineQuote({ searchParams }: { searchParams: Promise<{ system?: string; duplicate?: string }> }) {
  const user = await requirePageUser();
  if (!canCreateQuote(user.role)) redirect('/skyline');
  const { system, duplicate } = await searchParams;
  if (duplicate) {
    if (!canEditQuoteItems(user.role)) redirect('/skyline/quotes');
    const source = await prisma.skylineQuotation.findUnique({where:{id:duplicate}});
    if (!source) notFound();
    const quote = skylineQuoteSchema.parse(JSON.parse(source.payload));
    const date = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dubai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    return <SkylineQuoteEditor key={`copy-${source.id}`} initial={{...quote,authorizedBy:'',quoteNumber:'Assigned on save',revision:'0',date,status:'DRAFT'}} />;
  }
  const initial = defaultSkylineQuote(system === 'SKY-MRH2-045' || system === 'SKY-RGLW-045' ? system : 'SKY-TILE-PRODUCT');
  if (!system) initial.items = [{...initial.items[0],productName:'',quantityKind:'manual',manualQuantity:1,unit:'PCS',calculationUnit:'PCS',sellingPrice:null}];
  initial.quoteNumber = 'Assigned on save';
  initial.salesman = user.name;
  return <SkylineQuoteEditor initial={initial} />;
}
