const DAY=86400000;
export function validUntilDate(date:string,days:number):string {
 const start=Date.parse(`${date}T00:00:00Z`);
 return Number.isFinite(start)?new Date(start+days*DAY).toISOString().slice(0,10):'';
}
export function validityDaysBetween(date:string,end:string):number|null {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{4}-\d{2}-\d{2}$/.test(end))return null;
 const start=Date.parse(`${date}T00:00:00Z`),finish=Date.parse(`${end}T00:00:00Z`);
 const days=(finish-start)/DAY;
 return Number.isInteger(days)&&days>=0&&days<=365?days:null;
}
