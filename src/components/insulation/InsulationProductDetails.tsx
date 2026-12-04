'use client';

import React from 'react';
import { itemDescription, type InsulationItem } from '@/lib/insulation/calculator';

const textFields = [
  ['manufacturer', 'Manufacturer / brand'],
  ['facing', 'Facing'],
  ['application', 'Application'],
  ['fireClass', 'Fire classification'],
  ['standard', 'Standard'],
  ['approval', 'Approval'],
] as const;
const numberFields = [
  ['thickness', 'Thickness (mm)', 1000],
  ['density', 'Density (kg/m³)', 10000],
  ['widthMm', 'Width (mm)', 10000000],
  ['lengthMm', 'Length (mm)', 10000000],
] as const;

export default function InsulationProductDetails({ row, index, editable, onChange }: { row: InsulationItem; index: number; editable: boolean; onChange: (patch: Partial<InsulationItem>) => void }) {
  return <details className="mt-2 rounded border border-slate-200 p-3 text-sm">
    <summary className="cursor-pointer font-medium text-[#00488e]">Edit product details</summary>
    <p className="mt-3 text-xs text-slate-600">The description above and these fields together appear on the quotation. Leave a field blank to omit it; both dimensions are needed to show a size.</p>
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      {textFields.map(([key,label]) => <label key={key} className="quote-label">{label}<input className="quote-input mt-1" aria-label={`${label}, item ${index+1}`} maxLength={300} disabled={!editable} value={row[key]} onChange={event => onChange({[key]:event.target.value})} /></label>)}
      {numberFields.map(([key,label,max]) => <label key={key} className="quote-label">{label}<input className="quote-input mt-1" aria-label={`${label}, item ${index+1}`} type="number" min="0" max={max} step="any" disabled={!editable} value={row[key] || ''} onChange={event => onChange({[key]:event.target.value === '' ? 0 : Number(event.target.value)})} /></label>)}
    </div>
    <p className="mt-3 text-xs font-medium text-slate-700">Description on quotation</p>
    <p className="mt-1 whitespace-pre-wrap break-words text-xs text-slate-600">{itemDescription(row)}</p>
  </details>;
}
