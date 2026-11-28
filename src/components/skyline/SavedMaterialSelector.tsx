'use client';
import { useEffect, useState } from 'react';
import type { SkylineItem } from '@/lib/skyline/calculator';

type Product = { productName: string; unit: string; defaultPriceAed: number };
export default function SavedMaterialSelector({ disabled, onAdd }: { disabled: boolean; onAdd: (item: SkylineItem) => void }) {
 const [products,setProducts]=useState<Product[]>([]);
 const [selected,setSelected]=useState('');
 const [error,setError]=useState(false);
 useEffect(()=>{const controller=new AbortController();fetch('/api/skyline/material-prices',{signal:controller.signal}).then(response=>{if(!response.ok)throw new Error('Unavailable');return response.json();}).then(data=>setProducts(data.products)).catch(()=>{if(!controller.signal.aborted)setError(true);});return()=>controller.abort();},[]);
 function add(){const product=products.find(p=>p.productName===selected);if(!product)return;onAdd({id:crypto.randomUUID(),productName:product.productName,remarks:'',quantityKind:'manual',factor:1,dim1:1,dim2:1,calculationUnit:product.unit,unit:product.unit,cost:0,markupPercent:0,manualQuantity:1,sellingPrice:product.defaultPriceAed});setSelected('');}
 return <div className="quote-panel flex flex-wrap items-end gap-3 p-4"><label className="quote-label grow">Saved GI material prices<select className="quote-input mt-2" value={selected} disabled={disabled||!products.length} onChange={event=>setSelected(event.target.value)}><option value="">Choose a material</option>{products.map(p=><option key={p.productName} value={p.productName}>{p.productName} — AED {p.defaultPriceAed.toFixed(2)} / {p.unit}</option>)}</select></label><button type="button" className="quote-button-secondary" disabled={disabled||!selected} onClick={add}>Add material</button>{error&&<p role="alert" className="w-full text-sm text-amber-700">Saved prices could not be loaded. You can still enter items manually.</p>}<p className="w-full text-xs text-slate-500">Check the specification and price before issuing a quotation.</p></div>;
}
