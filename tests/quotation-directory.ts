import assert from 'node:assert/strict';
import {customerDirectorySchema,productDirectorySchema,quotationProductDescription} from '../src/lib/quotation/directory';

const customer=customerDirectorySchema.parse({name:' Example LLC ',trn:'',active:true});
assert.equal(customer.name,'Example LLC');
assert.equal(customer.address,'');
assert.throws(()=>customerDirectorySchema.parse({name:'',active:true}));
const product=productDirectorySchema.parse({description:'Board 12.5mm',brand:'Knauf',size:'1200 x 2400mm',unit:'SHEET',rate:41.89465,effectiveDate:'2027-01-01',source:'Supplier quote',active:true});
assert.equal(product.rate,41.89465);
assert.equal(quotationProductDescription(product),'Board 12.5mm | Knauf | 1200 x 2400mm');
assert.equal(quotationProductDescription({...product,description:'Knauf Board 12.5mm'}),'Knauf Board 12.5mm | 1200 x 2400mm');
assert.throws(()=>productDirectorySchema.parse({...product,rate:0}));
assert.throws(()=>productDirectorySchema.parse({...product,effectiveDate:'not-a-date'}));
assert.throws(()=>quotationProductDescription({...product,description:'A'.repeat(290)}));
console.log('Directory validation and quotation snapshot descriptions passed.');
