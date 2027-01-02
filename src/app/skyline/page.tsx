import Link from 'next/link';
import { FileText, Layers, Plus } from 'lucide-react';
import { requirePageUser } from '@/lib/auth/security';
import { canCreateQuote } from '@/lib/auth/permissions';
import PageHeader, { StatusIndicator } from '@/components/layout/PageHeader';
import prisma from '@/lib/db';
import {hasPendingPrice} from '@/lib/quotation/quote-list';

export const dynamic = 'force-dynamic';

export default async function SkylineWorkspace() {
  const user = await requirePageUser();
  const quotes = await prisma.skylineQuotation.findMany({ orderBy: { updatedAt: 'desc' }, take: 5 }).catch(() => null);
  return <div><PageHeader title="Building materials quotations" subtitle="Al Namariq · General material quotations" />
    <section className="mb-7"><h2 className="desk-section-heading">Your Shortcuts</h2><div className="desk-shortcuts">{canCreateQuote(user.role) && <Link href="/skyline/new" className="quote-panel desk-shortcut"><Plus size={18} className="text-slate-500" /><div><p>New Quotation</p><small>Prepare a material quotation</small></div></Link>}<Link href="/skyline/quotes" className="quote-panel desk-shortcut"><FileText size={18} className="text-slate-500" /><div><p>Quotation</p><small>View and manage quotations</small></div></Link><Link href="/skyline/catalog" className="quote-panel desk-shortcut"><Layers size={18} className="text-slate-500" /><div><p>Systems and Item Prices</p><small>Browse systems and rates</small></div></Link></div></section>
    <section className="quote-panel overflow-hidden"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-semibold">Recent Quotations</h2><Link href="/skyline/quotes" className="text-xs text-slate-500 hover:underline">View all</Link></div>{quotes === null ? <p className="p-6 text-sm text-slate-500" role="alert">Quotations could not be loaded. Refresh to try again.</p> : !quotes.length ? <p className="p-6 text-sm text-slate-500">Your saved quotations will appear here.</p> : <div className="desk-table-scroll"><table className="desk-table"><thead><tr><th>ID</th><th>Customer</th><th>Status</th><th className="text-right">Value excluding VAT (AED)</th></tr></thead><tbody>{quotes.map(quote => <tr key={quote.id}><td><Link href={`/skyline/quotes/${quote.id}`}>{quote.quoteNumber}</Link></td><td><p>{quote.clientName}</p><p className="mt-1 text-xs text-slate-500">{quote.projectName}</p></td><td><StatusIndicator status={quote.status} /></td><td className="text-right tabular-nums">{hasPendingPrice('skyline',quote.payload)?'Price pending':quote.totalAed.toLocaleString('en-AE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td></tr>)}</tbody></table></div>}</section>
  </div>;
}
