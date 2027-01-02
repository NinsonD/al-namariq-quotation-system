'use client';
import TermSuggestions from './TermSuggestions';

export type TermKey='pricesTerms'|'delivery'|'validityTerms'|'paymentTerms'|'stockNote'|'packagingTerms';
type Term={key:TermKey;label:string};
export default function CommercialTerms({fields,values,titles,onValue,onTitle,paymentMax=300}:{fields:readonly Term[];values:Record<TermKey,string>;titles:Record<TermKey,string>;onValue:(key:TermKey,value:string)=>void;onTitle:(key:TermKey,value:string)=>void;paymentMax?:number}){
 function field({key,label}:Term,index:number){return <div key={key} className="mb-4 space-y-2"><label className="quote-label block" htmlFor={`term-content-${key}`}>{titles[key].trim()||label}</label><textarea id={`term-content-${key}`} className="quote-input" rows={2} maxLength={key==='paymentTerms'?paymentMax:300} value={values[key]} onChange={event=>onValue(key,event.target.value)} /><TermSuggestions term={key} label={titles[key].trim()||label} onSelect={value=>{if(!values[key]||confirm('Replace the current wording?'))onValue(key,value);}}/><details className="text-xs text-slate-600"><summary aria-label={`Edit heading for ${titles[key].trim()||label}`} className="cursor-pointer">Edit heading</summary><label className="quote-label block" htmlFor={`term-title-${key}`}>Term {index+1} heading</label><input id={`term-title-${key}`} className="quote-input" maxLength={300} placeholder={label} value={titles[key]} onChange={event=>onTitle(key,event.target.value)} /></details></div>;}
 const primary=fields.slice(0,4),additional=fields.slice(4),filled=additional.filter(({key})=>values[key].trim()).length;
 return <div><h2 className="desk-section-heading mb-4">Terms and Conditions</h2>{primary.map(field)}{additional.length>0&&<details><summary className="cursor-pointer text-sm font-medium">Additional terms{filled?` (${filled} filled)`:''}</summary><div className="mt-4">{additional.map((term,index)=>field(term,index+4))}</div></details>}</div>;
}
