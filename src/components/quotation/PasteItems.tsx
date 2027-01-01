'use client';
import {useState} from 'react';
import {parsePastedItems, type PastedItem} from '@/lib/quotation/pasted-items';

export default function PasteItems({onAdd}:{onAdd:(rows:PastedItem[])=>void}){
 const [text,setText]=useState('');const [error,setError]=useState('');const [added,setAdded]=useState(0);
 function add(){try{const rows=parsePastedItems(text);onAdd(rows);setText('');setError('');setAdded(rows.length);}catch(e){setAdded(0);setError(e instanceof Error?e.message:'Check the pasted rows.');}}
 return <details className="quote-panel p-5"><summary className="cursor-pointer font-medium">Paste product rows from Excel</summary><p className="mt-3 text-sm text-slate-600">Copy columns in this order: Description, Quantity, Unit, Unit Rate. Leave the rate empty if pending. Rows are added to the current quotation.</p><label className="quote-label mt-3 block">Product rows<textarea className="quote-input mt-2" rows={4} value={text} onChange={event=>setText(event.target.value)} placeholder={'Description\tQuantity\tUnit\tRate'} /></label><button type="button" className="quote-button-secondary mt-3" onClick={add}>Add pasted rows</button>{error&&<p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}{added>0&&!error&&<p role="status" className="mt-2 text-sm text-emerald-700">Added {added} {added===1?'row':'rows'}. Review the descriptions, quantities, units and rates.</p>}</details>;
}
