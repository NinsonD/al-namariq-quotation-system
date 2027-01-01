'use client';
import {validityDaysBetween} from '@/lib/quotation/validity';
export default function ValidityChoices({date,onChange}:{date:string;onChange:(days:number)=>void}){
 const end=/^\d{4}-\d{2}-\d{2}$/.test(date)?new Date(Date.UTC(Number(date.slice(0,4)),Number(date.slice(5,7)),0)).toISOString().slice(0,10):'';
 const endDays=end?validityDaysBetween(date,end):null;
 return <div className="flex flex-wrap gap-2 text-xs"><span className="w-full text-slate-500">Quick validity choices</span>{[15,30].map(days=><button key={days} className="quote-text-button" type="button" onClick={()=>onChange(days)}>{days} days</button>)}{endDays!==null&&<button className="quote-text-button" type="button" onClick={()=>onChange(endDays)}>End of month</button>}</div>;
}
