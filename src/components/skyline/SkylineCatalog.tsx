'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import PageHeader from '@/components/layout/PageHeader';
import { SKYLINE_TEMPLATES } from '@/lib/skyline/calculator';
import { skylineImage, SKYLINE_IMAGE_SOURCE } from './SkylineSystemIllustration';

export default function SkylineCatalog() {
  const [tab, setTab] = useState<'systems' | 'prices'>('systems');
  const [variant, setVariant] = useState(SKYLINE_TEMPLATES[0].code);
  const template = SKYLINE_TEMPLATES.find(system => system.code === variant)!;
  return <div><PageHeader title="Systems and Item Prices" subtitle="SKYLINE · Ceiling systems" /><div className="quote-panel overflow-hidden"><div className="desk-tabs" role="tablist" aria-label="Catalog view"><button role="tab" aria-selected={tab === 'systems'} aria-controls="skyline-catalog-panel" onClick={() => setTab('systems')}>Systems</button><button role="tab" aria-selected={tab === 'prices'} aria-controls="skyline-catalog-panel" onClick={() => setTab('prices')}>Item Prices</button></div><div id="skyline-catalog-panel" role="tabpanel" className="p-5">
    {tab === 'systems' ? <div className="grid gap-4 md:grid-cols-2">{SKYLINE_TEMPLATES.map(system => <article className="quote-panel p-5" key={system.code}><Image src={skylineImage(system.code)} width={800} height={610} alt={`${system.name} rigid suspended ceiling reference`} className="mb-4 h-44 w-full object-contain" sizes="(max-width: 768px) 100vw, 400px" /><p className="text-xs font-medium text-slate-500">{system.code}</p><h2 className="mt-2 text-base font-semibold">{system.name}</h2><p className="mt-2 text-sm text-slate-500">Rigid suspension · 0.45 mm metals · 11 material applications</p><Link className="quote-text-button mt-4" href={`/skyline/new?system=${system.code}`}>New Quotation</Link></article>)}</div> : <><label className="quote-label" htmlFor="skyline-price-variant">SKYLINE System</label><select id="skyline-price-variant" className="quote-input mb-4 max-w-lg" value={variant} onChange={event => setVariant(event.target.value)}>{SKYLINE_TEMPLATES.map(system => <option value={system.code} key={system.code}>{system.name}</option>)}</select><p className="mb-4 text-sm text-slate-500">Template starting prices. Edit product names, pack sizes, costs and markups in each quotation.</p><div className="desk-table-scroll"><table className="desk-table"><thead><tr><th>Product / application</th><th>Unit</th><th>Cost (AED)</th><th>Markup %</th><th>Selling price (AED)</th></tr></thead><tbody>{template.items.map(item => <tr key={item.id}><td>{item.productName}<small className="block text-slate-500">{item.remarks}</small></td><td>{item.unit}</td><td>{item.cost.toFixed(4)}</td><td>{item.markupPercent}</td><td>{(item.cost * (1 + item.markupPercent / 100)).toFixed(4)}</td></tr>)}</tbody></table></div></>}
    <p className="mt-5 text-xs text-slate-500">Ceiling illustrations: <a className="underline" href={SKYLINE_IMAGE_SOURCE} target="_blank" rel="noopener noreferrer">Gypsemna internal suspension ceiling system</a>. Quotation specifications follow the supplied SKYLINE workbook.</p>
  </div></div></div>;
}
