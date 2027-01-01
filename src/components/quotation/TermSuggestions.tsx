'use client';
const suggestions:Record<string,string[]>={pricesTerms:['Delivered to site.','Ex-works.'],delivery:['2–3 working days.','2–3 weeks.','To be confirmed.'],paymentTerms:['Cash in advance.','As agreed.','To be confirmed.'],validityTerms:['To be confirmed.']};
export default function TermSuggestions({term,onSelect}:{term:string;onSelect:(text:string)=>void}){
 const choices=suggestions[term];if(!choices)return null;
 return <label className="block text-xs text-slate-500">Suggested wording<select className="quote-input mt-1" value="" onChange={event=>{if(event.target.value)onSelect(event.target.value);}}><option value="">Choose a suggestion</option>{choices.map(choice=><option key={choice} value={choice}>{choice}</option>)}</select></label>;
}
