'use client';
import {validUntilDate,validityDaysBetween} from '@/lib/quotation/validity';

import { useEffect, useMemo, useState } from 'react';
import { ZodError } from 'zod';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ChevronDown, Download, Eye, FileSpreadsheet } from 'lucide-react';
import PageHeader from '@/components/layout/PageHeader';
import ExportChecklist from '@/components/quotation/ExportChecklist';
import SalespersonInput from '@/components/quotation/SalespersonInput';
import CustomerSuggestions from '@/components/quotation/CustomerSuggestions';
import PasteItems from '@/components/quotation/PasteItems';
import PriceHistory from '@/components/quotation/PriceHistory';
import ValidityChoices from '@/components/quotation/ValidityChoices';
import TermSuggestions from '@/components/quotation/TermSuggestions';
import DraftRecovery from '@/components/quotation/DraftRecovery';
import ProductDirectory from '@/components/quotation/ProductDirectory';
import {quotationProductDescription} from '@/lib/quotation/directory';
import SkylineSystemIllustration from './SkylineSystemIllustration';
import SkylineMaterialGrid from './SkylineMaterialGrid';
import SavedMaterialSelector from './SavedMaterialSelector';
import { useAuth } from '@/lib/auth/AuthContext';
import { canCreateQuote, canEditQuoteItems, canEditQuoteMeta } from '@/lib/auth/permissions';
import { skylineTermFields, skylineItemSchema, calculateSkyline, defaultSkylineQuote, SKYLINE_TEMPLATES, SkylineItem, SkylineQuote, validUntil } from '@/lib/skyline/calculator';

const money = (n: number) => n.toLocaleString('en-AE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const qty = (n: number) => n.toLocaleString('en-AE', { maximumFractionDigits: 4 });


export default function SkylineQuoteEditor({ initial, id }: { initial: SkylineQuote; id?: string }) {
  const [data, setData] = useState(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [itemsOpen, setItemsOpen] = useState(true);
  const [importText, setImportText] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const router = useRouter();
  const { user } = useAuth();
  const locked = Boolean(id && JSON.parse(saved).status !== 'DRAFT');
  const editable = (id ? canEditQuoteMeta(user?.role) : canCreateQuote(user?.role)) && !locked;
  const editItems = editable && canEditQuoteItems(user?.role);
  const dirty = JSON.stringify(data) !== saved;
  const result = useMemo(() => {
    try { return { calculation: calculateSkyline(data), error: '' }; }
    catch (error) { return { calculation: null, error: error instanceof ZodError ? 'Complete each product description and check the quantity and unit.' : error instanceof Error ? error.message : 'Check dimensions and materials.' }; }
  }, [data]);
  const calculation = result.calculation;
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  function update<K extends keyof SkylineQuote>(key: K, value: SkylineQuote[K]) { setData(previous => ({ ...previous, [key]: value })); }
  function updateItem(index: number, patch: Partial<SkylineItem>) { update('items', data.items.map((item, i) => i === index ? { ...item, ...patch } : item)); }
  async function save(event: React.FormEvent) {
    event.preventDefault(); if (busy || !editable) return;
    setBusy(true); setError('');
    try {
      const response = await fetch(id ? `/api/skyline/quotes/${id}` : '/api/skyline/quotes', { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Could not save quotation.');
      const savedData = { ...data, quoteNumber: body.quoteNumber || data.quoteNumber };
      setData(savedData); setSaved(JSON.stringify(savedData));
      if (!id) router.replace(`/skyline/quotes/${body.id}`);
      router.refresh();
    } catch (error) { setError(error instanceof Error ? error.message : 'Could not save quotation.'); }
    finally { setBusy(false); }
  }
  async function revise() {
    if (!id || busy) return; setBusy(true); setError('');
    try { const response = await fetch(`/api/skyline/quotes/${id}/revision`, {method:'POST'}); const body = await response.json(); if (!response.ok) throw new Error(body.error || 'Could not create revision.'); router.push(`/skyline/quotes/${body.id}`); }
    catch (error) { setError(error instanceof Error ? error.message : 'Could not create revision.'); } finally { setBusy(false); }
  }
  async function changeStatus(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!id || busy) return; const status = new FormData(event.currentTarget).get('status'); setBusy(true); setError('');
    try { const response = await fetch(`/api/skyline/quotes/${id}/status`, {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status})}); const body = await response.json(); if (!response.ok) throw new Error(body.error || 'Could not update status.'); const next = {...data,status:body.status as SkylineQuote['status']}; setData(next); setSaved(JSON.stringify(next)); router.refresh(); }
    catch (error) { setError(error instanceof Error ? error.message : 'Could not update status.'); } finally { setBusy(false); }
  }
  async function removeDraft() {
    if (!id || busy || !confirm('Delete this draft quotation? Its details cannot be restored.')) return; setBusy(true); setError('');
    try { const response = await fetch(`/api/skyline/quotes/${id}`,{method:'DELETE'}); if (!response.ok) throw new Error((await response.json()).error || 'Could not delete quotation.'); setSaved(JSON.stringify(data)); router.push('/skyline/quotes'); router.refresh(); }
    catch (error) { setError(error instanceof Error ? error.message : 'Could not delete quotation.'); setBusy(false); }
  }
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  async function preview() {
    setBusy(true); setError('');
    try { const response = id && !dirty ? await fetch(`/api/skyline/quotes/${id}/pdf`) : await fetch('/api/skyline/preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}); if (!response.ok) throw new Error('Could not open the print preview.'); setPreviewUrl(URL.createObjectURL(await response.blob())); }
    catch (error) { setError(error instanceof Error ? error.message : 'Could not open the print preview.'); }
    finally { setBusy(false); }
  }
  const numericFields = [ ['width', 'Room width (m)'], ['drop', 'Suspension drop (m)'],
    ['hangerCentres', 'Hanger centres (m)'], ['mainCentres', 'Main channel centres (m)'],
    ['furringCentres', 'Furring centres (m)'], ['screwCentres', 'Track screw centres (m)'],
  ] as const;
  const currentSystem = SKYLINE_TEMPLATES.find(system => system.code === data.systemCode)!;
  const ready = Boolean(calculation && (data.clientName.trim() || data.projectName.trim()) && data.quoteNumber.trim() && data.items.every(item => item.sellingPrice !== null));
  const canDownload = Boolean(id && !dirty && ready && !busy);
  return <div className="space-y-5 skyline-editor">
    <PageHeader title={id ? data.quoteNumber : 'New Quotation'} status={id ? data.status : 'Not saved'} actions={<>{id && !locked && user?.role === 'ADMIN' && <button type="button" className="quote-button-secondary" disabled={busy} onClick={() => void removeDraft()}>Delete draft</button>}{id && locked && canCreateQuote(user?.role) && ['ISSUED','APPROVED','REVISED'].includes(data.status) && <button type="button" className="quote-button-primary" disabled={busy} onClick={() => void revise()}>Create revision</button>}{id && canEditQuoteItems(user?.role) && (dirty ? <button type="button" className="quote-button-secondary" disabled>Duplicate</button> : <Link className="quote-button-secondary" href={`/skyline/new?duplicate=${encodeURIComponent(id)}`}>Duplicate</Link>)}{id && <Link className="quote-button-secondary" href={`/reports?search=${encodeURIComponent(data.quoteNumber)}&brand=SKY`}>History</Link>}{editable && <button form="skyline-quotation-form" type="submit" className="quote-button-primary" disabled={busy || !calculation}>{busy ? 'Saving…' : 'Save'}</button>}</>} />
    <div className="quote-panel flex flex-wrap items-center justify-between gap-3 p-4 text-sm"><p role="status">{id && !dirty ? 'All changes saved.' : dirty ? 'You have unsaved changes.' : 'Not saved yet.'}</p><span className="text-xs text-slate-500">Al Namariq building materials quotations</span></div>
    {editable && user && <DraftRecovery key={`${user.id}:sky:${id||'new'}`} storageKey={`quote-recovery:${user.id}:sky:${id||'new'}`} data={JSON.stringify(data)} baseline={saved} onRestore={value=>setData(current=>({...current,...value as Partial<SkylineQuote>,quoteNumber:current.quoteNumber,status:'DRAFT'}))} />}
    {locked && user?.role === 'ADMIN' && <form className="quote-panel flex flex-wrap items-end gap-3 p-4" onSubmit={changeStatus}><label className="quote-label">Quotation status<select name="status" className="quote-input mt-2" defaultValue={data.status} disabled={busy}>{['DRAFT','ISSUED','APPROVED','REVISED','CANCELLED'].map(status => <option key={status}>{status}</option>)}</select></label><button type="submit" className="quote-button-secondary" disabled={busy}>Update status</button><p className="text-xs text-slate-500">Returning to Draft allows editing or deletion. Status changes are recorded in history.</p></form>}
    <form id="skyline-quotation-form" className="space-y-5 no-print" onSubmit={save}>
      <fieldset id="saved-area" tabIndex={-1} disabled={!editable || busy} className="min-w-0 space-y-5">
        <div className="quote-panel overflow-hidden"><div className="desk-tabs"><span className="active">Details</span></div><div className="space-y-5 p-5 sm:p-6"><h2 className="desk-section-heading">Customer and Quotation</h2><CustomerSuggestions onSelect={customer=>{const different=Boolean(data.clientName.trim()&&data.clientName.trim().toLocaleLowerCase()!==customer.name.toLocaleLowerCase());if(different&&!confirm('Replace the current customer and contact details?'))return;setData(d=>({...d,clientName:customer.name,customerAddress:different?customer.address:d.customerAddress||customer.address,customerTrn:different?customer.trn:d.customerTrn||customer.trn,contactPerson:different?customer.contactPerson:d.contactPerson||customer.contactPerson,contactPhone:different?customer.phone:d.contactPhone||customer.phone,contactEmail:different?customer.email:d.contactEmail||customer.email}));}}/>
          <div><label className="quote-label" htmlFor="skyline-system">Quotation template</label><select className="quote-input" id="skyline-system" value={data.systemCode} onChange={event => { if (confirm('Switching templates resets the material list and prices. Continue?')) { const defaults = defaultSkylineQuote(event.target.value as SkylineQuote['systemCode']); setData({ ...data, systemCode: defaults.systemCode, items: defaults.systemCode === 'SKY-TILE-PRODUCT' ? [{...defaults.items[0],productName:'',quantityKind:'manual',manualQuantity:1,unit:'PCS',calculationUnit:'PCS',sellingPrice:null}] : defaults.items }); } }}>{SKYLINE_TEMPLATES.map(system => <option key={system.code} value={system.code}>{system.code === 'SKY-TILE-PRODUCT' ? 'General building materials' : `${system.code} — ${system.name}`}</option>)}</select><p className="mt-2 text-sm leading-relaxed text-slate-500">{data.systemCode === 'SKY-TILE-PRODUCT' ? 'Enter products, quantities and unit rates for your quotation.' : 'Products can be mixed and edited for your quotation.'}</p></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{([['clientName','Customer name'],['customerAddress','Address'],['customerTrn','Customer TRN'],['projectName','Project'],['companyName','Company name'],['contactPhone','Contact phone'],['contactEmail','Contact email']] as const).map(([key,label]) => <label key={key} className="quote-label">{label} (optional)<input id={key === 'projectName' ? 'project-name' : undefined} className="quote-input mt-2" maxLength={300} value={data[key]} onChange={event => update(key,event.target.value)} /></label>)}</div>
          <div className="grid gap-5 sm:grid-cols-2"><label className="quote-label">Supplier (optional)<input className="quote-input mt-2" maxLength={150} value={data.supplier} onChange={event => update('supplier', event.target.value)} /></label><label className="quote-label">Brand (optional)<input className="quote-input mt-2" maxLength={150} value={data.brandName || ''} onChange={event => update('brandName', event.target.value)} /></label></div>
          <label className="quote-label block">Attention (optional)<input className="quote-input mt-2" maxLength={300} value={data.contactPerson} onChange={event => update('contactPerson',event.target.value)} /></label>
          {data.systemCode !== 'SKY-TILE-PRODUCT' && <div className="max-w-xs"><label className="quote-label" htmlFor="project-area">Area (m²) <span className="text-red-500">*</span></label><input className="quote-input" id="project-area" type="number" min="0.000001" max="1000000" step="any" required value={data.area} onChange={event => update('area', Number(event.target.value))} /><p className="mt-2 text-sm text-slate-500">Total ceiling area.</p></div>}
        </div></div>
        <details className="quote-panel desk-form-details group"><summary className="flex cursor-pointer list-none items-center justify-between p-5 text-sm font-medium">Additional Details <ChevronDown size={16} className="transition-transform group-open:rotate-180" /></summary><div className="grid gap-4 border-t border-slate-100 p-5 sm:grid-cols-2">
          {([['quoteNumber', 'Quotation ID'], ['projectCode', 'Project code'], ['revision', 'Revision'], ['acousticRating', 'Acoustic STC'], ['fireRating', 'Fire rating']] as const).map(([key, label]) => <label className="quote-label" key={key}>{label}<input id={key === 'quoteNumber' ? 'quote-reference' : undefined} className="quote-input mt-2" readOnly={key === 'quoteNumber'} value={data[key]} maxLength={key === 'revision' ? 30 : 100} required={key === 'quoteNumber'} onChange={event => update(key, event.target.value)} /></label>)}
          <label className="quote-label">Sales Person<SalespersonInput value={data.salesman} onChange={value => update('salesman', value)} /></label>
          <label className="quote-label">Quote date<input className="quote-input mt-2" type="date" required value={data.date} onChange={event => update('date', event.target.value)} /></label><label className="quote-label">Valid until<input className="quote-input mt-2" type="date" required min={data.date} max={validUntilDate(data.date,365)} value={validUntilDate(data.date,data.validityDays)} onChange={event=>{const days=validityDaysBetween(data.date,event.target.value);if(days!==null)update('validityDays',days);}} /><span className="block text-xs text-slate-500">{data.validityDays} days from the quotation date</span><ValidityChoices date={data.date} onChange={days=>update('validityDays',days)}/></label><label className="quote-label">Status<select className="quote-input mt-2" value={data.status} onChange={event => update('status', event.target.value as SkylineQuote['status'])}>{(locked ? [data.status] : ['DRAFT', 'ISSUED']).map(status => <option key={status} value={status}>{status.charAt(0) + status.slice(1).toLowerCase()}</option>)}</select></label>
          {data.date && <p className="text-xs text-slate-500 sm:col-span-2">Valid until {validUntil(data)}. Unit rates exclude VAT.</p>}
        </div></details>
        {data.systemCode !== 'SKY-TILE-PRODUCT' && <SkylineSystemIllustration code={data.systemCode} />}
        {data.systemCode !== 'SKY-TILE-PRODUCT' && <details className="quote-panel desk-form-details"><summary className="cursor-pointer">Technical Settings · Height and spacing</summary><div className="grid gap-4 border-t border-slate-100 p-5 sm:grid-cols-2">{numericFields.map(([key, label]) => <label className="quote-label" key={key}>{label}<input className="quote-input mt-2" type="number" min={key === 'drop' ? 0 : 0.000001} max={1000000} step="any" required value={data[key]} onChange={event => update(key, Number(event.target.value))} /></label>)}<div className="text-sm"><p className="quote-label">Calculated room length (m)</p><p>{calculation ? qty(calculation.length) : '—'}</p><p className="mt-1 text-xs text-slate-500">Area ÷ width</p></div></div></details>}
        {editItems && <details className="quote-panel desk-form-details"><summary className="cursor-pointer p-5">Import material rows</summary><div className="space-y-3 border-t border-slate-100 p-5"><label className="quote-label" htmlFor="skyline-import">Material data (JSON)</label><textarea id="skyline-import" className="quote-input" rows={4} value={importText} onChange={event => setImportText(event.target.value)} /><button type="button" className="quote-button-secondary" onClick={() => { try { const input: unknown = JSON.parse(importText); if (!Array.isArray(input) || input.length < 1 || input.length > 100) throw new Error(); const parsed = input.map(item => skylineItemSchema.parse(item)); if (new Set(parsed.map(item => item.id)).size !== parsed.length) throw new Error(); update('items', parsed); setError(''); } catch { setError('Check the material data before importing.'); } }}>Load materials</button><p className="text-xs text-slate-500">Loading replaces the current material rows. Save the quotation to keep the changes.</p></div></details>}
        <section className="quote-panel p-5"><label className="quote-label" htmlFor="skyline-introduction">Quotation introduction (optional)</label><textarea id="skyline-introduction" className="quote-input mt-2" rows={3} maxLength={300} value={data.introduction} onChange={event => update('introduction',event.target.value)} /></section>
        {editItems && <ProductDirectory onAdd={product=>{const row:SkylineItem={id:crypto.randomUUID(),productName:quotationProductDescription(product),remarks:'',quantityKind:'manual',factor:1,dim1:1,dim2:1,calculationUnit:product.unit,unit:product.unit,cost:0,markupPercent:0,manualQuantity:1,sellingPrice:product.rate};const replace=data.items.length===1&&!data.items[0].productName.trim();const items=replace?[row]:[...data.items,row];if(items.length>100)throw Error('The quotation can contain at most 100 items.');update('items',items);}} />}
        {editItems && <PriceHistory onAdd={product=>{const item:SkylineItem={id:crypto.randomUUID(),productName:product.description,remarks:'',quantityKind:'manual',factor:1,dim1:1,dim2:1,calculationUnit:product.unit,unit:product.unit,cost:0,markupPercent:0,manualQuantity:1,sellingPrice:product.rate};const replace=data.items.length===1&&!data.items[0].productName.trim();const items=replace?[item]:[...data.items,item];if(items.length>100)throw Error('The quotation can contain at most 100 items.');update('items',items);}} />}
        {editItems && <PasteItems onAdd={rows=>{const converted:SkylineItem[]=rows.map(row=>({id:crypto.randomUUID(),productName:row.description,remarks:'',quantityKind:'manual',factor:1,dim1:1,dim2:1,calculationUnit:row.unit,unit:row.unit,cost:0,markupPercent:0,manualQuantity:row.quantity,sellingPrice:row.rate}));const replace=data.items.length===1&&!data.items[0].productName.trim();const items=replace?converted:[...data.items,...converted];if(items.length>100)throw Error('The quotation can contain at most 100 items.');update('items',items);}} />}
        {editItems && <SavedMaterialSelector disabled={busy || data.items.length >= 100} onAdd={item => update('items',data.items.length === 1 && !data.items[0].productName.trim() ? [item] : [...data.items,item])} />}
        <details id="quotation-items" tabIndex={-1} open={itemsOpen} onToggle={event => setItemsOpen(event.currentTarget.open)} className="quote-panel desk-form-details group"><summary className="flex cursor-pointer list-none items-center justify-between p-5 text-sm font-medium">{editItems ? 'Items · Enter quotation rates' : 'Items'}<ChevronDown size={16} className="transition-transform group-open:rotate-180" /></summary><div className="border-t border-slate-100 p-3"><SkylineMaterialGrid items={data.items} calculation={calculation} editable={editItems} busy={busy} onUpdate={updateItem} onRemove={index => update('items', data.items.filter((_, i) => i !== index))} onDuplicate={index => update('items', [...data.items.slice(0,index+1), {...data.items[index],id:crypto.randomUUID()}, ...data.items.slice(index+1)])} onAdd={() => update('items', [...data.items, { id: crypto.randomUUID(), productName: 'Additional material', remarks: '', quantityKind: 'manual', factor: 1, dim1: 1, dim2: 1, calculationUnit: 'pcs', unit: 'PCS', cost: 0, markupPercent: 0, manualQuantity: 1, sellingPrice: null }])} onReset={() => { if (confirm('Reset material descriptions, pack sizes and prices to this system’s defaults?')) update('items', defaultSkylineQuote(data.systemCode).items); }} /></div></details>
        <div className="quote-panel p-5"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={data.showSystemOnQuote ?? data.systemCode !== 'SKY-TILE-PRODUCT'} onChange={event => update('showSystemOnQuote', event.target.checked)} /> Show system / specification on quotation</label></div>
        <section className="quote-panel p-5"><label className="quote-label" htmlFor="skyline-authorized-by">Authorized by (optional)</label><input id="skyline-authorized-by" className="quote-input mt-2" maxLength={150} value={data.authorizedBy} onChange={event=>update('authorizedBy',event.target.value)} placeholder="Authorizing representative's name"/><p className="mt-2 text-xs text-slate-500">Appears at the bottom of the quotation when filled.</p></section>
        <section className="quote-panel p-5"><h2 className="desk-section-heading mb-4">Terms and Conditions</h2>{skylineTermFields.map(({key,label},index) => <div key={key} className="mb-4 space-y-2"><details className="text-xs text-slate-600"><summary className="cursor-pointer">Edit term heading</summary><label className="quote-label block" htmlFor={`skyline-term-title-${key}`}>Term {index+1} title</label><input id={`skyline-term-title-${key}`} className="quote-input" maxLength={300} placeholder={label} value={data.termTitles[key]} onChange={event => update('termTitles',{...data.termTitles,[key]:event.target.value})} /></details><TermSuggestions term={key} onSelect={value=>{if(!data[key]||confirm('Replace the current wording?'))update(key,value);}}/><label className="quote-label block" htmlFor={`skyline-term-detail-${key}`}>{data.termTitles[key].trim()||`Term ${index+1}`} details</label><textarea id={`skyline-term-detail-${key}`} className="quote-input" rows={2} maxLength={key==='paymentTerms'?2000:300} value={data[key]} onChange={event => update(key,event.target.value)} /></div>)}</section>
      </fieldset>
      <aside className="quote-panel space-y-5 p-5" aria-label="Quotation total"><h2 className="desk-section-heading">Totals</h2><label className="quote-label block">VAT (%)<input className="quote-input mt-2" type="number" min="0" max="100" step="0.01" value={data.vatPercent} disabled={!editable || busy} onChange={event => update('vatPercent', Number(event.target.value))} /></label><ExportChecklist projectOptional customerOrProject meta={{ ...data }} area={data.area} problem={result.error} dirty={dirty} saved={Boolean(id)} items={(calculation?.items ?? []).map(item => ({ ...item, factorPerM2: item.factor, totalQuantity: item.quantity, unitPriceAed: item.unitPrice, totalPriceAed: item.total, isHeadDeflection: false }))} />
        <dl className="space-y-3 text-sm">{data.systemCode !== 'SKY-TILE-PRODUCT' && <><div className="flex justify-between gap-3"><dt className="text-slate-500">Area</dt><dd>{qty(data.area)} m²</dd></div><div className="flex justify-between gap-3"><dt className="text-slate-500">System</dt><dd className="text-right font-medium">{currentSystem.code}</dd></div></>}<div className="flex justify-between gap-3"><dt className="text-slate-500">Materials</dt><dd>AED {calculation && data.items.every(item => item.sellingPrice !== null) ? money(calculation.total) : '—'}</dd></div></dl>
        <div className="border-y border-slate-200 py-5" aria-live="polite"><div className="flex justify-between gap-3 text-sm"><span>Subtotal · excluding VAT</span><span>AED {calculation && data.items.every(item => item.sellingPrice !== null) ? money(calculation.total) : '—'}</span></div><div className="mt-2 flex justify-between gap-3 text-sm"><span>VAT ({data.vatPercent}%)</span><span>AED {calculation && data.items.every(item => item.sellingPrice !== null) ? money(Math.round(calculation.total * data.vatPercent) / 100) : '—'}</span></div><p className="mt-4 text-sm text-slate-500">Total · including VAT</p><p className="mt-1 desk-total-value">AED {calculation && data.items.every(item => item.sellingPrice !== null) ? money(calculation.total + Math.round(calculation.total * data.vatPercent) / 100) : '—'}</p>{data.systemCode !== 'SKY-TILE-PRODUCT' && <p className="mt-2 text-sm text-slate-500">Rate including VAT: AED {calculation && data.items.every(item => item.sellingPrice !== null) ? money((calculation.total + Math.round(calculation.total * data.vatPercent) / 100) / data.area) : '—'} / m²</p>}</div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="space-y-2">{canDownload ? <a className="quote-button-secondary w-full" href={`/api/skyline/quotes/${id}/pdf`}><Download size={16} /> Download PDF</a> : <button type="button" className="quote-button-secondary w-full" disabled><Download size={16} /> Download PDF</button>}</div>
        <div className="flex flex-wrap items-center justify-between gap-3"><button type="button" className="quote-text-button" disabled={busy || !calculation || !(data.clientName.trim() || data.projectName.trim()) || (!(id && !dirty) && !canEditQuoteItems(user?.role))} onClick={() => void preview()}><Eye size={15} /> {id&&!dirty?'Preview':'Preview unsaved changes'}</button>{canDownload ? <a className="quote-text-button" href={`/api/skyline/quotes/${id}/export`}><FileSpreadsheet size={15} /> Excel</a> : <button type="button" className="quote-text-button" disabled><FileSpreadsheet size={15} /> Excel</button>}</div>
        {canDownload && data.systemCode !== 'SKY-TILE-PRODUCT' && <a className="quote-text-button text-xs" href={`/api/skyline/quotes/${id}/costing`}>Internal costing workbook (costs &amp; markups)</a>}
        <p className="text-xs leading-relaxed text-slate-500">{id && !dirty ? 'Downloads use the saved quotation.' : 'Save your changes before downloading.'} Customer PDF and Excel use the Al Namariq quotation format. Quantities remain fractional.</p>
      </aside>
    </form>
    {previewUrl && <div className="fixed inset-0 z-50 flex flex-col bg-white" role="dialog" aria-modal="true" aria-label="Quotation print preview"><div className="flex justify-between gap-3 border-b p-4"><h2 className="font-semibold">Preview · {id&&!dirty?data.quoteNumber:'Unsaved changes'}</h2><button type="button" className="quote-button-secondary" onClick={() => setPreviewUrl('')}>Close preview</button></div><iframe className="min-h-0 flex-1" src={previewUrl} title="SKYLINE quotation PDF print preview" /></div>}
  </div>;
}
