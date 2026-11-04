import Link from 'next/link';
import { Plus } from 'lucide-react';
import { requirePageUser } from '@/lib/auth/security';
import { canCreateQuote } from '@/lib/auth/permissions';
import PageHeader, { StatusIndicator } from '@/components/layout/PageHeader';
import prisma from '@/lib/db';

export default async function InsulationQuotesPage({ searchParams }: { searchParams: Promise<{ search?: string; status?: string }> }) {
  const user = await requirePageUser();
  const query = await searchParams;
  const search = (query.search || '').slice(0, 300);
  const statuses = ['ALL', 'DRAFT', 'ISSUED', 'APPROVED', 'REVISED', 'CANCELLED'];
  const status = statuses.includes(query.status || '') ? query.status! : 'ALL';
  const quotes = await prisma.insulationQuotation.findMany({ where: { ...(search ? { OR: [{ quoteNumber: { contains: search } }, { projectName: { contains: search } }, { clientName: { contains: search } }] } : {}), ...(status !== 'ALL' ? { status } : {}) }, orderBy: { updatedAt: 'desc' }, take: 100 }).catch(() => null);
  return <div><PageHeader title="Quotation" subtitle="INSULATION" actions={canCreateQuote(user.role) && <Link className="quote-button-primary" href="/insulation/new"><Plus size={14} /> Add Quotation</Link>} /><section className="quote-panel overflow-hidden"><div className="desk-tabs"><span className="active">List View</span></div><form action="/insulation/quotes" className="desk-list-toolbar"><div className="w-full sm:w-72"><label htmlFor="insulation-search" className="quote-label">Customer, project or ID</label><input id="insulation-search" className="quote-input" name="search" placeholder="Search quotations…" defaultValue={search} /></div><div className="w-40"><label className="quote-label" htmlFor="insulation-status">Status</label><select id="insulation-status" className="quote-input" name="status" defaultValue={status}>{statuses.map(value => <option key={value} value={value}>{value === 'ALL' ? 'All statuses' : value.charAt(0) + value.slice(1).toLowerCase()}</option>)}</select></div><button className="quote-button-secondary" type="submit">Apply filters</button></form>
    {quotes === null ? <p className="p-6" role="alert">Quotations could not be loaded. Refresh to try again.</p> : !quotes.length ? <div className="p-10 text-center"><p className="font-medium">No quotations found</p><p className="mt-2 text-sm text-slate-500">{search || status !== 'ALL' ? 'Try another search or status.' : 'Add your first quotation to get started.'}</p></div> : <div className="desk-table-scroll"><table className="desk-table"><thead><tr><th>ID</th><th>Customer / Project</th><th>Status</th><th>System</th><th className="text-right">Grand Total (AED)</th></tr></thead><tbody>{quotes.map(quote => <tr key={quote.id}><td><Link href={`/insulation/quotes/${quote.id}`}>{quote.quoteNumber}</Link></td><td>{quote.clientName}<p className="mt-1 text-xs text-slate-500">{quote.projectName}</p></td><td><StatusIndicator status={quote.status} /></td><td className="text-slate-500">{quote.systemCode}</td><td className="text-right tabular-nums">{quote.totalAed.toLocaleString('en-AE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td></tr>)}</tbody></table></div>}<p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">Showing up to 100 quotations</p>
  </section></div>;
}
