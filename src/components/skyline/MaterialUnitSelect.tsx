'use client';
import {useState} from 'react';
import {unitLabels} from '@/lib/insulation/calculator';

const units=[...new Set(['PCS',...Object.values(unitLabels)])];
const other='__other_unit__';
export default function MaterialUnitSelect({value,index,disabled,onChange}:{value:string;index:number;disabled:boolean;onChange:(unit:string)=>void}){
 const [custom,setCustom]=useState(false);
 const label=`UOM, material ${index+1}`;
 return <div className="skyline-unit-control">
  <select className="quote-input" aria-label={label} disabled={disabled} value={custom?other:value} onChange={event=>{if(event.target.value===other){setCustom(true);return;}setCustom(false);onChange(event.target.value);}}>
   {!units.includes(value)&&<option value={value}>{value||'Choose a unit'}</option>}
   {units.map(unit=><option key={unit} value={unit}>{unit}</option>)}
   <option value={other}>Other...</option>
  </select>
  {custom&&<input className="quote-input mt-2" aria-label={`Custom UOM, material ${index+1}`} maxLength={30} required disabled={disabled} value={value} onChange={event=>onChange(event.target.value)} />}
 </div>;
}
