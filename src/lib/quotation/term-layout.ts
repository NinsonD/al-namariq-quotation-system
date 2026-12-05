export function splitTerm(term:string,index:number){
 const value=term.replace(/^\s*\d+[).]\s*/, '').trim();
 const match=value.match(/^([^:]{1,40}):\s*([\s\S]+)$/);
 return {label:match?`${match[1].trim()}:`:`${index+1}.`,value:match?match[2].trim():value};
}
