'use client';
import {useState} from 'react';
import type {CustomerSuggestion} from '@/lib/quotation/customer-suggestions';

export default function CustomerSuggestions({onSelect}:{onSelect:(customer:CustomerSuggestion)=>void}){
 const [customers,setCustomers]=useState<CustomerSuggestion[]|null>(null);const [search,setSearch]=useState('');const [error,setError]=useState('');
 async function load(){if(customers)return;try{const response=await fetch('/api/quotation-customers');if(!response.ok)throw Error();const body=await response.json();setCustomers(body.customers);setError('');}catch{setError('Customer suggestions are unavailable. You can enter details manually.');}}
 const matches=(customers||[]).filter(customer=>customer.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())).slice(0,20);
 return <details className="rounded border border-slate-200 p-3" onToggle={event=>{if(event.currentTarget.open)void load();}}><summary className="cursor-pointer text-sm font-medium text-[#00488e]">Use a customer from recent quotations</summary><p className="mt-2 text-xs text-slate-600">Choose a customer to fill empty contact fields. Check the details before issuing.</p><label className="quote-label mt-2 block">Find customer<input className="quote-input mt-1" value={search} onChange={event=>setSearch(event.target.value)} /></label>{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}{customers&&<div className="mt-2 flex max-h-48 flex-col gap-1 overflow-y-auto">{matches.length?matches.map(customer=><button className="quote-text-button text-left" type="button" key={customer.name} onClick={()=>onSelect(customer)}>{customer.name}</button>):<p className="text-sm text-slate-500">No matching customer in recent quotations.</p>}</div>}</details>;
}
