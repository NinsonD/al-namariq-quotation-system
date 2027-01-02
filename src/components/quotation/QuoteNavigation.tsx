'use client';

const sections=[['quote-customer','Customer'],['quotation-items','Products'],['quote-terms','Terms'],['quote-review','Review']] as const;
export default function QuoteNavigation(){
 return <nav aria-label="Quotation sections" className="quote-panel flex flex-wrap gap-x-5 gap-y-2 p-4 text-sm">{sections.map(([id,label],index)=><a key={id} className="quote-text-button" href={`#${id}`} onClick={()=>{const element=document.getElementById(id);if(element instanceof HTMLDetailsElement)element.open=true;}}><span aria-hidden="true">{index+1}. </span>{label}</a>)}</nav>;
}
