import { notFound } from 'next/navigation';
import { requirePageUser } from '@/lib/auth/security';
import prisma from '@/lib/db';
import { insulationSchema } from '@/lib/insulation/calculator';
import InsulationQuoteEditor from '@/components/insulation/InsulationQuoteEditor';

export default async function SavedInsulationQuote({ params }: { params: Promise<{ id: string }> }) {
  await requirePageUser();
  const quote = await prisma.insulationQuotation.findUnique({ where: { id: (await params).id } });
  if (!quote) notFound();
  return <InsulationQuoteEditor key={quote.id} id={quote.id} initial={insulationSchema.parse(JSON.parse(quote.payload))} />;
}
