import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import ExcelJS from 'exceljs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { calculateSkyline, skylineTerms, type SkylineQuote } from './calculator';
import { amountInWords } from '../insulation/words';
function skylineForDocument(data: SkylineQuote) {
 const calculation=calculateSkyline(data);
 const total=calculation.total;
 const tax=Math.round(total*data.vatPercent)/100;
 const grandTotal=total+tax;
 const roundedTotal=grandTotal;
 const revisionNumber=Number(data.quoteNumber.match(/-R(\d+)$/)?.[1] || 0);
 return { data:{...data, revisionNumber, revisionOf:data.quoteNumber.replace(/-R\d{2,4}$/, ''), netAdjustment:0, adjustmentLabel:'',}, items:calculation.items.map(item=>({description:item.productName+(item.remarks ? ` (${item.remarks})` : ''),supplyQuantity:item.quantity,unit:item.unit,rate:item.unitPrice,total:item.total})), subtotal:total,total,tax,grandTotal,roundedTotal,roundingAdjustment:roundedTotal-grandTotal };
}
const money=(n:number)=>n.toLocaleString('en-AE',{minimumFractionDigits:2,maximumFractionDigits:2});
const date=(value:string)=>{const [y,m,d]=value.split('-');return `${d}-${m}-${y}`;};
function validUntil(q:SkylineQuote){const d=new Date(`${q.date}T00:00:00Z`);d.setUTCDate(d.getUTCDate()+q.validityDays);return d.toISOString().slice(0,10);}
const terms=skylineTerms;
export async function skylineFormattedPdf(input:SkylineQuote){
 const r=skylineForDocument(input),q=r.data;const doc=await PDFDocument.create();const font=await doc.embedFont(StandardFonts.Helvetica);const bold=await doc.embedFont(StandardFonts.HelveticaBold);const logo=await doc.embedPng(await readFile(path.join(process.cwd(),'public/logo/logo.png')));
 const blue=rgb(0,0.282,0.557),orange=rgb(0.973,0.424,0.161),ink=rgb(0.09,0.13,0.19),grey=rgb(0.4,0.45,0.5),border=rgb(0.81,0.84,0.88);const W=595.28,H=841.89,M=36,C=W-2*M;
 let page=doc.addPage([W,H]),y=H-36;
 const clean=(s:string)=>s.replace(/[\u2010-\u2015]/g,'-').replace(/[^\x20-\x7e\u00a0-\u00ff]/g,' ');
 function wrap(s:string,width:number,size=8){const lines:string[]=[];let line='';for(const word of clean(s).split(/\s+/)){const candidate=line?line+' '+word:word;if(font.widthOfTextAtSize(candidate,size)<=width){line=candidate;continue;}if(line){lines.push(line);line='';}let remaining=word;while(font.widthOfTextAtSize(remaining,size)>width){let end=remaining.length-1;while(font.widthOfTextAtSize(remaining.slice(0,end),size)>width)end--;lines.push(remaining.slice(0,end));remaining=remaining.slice(end);}line=remaining;}if(line)lines.push(line);return lines;}

 const text=(s:string,x:number,top:number,size=8,strong=false,color=ink)=>page.drawText(clean(s),{x,y:top,size,font:strong?bold:font,color});
 function next(){page=doc.addPage([W,H]);y=H-36;text('AL NAMARIQ | QUOTATION',M,y,9,true,blue);text(q.quoteNumber,M,y-14,8);y-=34;}
 function space(height:number){if(y-height<52)next();}
 const dims=logo.scaleToFit(112,48);page.drawImage(logo,{x:M,y:y-dims.height,width:dims.width,height:dims.height});text('AL NAMARIQ BUILDING MATERIAL TRADING CO. LTD',M+130,y-10,10,true,blue);text('Building Materials',M+130,y-24,8,true);text('Tel: +971 6 5328033 | P.O. Box 25569, Sharjah, UAE',M+130,y-36,7,false,grey);text('info@namariqgroup.com | namariqgroup.com',M+130,y-47,7,false,grey);y-=68;
 text(q.clientName?'QUOTATION':'PROJECT QUOTATION',M,y,14,true,blue);text(q.quoteNumber,W-M-bold.widthOfTextAtSize(q.quoteNumber,9),y,9,true,orange);y-=15;page.drawLine({start:{x:M,y},end:{x:W-M,y},color:blue,thickness:1.4});y-=13;
 const left=285,right=C-left-10;
 const leftFields=[['Customer:',q.clientName],['Address:',q.customerAddress],['Project:',q.projectName],['Company:',q.companyName],['Attention:',q.contactPerson]].filter(([,value])=>value.trim());
 const rightFields=[['Date:',date(q.date)],['Valid Till:',date(validUntil(q))],['Supplier:',q.supplier],['Brand:',q.brandName],['Phone:',q.contactPhone],['Email:',q.contactEmail],['Sales Person:',q.salesman]].filter(([,value])=>value.trim());
 const prepare=(fields:string[][],width:number,labelWidth:number)=>fields.map(([label,value])=>({label,lines:wrap(value,width-labelWidth-16,8)}));
 const identity=prepare(leftFields,left,70),contacts=prepare(rightFields,right,65);
 const height=(fields:typeof identity)=>14+fields.reduce((sum,field)=>sum+Math.max(1,field.lines.length)*10+5,0);
 const h=Math.max(64,height(identity),height(contacts));
 for(const [x,width] of [[M,left],[M+left+10,right]])page.drawRectangle({x,y:y-h,width,height:h,color:rgb(0.97,0.98,0.99),borderColor:border,borderWidth:0.5});
 function details(fields:typeof identity,x:number,labelWidth:number){let top=y-14;for(const field of fields){text(field.label,x+8,top,8,true);field.lines.forEach((line,i)=>text(line,x+labelWidth,top-i*10));top-=Math.max(1,field.lines.length)*10+5;}}
 details(identity,M,70);details(contacts,M+left+10,65);
 y-=h+20;if(q.revisionNumber){text(`Revision: R${String(q.revisionNumber).padStart(2,'0')} | Original: ${q.revisionOf}`,M,y,7,true,blue);y-=18;}
 if(q.introduction){for(const line of wrap(q.introduction,C,8)){space(12);text(line,M,y,8);y-=12;}y-=4;}
 space(55);
 const widths=[25,245,65,45,70,73.28],xs=[M,M+25,M+270,M+335,M+380,M+450];
 function tableHeader(){page.drawRectangle({x:M,y:y-24,width:C,height:24,color:blue});['S.No.','Description','Qty','UOM','Rate (AED)','Amount (AED)'].forEach((s,i)=>{const size=7;const width=bold.widthOfTextAtSize(s,size);const x=i===1?xs[i]+6:i===0||i===3?xs[i]+(widths[i]-width)/2:xs[i]+widths[i]-5-width;text(s,x,y-15,size,true,rgb(1,1,1));});y-=24;}
 tableHeader();
 for(const [index,item] of r.items.entries()){const lines=wrap(item.description,widths[1]-12,8);const fullHeight=Math.max(25,lines.length*11+10);if(y-fullHeight<52&&fullHeight<H-120){next();tableHeader();}let position=0;while(position<lines.length){if(y<80){next();tableHeader();}const count=Math.min(lines.length-position,Math.max(1,Math.floor((y-58)/11)));const height=Math.max(25,count*11+10);page.drawRectangle({x:M,y:y-height,width:C,height,color:index%2?rgb(0.97,0.98,0.99):rgb(1,1,1),borderColor:border,borderWidth:0.4});lines.slice(position,position+count).forEach((line,i)=>text(line,xs[1]+6,y-14-i*11));if(position===0){text(String(index+1),M+4,y-14,8);[item.supplyQuantity.toLocaleString('en-AE',{maximumFractionDigits:6}),item.unit,item.rate.toLocaleString('en-AE',{minimumFractionDigits:2,maximumFractionDigits:6}),money(item.total)].forEach((s,i)=>{const x=xs[i+2]+widths[i+2]-5-font.widthOfTextAtSize(s,8);text(s,x,y-14,8);});}y-=height;position+=count;if(position<lines.length){next();tableHeader();}}}
 space(q.netAdjustment?172:120);y-=12;
 for(const [label,value,strong] of [...(q.netAdjustment?[['Items subtotal',r.subtotal,false],[q.adjustmentLabel,r.data.netAdjustment,false]]:[]),['Total',r.total,false],[`VAT (${q.vatPercent}%)`,r.tax,false],['Grand Total',r.grandTotal,false],['Amount Payable',r.grandTotal,true]] as [string,number,boolean][]){if(strong)page.drawRectangle({x:M+300,y:y-20,width:C-300,height:22,color:blue});text(label,M+308,y-13,8,strong,strong?rgb(1,1,1):ink);const valueText='AED '+money(value);text(valueText,W-M-6-(strong?bold:font).widthOfTextAtSize(valueText,8),y-13,8,strong,strong?rgb(1,1,1):ink);y-=23;}
 y-=8;for(const line of wrap('Amount: '+amountInWords(r.roundedTotal),C,8)){space(12);text(line,M,y-9,8,true);y-=12;}
 const quotationTerms=terms(q);
 const termsHeight=quotationTerms.length?30+quotationTerms.reduce((height,term,index)=>height+wrap(`${index+1}. ${term}`,C,8).length*12+4,0):0;
 // Keep the closing block above the footer when it fits on one page.
 const authorizedLines=q.authorizedBy.trim()?wrap('Authorized by: '+q.authorizedBy,C,8):[];
 const closingTop=120+termsHeight+authorizedLines.length*12;
 if(closingTop<=H-80){if(y<closingTop)next();y=closingTop;}
 if(quotationTerms.length){space(50);y-=14;text('Terms and Conditions',M,y,9,true,blue);y-=16;}for(const [index,term] of quotationTerms.entries()){for(const line of wrap(`${index+1}. ${term}`,C,8)){space(12);text(line,M,y,8);y-=12;}y-=4;}
 space(65);y-=10;text('Thanks & Best Regards,',M,y,8);y-=14;text('Al Namariq Building Materials Trading Company',M,y,8,true);for(const line of authorizedLines){space(14);y-=14;text(line,M,y,8,true);}
 doc.getPages().forEach((p,i)=>{const note='This is a system-generated quotation.';p.drawText(note,{x:(W-font.widthOfTextAtSize(note,5.5))/2,y:8,size:5.5,font,color:grey});p.drawLine({start:{x:M,y:32},end:{x:W-M,y:32},color:border,thickness:0.5});p.drawText('Al Namariq Building Materials',{x:M,y:20,size:7,font,color:grey});p.drawText(`Page ${i+1} of ${doc.getPageCount()}`,{x:W-M-55,y:20,size:7,font,color:grey});});return doc.save();
}
export async function skylineFormattedExcel(input:SkylineQuote){const r=skylineForDocument(input),q=r.data;const wb=new ExcelJS.Workbook();wb.creator='Al Namariq';const ws=wb.addWorksheet('Quotation');ws.columns=[{width:8},{width:80},{width:16},{width:12},{width:22},{width:25}];ws.views=[{state:'frozen',ySplit:11}];
 const logo=wb.addImage({buffer:await readFile(path.join(process.cwd(),'public/logo/logo.png')) as unknown as ExcelJS.Buffer,extension:'png'});ws.addImage(logo,{tl:{col:0,row:0},ext:{width:140,height:68}});
 const merged=(row:number,value:string)=>{ws.mergeCells(`B${row}:F${row}`);ws.getCell(`B${row}`).value=value;ws.getCell(`B${row}`).alignment={wrapText:true,vertical:'middle'};ws.getRow(row).height=Math.max(24,value.split('\n').reduce((sum,line)=>sum+Math.max(1,Math.ceil(line.length/140)),0)*14);};
 merged(5,'AL NAMARIQ BUILDING MATERIAL TRADING CO. LTD');ws.getCell('B5').font={bold:true,size:14,color:{argb:'FF00488E'}};merged(6,q.clientName?'QUOTATION':'PROJECT QUOTATION');merged(7,[q.clientName?'Customer: '+q.clientName:'',q.customerAddress?'Address: '+q.customerAddress:'',q.projectName?'Project: '+q.projectName:'',q.companyName?'Company: '+q.companyName:'',q.contactPhone?'Phone: '+q.contactPhone:'',q.contactEmail?'Email: '+q.contactEmail:'',q.supplier?'Supplier: '+q.supplier:'',q.brandName?'Brand: '+q.brandName:''].filter(Boolean).join('\n')+(q.contactPerson?'\nAttention: '+q.contactPerson:''));merged(8,`Quotation No: ${q.quoteNumber} | Date: ${date(q.date)} | Valid Till: ${date(validUntil(q))}${q.revisionNumber?` | Revision: R${String(q.revisionNumber).padStart(2,'0')}`:''}`);if(q.salesman.trim())merged(9,`Sales Person: ${q.salesman}`);if(q.introduction)merged(10,q.introduction);
 ws.getRow(11).values=['S.No.','Description','Qty','UOM','Rate (AED)','Amount (AED)'];ws.getRow(11).eachCell(c=>{c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF00488E'}};c.font={bold:true,color:{argb:'FFFFFFFF'}};c.alignment={horizontal:Number(c.col)===2?'left':Number(c.col)===1||Number(c.col)===4?'center':'right',vertical:'middle',wrapText:true};});let row=12;
 for(const [index,item] of r.items.entries()){ws.getRow(row).values=[index+1,item.description,item.supplyQuantity,item.unit,item.rate,{formula:`ROUND(C${row}*E${row},2)`,result:item.total}];ws.getCell(`B${row}`).alignment={wrapText:true,vertical:'top'};ws.getRow(row).height=Math.max(30,Math.ceil(item.description.length/75)*14);ws.getCell(`E${row}`).numFmt='#,##0.00####';ws.getCell(`F${row}`).numFmt='#,##0.00';ws.getCell(`C${row}`).numFmt='#,##0.######';row++;}
 row++;const lastItem=row-2;let subtotalRow=0;if(q.netAdjustment){subtotalRow=row;ws.getCell(`E${row}`).value='Items subtotal';ws.getCell(`F${row}`).value={formula:`SUM(F12:F${lastItem})`,result:r.subtotal};ws.getCell(`F${row}`).numFmt='#,##0.00';row++;ws.getCell(`E${row}`).value=q.adjustmentLabel;ws.getCell(`E${row}`).alignment={wrapText:true};ws.getRow(row).height=30;ws.getCell(`F${row}`).value=q.netAdjustment;ws.getCell(`F${row}`).numFmt='#,##0.00';row++;}const totalRow=row;ws.getCell(`E${row}`).value='Total';ws.getCell(`F${row}`).value={formula:subtotalRow?`F${subtotalRow}+F${subtotalRow+1}`:`SUM(F12:F${lastItem})`,result:r.total};row++;const taxRow=row;ws.getCell(`E${row}`).value=`VAT (${q.vatPercent}%)`;ws.getCell(`F${row}`).value={formula:`ROUND(F${totalRow}*${q.vatPercent}/100,2)`,result:r.tax};row++;const grandRow=row;ws.getCell(`E${row}`).value='Grand Total';ws.getCell(`F${row}`).value={formula:`F${totalRow}+F${taxRow}`,result:r.grandTotal};row++;ws.getCell(`E${row}`).value='Amount Payable';ws.getCell(`F${row}`).value={formula:`F${grandRow}`,result:r.roundedTotal};ws.getRow(row).font={bold:true,color:{argb:'FF00488E'}};for(let i=totalRow;i<=row;i++)ws.getCell(`F${i}`).numFmt='#,##0.00';row+=2;merged(row++,'Amount: '+amountInWords(r.roundedTotal));if(terms(q).length){row++;merged(row++,'Terms and Conditions');}for(const [i,term] of terms(q).entries())merged(row++,`${i+1}. ${term}`);row++;merged(row++,'Thanks & Best Regards, Al Namariq Building Materials Trading Company');if(q.authorizedBy.trim())merged(row++,`Authorized by: ${q.authorizedBy}`);ws.pageSetup={paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:'11:11',printArea:`A1:F${row}`};ws.headerFooter.oddFooter='&LAl Namariq&CThis is a system-generated quotation.&R&P / &N';return wb.xlsx.writeBuffer();}
