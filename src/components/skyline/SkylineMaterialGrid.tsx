'use client';

import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { calculateSkyline, SkylineItem } from '@/lib/skyline/calculator';

const qty = (n: number) => n.toLocaleString('en-AE', { maximumFractionDigits: 4 });
const money = (n: number) => n.toLocaleString('en-AE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function SkylineMaterialGrid({ items, calculation, editable, busy, onUpdate, onRemove, onAdd, onReset }: {
  items: SkylineItem[]; calculation: ReturnType<typeof calculateSkyline> | null; editable: boolean; busy: boolean;
  onUpdate: (index: number, patch: Partial<SkylineItem>) => void; onRemove: (index: number) => void; onAdd: () => void; onReset: () => void;
}) {
  return <fieldset disabled={busy} className="bento-card desk-material-grid min-w-0 overflow-hidden">
    <div className="flex flex-col justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-5 sm:flex-row sm:items-center"><div><h3 className="text-base font-bold text-slate-900">Items</h3><p className="text-xs text-slate-500">Quantities and totals update automatically when you change a value.</p></div>{editable && <div className="flex items-center gap-2"><button type="button" className="quote-button-secondary text-xs" onClick={onReset}><RotateCcw size={14} /> Reset Items</button><button type="button" className="quote-button-primary text-xs" disabled={items.length >= 100} onClick={onAdd}><Plus size={14} /> Add Row</button></div>}</div>
    <div className="material-table-wrap"><table className="material-table text-left text-xs text-slate-700"><thead><tr><th>#</th><th>Product Name / Specification</th><th>Factor</th><th>Unit</th><th>Project Qty</th><th>Price (AED)</th><th>Total (AED)</th><th><span className="sr-only">Remove item</span></th></tr></thead><tbody>{items.map((item, index) => {
      const calculated = calculation?.items[index];
      const numberInput = (key: 'factor' | 'dim1' | 'dim2' | 'cost' | 'markupPercent' | 'manualQuantity', label: string) => <input className="quote-input" aria-label={`${label}, material ${index + 1}`} type="number" step="any" required min={key === 'dim1' || key === 'dim2' ? 0.000001 : 0} max={key === 'markupPercent' ? 1000 : 1e9} disabled={!editable || (key === 'factor' && item.quantityKind === 'manual')} value={item[key]} onChange={event => onUpdate(index, { [key]: Number(event.target.value) })} />;
      return <tr className="material-item-row" key={item.id}>
        <td data-label="Row" className="text-center text-slate-400">{index + 1}</td>
        <td data-label="Product / specification"><textarea rows={2} className="quote-input" aria-label={`Product name, material ${index + 1}`} required maxLength={300} disabled={!editable} value={item.productName} onChange={event => onUpdate(index, { productName: event.target.value })} />
          {(item.sellingPrice === undefined || item.sellingPrice === null || item.quantityKind === 'manual') && <details className="skyline-row-settings"><summary>Packaging and costing</summary><div className="grid gap-3 pt-3 sm:grid-cols-2"><label>DIM 1{numberInput('dim1', 'DIM 1')}</label><label>DIM 2{numberInput('dim2', 'DIM 2')}</label><label>Cost / unit (AED){numberInput('cost', 'Cost')}</label><label>Markup %{numberInput('markupPercent', 'Markup')}</label><label>Calculation unit<input className="quote-input" aria-label={`Calculation unit, material ${index + 1}`} required maxLength={20} disabled={!editable} value={item.calculationUnit} onChange={event => onUpdate(index, { calculationUnit: event.target.value })} /></label><label>Remarks<input className="quote-input" aria-label={`Remarks, material ${index + 1}`} maxLength={300} disabled={!editable} value={item.remarks} onChange={event => onUpdate(index, { remarks: event.target.value })} /></label>{item.quantityKind === 'manual' && <label>Manual quantity{numberInput('manualQuantity', 'Manual quantity')}</label>}</div><p className="mt-3 text-xs text-slate-500">Calculated: {calculated ? qty(calculated.rawQuantity) : '—'} {item.calculationUnit}. Quantity per unit = DIM 1 × DIM 2. Selling price = cost × (1 + markup %).</p></details>}
        </td>
        <td data-label="Factor">{numberInput('factor', 'Factor')}</td>
        <td data-label="Unit"><input className="quote-input" aria-label={`UOM, material ${index + 1}`} maxLength={30} required disabled={!editable} value={item.unit} onChange={event => onUpdate(index, { unit: event.target.value })} /></td>
        <td data-label="Project Qty" className="text-right tabular-nums">{calculated ? qty(calculated.quantity) : '—'}</td>
        <td data-label="Price (AED)"><input className="quote-input" aria-label={`Price, material ${index + 1}`} type="number" min="0" step="any" disabled={!editable} value={item.sellingPrice === null ? '' : (item.sellingPrice ?? Number((item.cost * (1 + item.markupPercent / 100)).toFixed(8)))} onChange={event => onUpdate(index, item.sellingPrice !== undefined ? { sellingPrice: event.target.value === '' ? null : Number(event.target.value) } : { cost: Number(event.target.value) / (1 + item.markupPercent / 100) })} /></td>
        <td data-label="Total (AED)" className="text-right font-semibold tabular-nums">{calculated ? money(calculated.total) : '—'}</td>
        <td>{editable && <button type="button" className="material-delete-button" aria-label={`Remove material ${index + 1}`} disabled={items.length === 1 || (item.id === 'row-21' && items.some(row => row.quantityKind === 'hammer'))} title={item.id === 'row-21' ? 'Hammer screws depend on this wall-angle row.' : 'Remove item'} onClick={() => onRemove(index)}><Trash2 size={15} /></button>}</td>
      </tr>;
    })}</tbody><tfoot><tr><td colSpan={6} className="text-right font-semibold">Total · excluding VAT</td><td className="text-right font-semibold">{calculation ? money(calculation.total) : '—'}</td><td /></tr></tfoot></table></div>
  </fieldset>;
}
