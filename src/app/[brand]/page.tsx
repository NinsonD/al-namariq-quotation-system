import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, FolderClock } from 'lucide-react';
import BrandLogo from '@/components/brands/BrandLogo';
import { requirePageUser } from '@/lib/auth/security';

export default async function BrandPage({ params }: { params: Promise<{ brand: string }> }) {
  const { brand } = await params;
  if (brand !== 'gypsemna' && brand !== 'skyline' && brand !== 'insulation') notFound();
  await requirePageUser();
  const name = brand.toUpperCase();
  return <section className={`brand-workspace brand-workspace--${brand}`}>
    <Link href="/" className="brand-back"><ArrowLeft size={16} /> All divisions</Link>
    <div className="brand-workspace-heading"><div className="brand-workspace-logo"><BrandLogo brand={brand} /></div><div><p className="launcher-eyebrow">AL NAMARIQ QUOTATION SYSTEM</p><h1>{name} quotations</h1><p>A dedicated workspace for your {name} projects.</p></div></div>
    <div className="brand-pending"><span className="brand-pending-icon"><FolderClock size={28} /></span><h2>Quotation resources pending</h2><p>{name} quotation preparation will be available once its {brand === 'insulation' ? 'product specifications, units, pricing and quotation template' : 'system specifications, material quantities and price list'} are added.</p><p className="brand-pending-note">No {name} quotations can be created yet.</p><Link href="/" className="quote-button-secondary"><ArrowLeft size={16} /> Choose another division</Link></div>
  </section>;
}
