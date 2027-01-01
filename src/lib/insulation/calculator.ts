import { z } from 'zod';
import type { CalculationResult, KnaufSystemDefinition, QuoteMetaData } from '../engine/types';
export const families = ['Rock wool', 'Glass wool', 'Elastomeric foam', 'PIR / PUR', 'XPS / EPS', 'Accessories', 'Other'] as const;
const text = z.string().trim().max(300);
export const insulationTermFields = [
 { key: 'pricesTerms', label: 'Prices' },
 { key: 'delivery', label: 'Delivery' },
 { key: 'validityTerms', label: 'Validity' },
 { key: 'paymentTerms', label: 'Payment' },
 { key: 'stockNote', label: 'Stock availability note' },
 { key: 'packagingTerms', label: 'Packaging and sizing' },
] as const;
const termTitlesSchema = z.object({
 pricesTerms: text.default('Prices'),
 paymentTerms: text.default('Payment'), delivery: text.default('Delivery'),
 validityTerms: text.default('Additional validity terms'), stockNote: text.default('Stock availability note'),
 packagingTerms: text.default('Packaging and sizing'),
});
export const DEFAULT_QUOTE_INTRO = 'Thank you for your enquiry. We quote our best prices and delivery as follows:';
const positive = z.number().finite().positive().max(1e7);
const number = z.number().finite().min(0).max(1e7);
export const itemSchema = z.object({ id: z.string().min(1).max(100), family: z.enum(families), description: text.min(1), manufacturer: text, application: text, thickness: number.max(1000), density: number.max(10000), conductivity: number.max(10), facing: text, fireClass: text, standard: text, approval: text, lengthMm: number.default(0), widthMm: number.default(0), unit: z.enum(['m2','m','pack','piece','roll','kg','set','M','box','sheet']), quantity: positive, coverage: positive, allowance: number.max(100), rate: number.max(1e6), pricePending: z.boolean().default(false) });
export const insulationSchema = z.object({ termTitles: termTitlesSchema.default(() => termTitlesSchema.parse({})), pricesTerms: text.default(''), quoteNumber: text.min(1), revisionNumber: z.number().int().min(0).max(9999).default(0), revisionOf: text.default(''), customerAddress: text.default(''), customerTrn: text.default(''), companyName: text.default(''), contactPerson: text.default(''), contactPhone: text.default(''), contactEmail: text.default(''), introduction: text.default(DEFAULT_QUOTE_INTRO), acknowledgement: text.max(150).default(''), authorizedBy: text.max(150).default(''), projectName: text, clientName: text, salesman: text.max(150), date: z.iso.date(), status: z.enum(['DRAFT','ISSUED','APPROVED','REVISED','CANCELLED']), area: number.max(1e6).default(0), emirate: z.enum(['Dubai','Abu Dhabi','Sharjah','Ajman','Umm Al Quwain','Ras Al Khaimah','Fujairah']), scope: z.enum(['Supply only','Supply and installation']), validityDays: z.number().int().min(0).max(365), pricingMode: z.enum(['DIRECT','LEGACY']).default('LEGACY'), netAdjustment: z.number().finite().min(-1e6).max(1e6).default(0), adjustmentLabel: text.default('Rounding').transform(value => value === 'Workbook rounding adjustment' ? 'Rounding' : value), vatPercent: z.number().finite().min(0).max(100).default(0), roundTotal: z.boolean().default(false), validityTerms: text.default(''), stockNote: text.default('Stock availability subject to prior sales.'), packagingTerms: text.default("Materials are supplied according to the company's packaging and sizing standards."), paymentTerms: text.max(300), delivery: text, projectSpecification: text, items: z.array(itemSchema).min(1).max(100).refine(items=>new Set(items.map(i=>i.id)).size===items.length,'Material IDs must be unique.') }).refine(data => Boolean(data.companyName || data.clientName || data.projectName), 'Enter a company, project or customer name.');
export type InsulationQuote = z.infer<typeof insulationSchema>;
export type InsulationItem = z.infer<typeof itemSchema>;
export function newItem(id: string, family: InsulationItem['family'] = 'Rock wool'): InsulationItem { return {id, family, description: `${family} insulation`, manufacturer:'', application:'', thickness:0,density:0,conductivity:0,facing:'',fireClass:'',standard:'',approval:'',lengthMm:0,widthMm:0,unit:'m2',quantity:1,coverage:1,allowance:0,rate:0,pricePending:false}; }
export function defaultInsulationQuote(): InsulationQuote { return {pricesTerms:'',termTitles:termTitlesSchema.parse({}),quoteNumber:'Assigned on save',revisionNumber:0,revisionOf:'',customerAddress:'',customerTrn:'',companyName:'',contactPerson:'',contactPhone:'',contactEmail:'',introduction:DEFAULT_QUOTE_INTRO,acknowledgement:'',authorizedBy:'',projectName:'',clientName:'',salesman:'',date:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dubai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),status:'DRAFT',area:0,emirate:'Dubai',scope:'Supply only',validityDays:30,pricingMode:'DIRECT',netAdjustment:0,adjustmentLabel:'Rounding',vatPercent:5,roundTotal:false,validityTerms:'',stockNote:'Stock availability subject to prior sales.',packagingTerms:"Materials are supplied according to the company's packaging and sizing standards.",paymentTerms:'To be discussed and finalized.',delivery:'To be mutually agreed.',projectSpecification:'',items:[{...newItem('first'),pricePending:true}]}; }
export function insulationTerms(data: InsulationQuote): string[] {
 return insulationTermFields.flatMap(({key}) => {
  const body = data[key].trim();
  const title = data.termTitles[key].trim();
  return body ? [title ? `${title}: ${body}` : body] : [];
 });
}
export const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
export const unitLabels: Record<string,string> = {m2:'SQM',m:'LM',pack:'PACK',piece:'NOS',roll:'ROLL',kg:'KG',set:'SET', M:'M',box:'BOX',sheet:'SHEET'};
export function itemDescription(item: InsulationItem) { return [item.description,item.manufacturer,item.thickness?`${item.thickness} MM THICK`:'',item.density?`${item.density} KG/M3 DENSITY`:'',item.facing,item.widthMm&&item.lengthMm?`SIZE: (${item.widthMm}MM X ${item.lengthMm}MM)`:'',item.application,item.fireClass?`Fire: ${item.fireClass}`:'',item.standard,item.approval?`Approval: ${item.approval}`:''].filter(Boolean).join(' - '); }
export function calculateInsulation(input: InsulationQuote) {
 const data = insulationSchema.parse(input);
 const items = data.items.map(item=>{ const required=item.quantity*(1+item.allowance/100); const quantity=data.pricingMode==='DIRECT'?item.quantity:item.unit==='pack'?Math.ceil(required/item.coverage):required; const total=data.pricingMode==='DIRECT'?roundMoney(quantity*item.rate):quantity*item.rate; const resistance=item.conductivity>0&&item.thickness>0?item.thickness/1000/item.conductivity:null; if(!Number.isFinite(total)||total>1e12)throw new Error('Quotation total is too large.');return {...item,supplyQuantity:quantity,total,resistance}; });
 const sum=items.reduce((s,i)=>s+i.total,0);const subtotal=data.pricingMode==='DIRECT'?roundMoney(sum):sum;const total=data.netAdjustment?roundMoney(subtotal+data.netAdjustment):subtotal;if(total<0)throw new Error('Quotation total is too large.');if(total>1e12)throw new Error('Quotation total is too large.');
 if(['ISSUED','APPROVED'].includes(data.status)&&items.some(i=>i.pricePending||i.rate<=0))throw new Error('Enter a selling price for every material before issuing or approving.');
 const tax=roundMoney(total*data.vatPercent/100);const grandTotal=roundMoney(total+tax);const roundedTotal=data.roundTotal?Math.round(grandTotal):grandTotal;
 return {data,items,subtotal,total,hasPending:items.some(i=>i.pricePending),rate:data.area?total/data.area:0,tax,grandTotal,roundedTotal,roundingAdjustment:roundMoney(roundedTotal-grandTotal)};
}
export const INSULATION_NOTE = 'Quantities and specifications are subject to approved project drawings, product datasheets and consultant/authority acceptance. Product fire classification does not establish assembly fire resistance. R-values are for the insulation layer only; full assembly U-value and condensation design require separate verification. Prices exclude VAT. No product compliance is certified by this quotation.';
export function insulationDocument(input: InsulationQuote) {
 const result=calculateInsulation(input);const data=result.data;
 const valid=new Date(`${data.date}T00:00:00Z`);valid.setUTCDate(valid.getUTCDate()+data.validityDays);
 const meta: QuoteMetaData={...data,brand:'INSULATION',projectDetails:[{label:'EMIRATE',value:data.emirate},{label:'SCOPE',value:data.scope},{label:'VALID UNTIL',value:valid.toISOString().slice(0,10)}],terms:[...insulationTerms(data),`Project specification: ${data.projectSpecification||'Subject to approved specification'}`,INSULATION_NOTE]};
 const system: KnaufSystemDefinition={code:'INS-GENERAL',name:'Thermal and acoustic insulation',category:'WALL_LINING',supportsDeflection:false,baseMaterials:[]};
 const calc: CalculationResult={scaleM2:data.area,baseItems:result.items.map(i=>({productName:[i.description,i.manufacturer,i.application,i.thickness?`${i.thickness} mm`:'',i.density?`${i.density} kg/m3`:'',i.conductivity?`Lambda ${i.conductivity} W/mK`:'',i.resistance?`R ${i.resistance.toFixed(3)} m2K/W`:'',i.facing,i.fireClass?`Fire: ${i.fireClass}`:'',i.standard,i.approval?`Approval: ${i.approval}`:'',i.unit==='pack'?`${i.coverage} m2/pack`:''].filter(Boolean).join(' | '),factorPerM2:data.area?i.supplyQuantity/data.area:0,factorOverridden:true,unit:i.unit,totalQuantity:i.supplyQuantity,unitPriceAed:i.rate,totalPriceAed:i.total,isHeadDeflection:false})),deflectionItems:[],baseTotalAed:result.total,baseRatePerM2:result.rate,deflectionTotalAed:0,deflectionRatePerM2:0,grandTotalAed:result.total,grandRatePerM2:result.rate};
 return {meta,system,calc};
}
