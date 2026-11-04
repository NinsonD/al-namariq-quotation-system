import { notFound } from 'next/navigation';
import { requirePageUser } from '@/lib/auth/security';
import prisma from '@/lib/db';
import { skylineQuoteSchema } from '@/lib/skyline/calculator';
import SkylineQuoteEditor from '@/components/skyline/SkylineQuoteEditor';

export default async function SavedSkylineQuote({ params }: { params: Promise<{ id: string }> }) {
  await requirePageUser();
  const quote = await prisma.skylineQuotation.findUnique({ where: { id: (await params).id } });
  if (!quote) notFound();
  return <SkylineQuoteEditor key={quote.id} id={quote.id} initial={skylineQuoteSchema.parse(JSON.parse(quote.payload))} />;
}
