import {z} from 'zod';
const text=(length=300)=>z.string().trim().max(length).default('');
export const customerDirectorySchema=z.object({name:z.string().trim().min(1).max(300),address:text(),trn:text(100),contactPerson:text(),phone:text(100),email:text(),active:z.boolean().default(true)}).strict();
export const productDirectorySchema=z.object({description:z.string().trim().min(1).max(300),brand:text(150),size:text(150),unit:z.string().trim().min(1).max(20),rate:z.number().finite().positive().max(1e6),effectiveDate:z.iso.date(),source:text(300),active:z.boolean().default(true)}).strict();
export type CustomerDirectoryInput=z.infer<typeof customerDirectorySchema>;
export type ProductDirectoryInput=z.infer<typeof productDirectorySchema>;
export function quotationProductDescription(product:Pick<ProductDirectoryInput,'description'|'brand'|'size'>):string {
 let description=product.description.trim();
 for(const part of [product.brand,product.size])if(part.trim()&&!description.toLocaleLowerCase().includes(part.trim().toLocaleLowerCase()))description+=` | ${part.trim()}`;
 if(description.length>300)throw new Error('The saved description, brand and size exceed 300 characters. Shorten the product record before adding it.');
 return description;
}
