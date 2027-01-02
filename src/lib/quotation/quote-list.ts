export type Division='insulation'|'skyline';
export type ListView='all'|'mine'|'revisions'|'pending';
export function listView(value:unknown):ListView{return value==='mine'||value==='revisions'||value==='pending'?value:'all';}
export function isRevision(reference:string):boolean{return /-R\d{2,4}$/i.test(reference);}
export function hasPendingPrice(division:Division,payload:string):boolean {
 try{const value=JSON.parse(payload);return Array.isArray(value.items)&&value.items.some((item:unknown)=>Boolean(item&&typeof item==='object'&&(division==='insulation'?(item as {pricePending?:unknown}).pricePending===true:(item as {sellingPrice?:unknown}).sellingPrice===null)));}catch{return false;}
}
