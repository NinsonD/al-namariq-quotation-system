import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/lib/db';
import { requirePageUser } from '@/lib/auth/security';
import PageHeader, { StatusIndicator } from '@/components/layout/PageHeader';
import { money, brandNames, dubaiDate } from '@/lib/quotation/reports';

export default async function QuotationTrackingPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageUser();
  const entry = await prisma.quotationRegister.findUnique({ where: { id: (await params).id }, include: { events: { orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] } } });
  if (!entry) notFound();
  const href = entry.brand === 'INS' ? `/insulation/quotes/${entry.sourceId}` : entry.brand === 'SKY' ? `/skyline/quotes/${entry.sourceId}` : `/quotes/${entry.sourceId}`;
  const actions: Record<string, string> = { CREATED: 'Quotation created', IMPORTED: 'Existing quotation added to tracking', UPDATED: 'Quotation updated', STATUS_CHANGED: 'Status changed', DELETED: 'Quotation deleted; history retained' };
  return <div className="space-y-5"><Link className="quote-text-button" href="/reports">← Quotation register</Link><PageHeader title={entry.serialNumber} subtitle={`${brandNames[entry.brand]} · ${entry.reference}`} status={entry.status} actions={!entry.deletedAt && <Link className="quote-button-primary" href={href}>Open quotation</Link>} /><section className="quote-panel grid gap-5 p-5 sm:grid-cols-2 xl:grid-cols-4">{[['Customer', entry.clientName], ['Project', entry.projectName], ['System', entry.systemCode], ['Salesperson', entry.salesperson || '—'], ['Original save date (Dubai)', dubaiDate(entry.quotedAt)], ['Quotation reference', entry.reference], ['Area (m²)', entry.area.toLocaleString('en-AE')], ['Value (AED, excl. VAT)', money(entry.totalAed)]].map(([label, value]) => <div key={label}><p className="text-xs text-slate-500">{label}</p><p className="mt-2 break-words font-medium">{value}</p></div>)}</section>
    {entry.deletedAt && <p role="status" className="quote-panel p-5 text-sm text-red-700">This quotation was deleted on {dubaiDate(entry.deletedAt)}. Its serial number stays reserved and its tracking history is retained.</p>}
    <section className="quote-panel"><h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold">Quotation history</h2><ol className="divide-y divide-slate-100">{entry.events.map(event => { const snapshot = JSON.parse(event.snapshot); return <li key={event.id} className="p-5"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-sm font-semibold">{actions[event.action] || event.action}</h3><time className="text-xs text-slate-500">{event.createdAt.toLocaleString('en-GB', { timeZone: 'Asia/Dubai' })} Dubai</time></div><p className="mt-2 text-sm text-slate-500">By {event.actorName}</p><div className="mt-3 flex flex-wrap gap-4 text-sm"><StatusIndicator status={snapshot.status} /><span>AED {money(snapshot.totalAed)}</span><span>{snapshot.area} m²</span><span>{snapshot.clientName} · {snapshot.projectName}</span><span>{snapshot.salesperson}</span></div></li>; })}</ol><p className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">History records changes made after tracking was enabled. Importing an older quotation preserves its original reference and save date.</p></section>
  </div>;
}
