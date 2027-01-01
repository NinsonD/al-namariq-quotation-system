import assert from 'node:assert/strict';
import { allocateSerial, serialYear } from '../src/lib/quotation/register';

async function main() {
 const scopes = new Map<string, number>();
 const existing = { knauf: [] as string[], skyline: [] as string[], insulation: [] as string[], register: [] as {serialNumber:string;reference:string}[] };
 const select = (rows:string[]) => ({findMany: async ({where}:{where:{quoteNumber:{startsWith:string}}})=>rows.filter(x=>x.startsWith(where.quoteNumber.startsWith)).map(quoteNumber=>({quoteNumber}))});
 const tx = {
  quotation:select(existing.knauf),skylineQuotation:select(existing.skyline),insulationQuotation:select(existing.insulation),
  quotationRegister:{findMany:async()=>existing.register},
  quotationSequence:{
   upsert:async ({where,create}:{where:{scope:string};create:{lastNumber:number}})=>{if(!scopes.has(where.scope))scopes.set(where.scope,create.lastNumber);},
   updateMany:async ({where,data}:{where:{scope:string;lastNumber:{lt:number}};data:{lastNumber:number}})=>{if((scopes.get(where.scope)??0)<where.lastNumber.lt)scopes.set(where.scope,data.lastNumber);},
   update:async ({where}:{where:{scope:string}})=>{const lastNumber=(scopes.get(where.scope)??0)+1;scopes.set(where.scope,lastNumber);return {lastNumber};},
  },
 };
 assert.equal(serialYear(new Date('2026-12-31T19:59:59Z')),2026);
 assert.equal(serialYear(new Date('2026-12-31T20:00:00Z')),2027);
 const date=new Date('2027-01-01T00:00:00Z');
 assert.equal(await allocateSerial(tx as never,'INS',date),'ANM-QTN-2027-000001');
 assert.equal(await allocateSerial(tx as never,'SKY',date),'ANM-QTN-2027-000002');
 assert.equal(await allocateSerial(tx as never,'KNF',date),'ANM-QTN-2027-000003');
 existing.skyline.push('ANM-QTN-2027-000012-R01');
 existing.register.push({serialNumber:'ANM-QTN-2027-000015-R01',reference:'ANM-QTN-2027-000015-R01'});
 assert.equal(await allocateSerial(tx as never,'INS',date),'ANM-QTN-2027-000016');
 assert.equal(await allocateSerial(tx as never,'SKY',new Date('2028-01-01T00:00:00Z')),'ANM-QTN-2028-000001');
 assert.equal(await allocateSerial(tx as never,'SKY',new Date('2026-01-01T00:00:00Z')),'ANM-SKY-2026-000001');
 console.log('Universal quotation serials, cross-division sequence, revision recovery and yearly reset passed.');
}
main().catch(error=>{console.error(error);process.exitCode=1});
