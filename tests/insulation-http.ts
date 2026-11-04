import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { defaultInsulationQuote } from '../src/lib/insulation/calculator';
import ExcelJS from 'exceljs';
const base='http://localhost:3101';
async function main(){
 const login=await readFile('work/LOCAL-LOGIN.txt','utf8');const res=await fetch(base+'/api/auth/login',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({email:login.match(/Email: (.*)/)![1].trim(),password:login.match(/Password: (.*)/)![1].trim()})});assert.equal(res.status,200);const cookie=res.headers.get('set-cookie')!.split(';')[0];
 const request=(path:string,method='GET',body?:unknown)=>fetch(base+path,{method,headers:{Cookie:cookie,Origin:base,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 assert.equal((await fetch(base+'/api/insulation/quotes')).status,401);
 const data={...defaultInsulationQuote(),quoteNumber:'FORGED',clientName:'Insulation HTTP QA',projectName:'Isolated test',salesman:'QA'};data.items[0].rate=10;data.items[0].quantity=100;
 const responses=await Promise.all([request('/api/insulation/quotes','POST',data),request('/api/insulation/quotes','POST',data)]);const created=[];
 for(const response of responses){const quote=await response.json();assert.equal(response.status,201,JSON.stringify(quote));assert.match(quote.quoteNumber,/^ANM-INS-2026-\d{6}$/);created.push(quote);}
 assert.notEqual(created[0].quoteNumber,created[1].quoteNumber);const first=created[0];const saved=await(await request(`/api/insulation/quotes/${first.id}`)).json();assert.equal(saved.data.quoteNumber,first.quoteNumber);
 const pdf=await request(`/api/insulation/quotes/${first.id}/pdf`);assert.equal(pdf.status,200);assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0,4).toString(),'%PDF');
 const excel=await request(`/api/insulation/quotes/${first.id}/export`);assert.equal(excel.status,200);const wb=new ExcelJS.Workbook();await wb.xlsx.load(Buffer.from(await excel.arrayBuffer()) as never);assert.match(String(wb.worksheets[0].getCell('A6').value),/INSULATION/);
 assert.equal((await request(`/api/insulation/quotes/${first.id}`,'PATCH',{...saved.data,quoteNumber:'TAMPER',status:'ISSUED'})).status,200);
 const read=await(await request(`/api/insulation/quotes/${first.id}`)).json();assert.equal(read.data.quoteNumber,first.quoteNumber);assert.equal(read.data.status,'ISSUED');
 const report=await(await request('/api/reports/quotations?brand=INS')).json();assert.equal(report.count,2);assert.equal(report.totalValue,2000);
 assert.equal((await request('/api/insulation/quotes','POST',{...data,status:'ISSUED',items:[{...data.items[0],rate:0}]})).status,400);
 assert.equal((await request(`/api/insulation/quotes/${created[1].id}`,'DELETE')).status,204);
 const deleted=await(await request('/api/reports/quotations?brand=INS&deleted=yes')).json();assert.equal(deleted.count,2);assert.equal(deleted.deletedCount,1);
 console.log('Isolated HTTP: auth, concurrent serials, save/read/update, immutable reference, PDF/Excel, reports, invalid issue and deletion history passed.');
}main();
