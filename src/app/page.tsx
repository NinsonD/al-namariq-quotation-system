import { requirePageUser } from '@/lib/auth/security';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import BrandLogo from '@/components/brands/BrandLogo';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const user = await requirePageUser();
  return <section className="brand-launcher" aria-labelledby="launcher-title">
    <div className="launcher-heading"><p className="launcher-eyebrow">AL NAMARIQ QUOTATION SYSTEM</p><p className="launcher-greeting">Welcome, {user.name.split(' ')[0]}</p><h1 id="launcher-title">Every quotation starts<br />with the right division.</h1><p>Choose your division to open its quotation workspace.</p></div>
    <div className="brand-apps">
      {([
        { id: 'knauf', name: 'KNAUF', detail: 'Systems, material quantities & quotations', status: 'Ready to quote' },
        { id: 'gypsemna', name: 'GYPSEMNA', detail: 'Your Gypsemna quotation workspace', status: 'Resources pending' },
        { id: 'skyline', name: 'BUILDING MATERIALS', detail: 'General quotations & Skyline ceiling systems', status: 'Ready to quote' },
        { id: 'insulation', name: 'INSULATION', detail: 'Thermal & acoustic insulation quotations', status: 'Ready to quote' },
      ] as const).map(brand => <Link key={brand.id} href={`/${brand.id}`} className={`brand-app brand-app--${brand.id}`}>
        <div className="brand-app-icon"><BrandLogo brand={brand.id} /><span className="brand-app-open"><ArrowUpRight size={20} /></span></div>
        <h2>{brand.name}</h2><p>{brand.detail}</p><span className={`brand-app-status ${brand.status === 'Ready to quote' ? 'is-ready' : ''}`}><span />{brand.status}</span>
      </Link>)}
    </div>
    <div className="mt-8 flex justify-center"><Link href="/reports" className="quote-button-secondary">Quotation Register & Reports</Link>{user.role==='ADMIN'&&<Link href="/directory" className="quote-button-secondary ml-3">Customers & Product Prices</Link>}</div><p className="launcher-footnote">Four divisions. One place for your quotations.</p>
  </section>;
}
