const {PrismaClient}=require('@prisma/client');
const {gunzipSync}=require('node:zlib');
const db=new PrismaClient();
async function main(){
 if(!process.env.QUOTATION_IMPORT_GZIP)return;
 const data=JSON.parse(gunzipSync(Buffer.from(process.env.QUOTATION_IMPORT_GZIP,'base64')).toString('utf8'));
 const marker='IMPORT-LOCAL-20261104';
 if(await db.quotationSequence.findUnique({where:{scope:marker}})){console.log('Quotation migration already completed.');return;}
 const summary=await db.$transaction(async tx=>{
  if(await tx.user.count()||await tx.quotation.count()||await tx.skylineQuotation.count()||await tx.insulationQuotation.count())throw Error('Destination contains records; import stopped without replacing data.');
  const systems=await tx.knaufSystem.findMany();const map=new Map(data.KnaufSystem.map(s=>[s.id,systems.find(t=>t.code===s.code)?.id]));
  const clean=row=>{const out={...row};for(const key of ['createdAt','updatedAt','quotedAt','deletedAt'])if(out[key]!=null)out[key]=new Date(typeof out[key]==='number'?out[key]:/^\d+$/.test(out[key])?Number(out[key]):out[key]);for(const key of ['includeDeflection','factorOverridden','isHeadDeflection'])if(key in out)out[key]=Boolean(out[key]);return out;};
  for(const user of data.users)await tx.user.create({data:user});
  for(const row of data.MasterProductPrice){const {id,...v}=clean(row);await tx.masterProductPrice.upsert({where:{productName:v.productName},create:v,update:{defaultPriceAed:v.defaultPriceAed,unit:v.unit}});}
  for(const row of data.Quotation){const v=clean(row);v.systemId=map.get(v.systemId);if(!v.systemId)throw Error('Missing system');v.userId='production-admin';await tx.quotation.create({data:v});}
  await tx.quotationItem.createMany({data:data.QuotationItem.map(clean)});
  for(const [key,model] of [['SkylineQuotation','skylineQuotation'],['InsulationQuotation','insulationQuotation']])for(const row of data[key])await tx[model].create({data:{...clean(row),userId:'production-admin'}});
  await tx.quotationRegister.createMany({data:data.QuotationRegister.map(clean)});
  await tx.quotationEvent.createMany({data:data.QuotationEvent.map(row=>({...clean(row),actorId:row.actorId?'production-admin':null}))});
  for(const row of data.QuotationSequence)await tx.quotationSequence.upsert({where:{scope:row.scope},create:row,update:{lastNumber:row.lastNumber}});
  await tx.quotationSequence.create({data:{scope:marker,lastNumber:1}});
  const counts={knauf:await tx.quotation.count(),skyline:await tx.skylineQuotation.count(),insulation:await tx.insulationQuotation.count(),users:await tx.user.count(),events:await tx.quotationEvent.count()};
  if(counts.knauf!==data.Quotation.length||counts.skyline!==data.SkylineQuotation.length||counts.insulation!==data.InsulationQuotation.length||counts.events!==data.QuotationEvent.length)throw Error('Migration verification failed');return counts;
 },{timeout:120000,maxWait:10000});
 console.log('Quotation migration verified:',JSON.stringify(summary));
}
main().catch(error=>{console.error('Quotation import failed; no partial import was committed.',error.code||error.name);if(process.env.IMPORT_DEBUG==='1')console.error(error.message.split('\n').slice(-4).join('\n'));process.exitCode=1;}).finally(()=>db.$disconnect());
