import { redirect } from 'next/navigation';
import { requirePageUser } from '@/lib/auth/security';
import { canCreateQuote } from '@/lib/auth/permissions';
import { defaultSkylineQuote } from '@/lib/skyline/calculator';
import SkylineQuoteEditor from '@/components/skyline/SkylineQuoteEditor';

export default async function NewSkylineQuote({ searchParams }: { searchParams: Promise<{ system?: string }> }) {
  const user = await requirePageUser();
  if (!canCreateQuote(user.role)) redirect('/skyline');
  const { system } = await searchParams;
  const initial = defaultSkylineQuote(system === 'SKY-MRH2-045' || system === 'SKY-TILE-PRODUCT' ? system : 'SKY-RGLW-045');
  initial.quoteNumber = 'Assigned on save';
  initial.salesman = user.name;
  return <SkylineQuoteEditor initial={initial} />;
}
