export type PastedItem = { description:string; quantity:number; unit:string; rate:number|null };

/** Four tab-separated columns; an empty rate means pricing is still pending. */
export function parsePastedItems(text:string):PastedItem[] {
 const lines=text.split(/\r?\n/).filter(line=>line.trim());
 if(!lines.length)throw new Error('Paste at least one product row.');
 if(lines.length>100)throw new Error('A quotation can contain at most 100 items.');
 return lines.map((line,index)=>{
  const cells=line.split('\t').map(value=>value.trim());
  if(cells.length<3||cells.length>4)throw new Error(`Row ${index+1}: use Description, Quantity, Unit and optional Rate in separate columns.`);
  const [description,quantityText,unit,rateText='']=cells;
  const numeric=/^(?:\d+(?:\.\d*)?|\.\d+)$/;
  if(!description||description.length>300)throw new Error(`Row ${index+1}: enter a description (up to 300 characters).`);
  if(!numeric.test(quantityText)||Number(quantityText)<=0||Number(quantityText)>1e7)throw new Error(`Row ${index+1}: enter a positive quantity without commas.`);
  if(!unit||unit.length>20)throw new Error(`Row ${index+1}: enter a unit.`);
  if(rateText&&(!numeric.test(rateText)||Number(rateText)>1e6))throw new Error(`Row ${index+1}: enter a valid non-negative rate or leave it blank.`);
  return {description,quantity:Number(quantityText),unit,rate:rateText?Number(rateText):null};
 });
}

const units:Record<string,string>={SQM:'m2','M2':'m2','M²':'m2',LM:'m',M:'M',MTR:'M',METER:'M',METRE:'M',PACK:'pack',PKT:'pack',PCS:'piece',PC:'piece',NOS:'piece',PIECE:'piece',ROLL:'roll',KG:'kg',SET:'set',BOX:'box',SHEET:'sheet',SHT:'sheet'};
export function insulationPasteUnit(unit:string):string|null{return units[unit.toUpperCase()]||null;}
