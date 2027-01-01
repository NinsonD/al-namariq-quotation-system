'use client';
import {useEffect,useState} from 'react';

/** Browser-only recovery. Never silently applies a copy or writes a quotation to the server. */
export default function DraftRecovery({storageKey,data,baseline,onRestore}:{storageKey:string;data:string;baseline:string;onRestore:(value:unknown)=>void}){
 const [candidate,setCandidate]=useState<{data:string;base:string;savedAt:string}|null>(null);
 const [ready,setReady]=useState(false);const [notice,setNotice]=useState('');
 useEffect(()=>{const timer=window.setTimeout(()=>{try{const raw=localStorage.getItem(storageKey);if(raw){const value=JSON.parse(raw);if(typeof value.data==='string'&&typeof value.base==='string')setCandidate(value);}}catch{setNotice('Browser draft recovery is unavailable.');}setReady(true);},0);return()=>window.clearTimeout(timer);},[storageKey]);
 useEffect(()=>{if(!ready||candidate)return;const timer=window.setTimeout(()=>{try{if(data===baseline)localStorage.removeItem(storageKey);else localStorage.setItem(storageKey,JSON.stringify({data,base:baseline,savedAt:new Date().toISOString()}));}catch{setNotice('Browser draft recovery is unavailable.');}},1000);return()=>window.clearTimeout(timer);},[ready,candidate,data,baseline,storageKey]);
 function discard(){try{localStorage.removeItem(storageKey);}catch{}setCandidate(null);}
 function restore(){if(!candidate)return;try{const value=JSON.parse(candidate.data);if(!value||typeof value!=='object'||!Array.isArray(value.items)||value.items.length<1||value.items.length>100)throw Error();onRestore(value);discard();setNotice('Recovered changes are not saved. Review them and save the draft.');}catch{setNotice('The browser copy could not be restored.');}}
 return <div className="text-sm">{candidate&&<div className="quote-panel space-y-2 border-amber-300 p-4" role="status"><p>A browser copy of unsaved changes is available. {candidate.base!==baseline?'The saved quotation has changed since this copy was made, so it cannot be restored automatically.':''}</p><div className="flex gap-3"><button type="button" className="quote-button-secondary" disabled={candidate.base!==baseline} onClick={restore}>Restore browser copy</button><button type="button" className="quote-text-button" onClick={discard}>Discard browser copy</button></div></div>}{notice&&<p className="mt-2 text-xs text-slate-600" role="status">{notice}</p>}<p className="mt-2 text-xs text-slate-500">Unsaved draft changes may be stored in this browser on this device for recovery.</p></div>;
}
