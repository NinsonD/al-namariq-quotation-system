import { calculateInsulation, defaultInsulationQuote, type InsulationQuote } from './calculator';
import { canEditQuoteItems, type UserRole } from '@/lib/auth/permissions';
import { skylineError } from '@/lib/skyline/storage';
import { NextResponse } from 'next/server';
export function prepareInsulationQuote(value: unknown, role: UserRole, previous?: InsulationQuote) {
 const result=calculateInsulation(value as InsulationQuote);const data=result.data;
 if(!canEditQuoteItems(role)&&(JSON.stringify(data.items)!==JSON.stringify(previous?.items||defaultInsulationQuote().items)||data.netAdjustment!==(previous?.netAdjustment||0)))throw new Error('Only administrators and estimators can change materials or pricing.');
 return {data,record:{quoteNumber:data.quoteNumber,projectName:data.projectName,clientName:data.clientName,systemCode:'INS-GENERAL',status:data.status,payload:JSON.stringify(data),totalAed:result.total,ratePerM2:result.rate}};
}
export function insulationError(error: unknown) { if(error instanceof Error&&error.message==='Quotation total is too large.')return NextResponse.json({error:error.message},{status:400});return skylineError(error); }
