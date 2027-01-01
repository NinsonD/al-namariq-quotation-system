import { z } from 'zod';
import templates from '@/data/skyline-ceilings.json';

export const quantityKinds = ['area', 'main', 'furring', 'suspension', 'perimeter', 'hangers', 'hammer', 'manual'] as const;
const nonnegative = z.number().finite().min(0).max(1e9);
const positive = z.number().finite().positive().max(1e6);
export const skylineItemSchema = z.object({
  id: z.string().min(1).max(100), productName: z.string().trim().min(1).max(300),
  remarks: z.string().trim().max(300), quantityKind: z.enum(quantityKinds),
  factor: nonnegative, dim1: positive, dim2: positive,
  calculationUnit: z.string().trim().min(1).max(20), unit: z.string().trim().min(1).max(30),
  sellingPrice: nonnegative.nullable().optional(), cost: nonnegative, markupPercent: z.number().finite().min(0).max(1000), manualQuantity: nonnegative, quantityOverride: nonnegative.optional(),
});
export const skylineInputSchema = z.object({
  systemCode: z.enum(['SKY-RGLW-045', 'SKY-MRH2-045', 'SKY-TILE-PRODUCT']),
  area: positive, width: positive, drop: nonnegative,
  hangerCentres: positive, mainCentres: positive, furringCentres: positive, screwCentres: positive,
  items: z.array(skylineItemSchema).min(1).max(100).refine(items => new Set(items.map(i => i.id)).size === items.length, 'Material IDs must be unique.'),
});
export const skylineTermFields = [{key:'pricesTerms',label:'Prices'},{key:'delivery',label:'Delivery'},{key:'validityTerms',label:'Validity'},{key:'paymentTerms',label:'Payment'},{key:'stockNote',label:'Stock availability note'},{key:'packagingTerms',label:'Packaging and sizing'}] as const;
const skylineTermTitles = z.object({pricesTerms:z.string().trim().max(300).default('Prices'),delivery:z.string().trim().max(300).default('Delivery'),validityTerms:z.string().trim().max(300).default('Validity'),paymentTerms:z.string().trim().max(300).default('Payment'),stockNote:z.string().trim().max(300).default('Stock availability note'),packagingTerms:z.string().trim().max(300).default('Packaging and sizing')});
export const skylineQuoteSchema = skylineInputSchema.extend({
  pricesTerms:z.string().trim().max(300).default(''),termTitles:skylineTermTitles.default(()=>skylineTermTitles.parse({})),
  showSystemOnQuote: z.boolean().optional(), authorizedBy: z.string().trim().max(150).default(''),
  customerAddress: z.string().trim().max(300).default(''), customerTrn: z.string().trim().max(300).default(''), companyName: z.string().trim().max(300).default(''), contactPerson: z.string().trim().max(300).default(''), contactPhone: z.string().trim().max(300).default(''), contactEmail: z.string().trim().max(300).default(''), introduction: z.string().trim().max(300).default(''), delivery: z.string().trim().max(300).default(''), validityTerms: z.string().trim().max(300).default(''), stockNote: z.string().trim().max(300).default(''), packagingTerms: z.string().trim().max(300).default(''), roundTotal: z.boolean().default(false),
  vatPercent: z.number().finite().min(0).max(100).default(0),
  quoteNumber: z.string().trim().min(1).max(100), projectName: z.string().trim().max(300),
  clientName: z.string().trim().max(300), projectCode: z.string().trim().max(100),
  revision: z.string().trim().max(30), supplier: z.string().trim().max(150), brandName: z.string().trim().max(150).default(''),
  date: z.iso.date(), validityDays: z.number().int().min(0).max(365),
  salesman: z.string().trim().max(150), paymentTerms: z.string().trim().max(2000),
  acousticRating: z.string().trim().max(100), fireRating: z.string().trim().max(100),
  status: z.enum(['DRAFT', 'ISSUED', 'APPROVED', 'REVISED', 'CANCELLED']),
});
export type SkylineItem = z.infer<typeof skylineItemSchema>;
export type SkylineInput = z.infer<typeof skylineInputSchema>;
export type SkylineQuote = z.infer<typeof skylineQuoteSchema>;
export const SKYLINE_TEMPLATES = templates;
export const SKYLINE_NOTE = 'Material breakdown quantities are indicative only. True quantities must be determined by the customer. ';

export function defaultSkylineQuote(code: SkylineQuote['systemCode'] = 'SKY-RGLW-045'): SkylineQuote {
  const template = templates.find(t => t.code === code)!;
  return {
    pricesTerms:'',termTitles:skylineTermTitles.parse({}),systemCode: code, area: template.defaultArea, width: 5, drop: 0.6,
    hangerCentres: 0.9, mainCentres: 0.9, furringCentres: 0.6, screwCentres: 0.6,
    items: template.items.map(item => ({ ...item, quantityKind: item.quantityKind as SkylineItem['quantityKind'] })),
    showSystemOnQuote: code !== 'SKY-TILE-PRODUCT', authorizedBy:'', customerAddress:'', customerTrn:'', companyName:'', contactPerson:'', contactPhone:'', contactEmail:'', introduction:'', delivery:'', validityTerms:'', stockNote:'', packagingTerms:'', roundTotal:false, vatPercent: 5, quoteNumber: '', projectName: '', clientName: '', projectCode: '', revision: '0',
    supplier: '', brandName: '', date: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()),
    validityDays: 15, salesman: '', paymentTerms: '', acousticRating: 'NR', fireRating: 'NR', status: 'DRAFT',
  };
}

export function calculateSkyline(input: SkylineInput) {
  const data = skylineInputSchema.parse(input);
  const length = data.area / data.width;
  const hangerCount = (length / data.mainCentres) * (data.width / data.hangerCentres);
  // The source uses adjusted wall-angle quantity (J21), not raw perimeter, for hammer screws.
  const wall = data.items.find(item => item.id === 'row-21');
  const wallRaw = wall ? (data.width + length) * 2 * wall.factor : 0;
  const wallAdjusted = wall ? wallRaw / (wall.dim1 * wall.dim2) : 0;
  const items = data.items.map(item => {
    let rawQuantity: number;
    switch (item.quantityKind) {
      case 'main': rawQuantity = (length / data.mainCentres) * data.width * item.factor; break;
      case 'furring': rawQuantity = (data.width / data.furringCentres) * length * item.factor; break;
      case 'suspension': rawQuantity = hangerCount * data.drop * item.factor; break;
      case 'perimeter': rawQuantity = (data.width + length) * 2 * item.factor; break;
      case 'hangers': rawQuantity = hangerCount * item.factor; break;
      case 'hammer':
        if (!wall) throw new Error('The wall-angle row is required to calculate hammer screws.');
        rawQuantity = (wallAdjusted * wall.dim2) / data.screwCentres * item.factor; break;
      case 'manual': rawQuantity = item.manualQuantity; break;
      default: rawQuantity = data.area * item.factor;
    }
    const quantity = item.quantityOverride ?? rawQuantity / (item.dim1 * item.dim2);
    const unitPrice = item.sellingPrice === null ? 0 : (item.sellingPrice ?? item.cost * (1 + item.markupPercent / 100));
    const total = quantity * unitPrice;
    if (![rawQuantity, quantity, unitPrice, total].every(Number.isFinite) || total > 1e12) throw new Error('Material quantities or prices are too large.');
    return { ...item, rawQuantity, quantity, unitPrice, total, totalCost: quantity * item.cost };
  });
  const total = items.reduce((sum, item) => sum + item.total, 0);
  if (!Number.isFinite(total) || total > 1e12) throw new Error('Quotation total is too large.');
  return { length, items, total, rate: total / data.area, totalCost: items.reduce((sum, item) => sum + item.totalCost, 0) };
}

export function validUntil(data: Pick<SkylineQuote, 'date' | 'validityDays'>) {
  const date = new Date(`${data.date}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + data.validityDays);
  return date.toISOString().slice(0, 10);
}

export function validateSkylineQuote(value: unknown) {
  const data = skylineQuoteSchema.parse(value);
  const calculation = calculateSkyline(data);
  if (['ISSUED', 'APPROVED'].includes(data.status) && (data.items.some(item => item.sellingPrice === null) || calculation.items.some(item => item.quantity > 0 && item.unitPrice <= 0))) throw new Error('Enter a selling price for every material before issuing or approving.');
  return { data, calculation };
}

export function skylineTerms(q:SkylineQuote){return skylineTermFields.flatMap(({key})=>{const value=q[key].trim();const title=q.termTitles[key].trim();return value?[title?`${title}: ${value}`:value]:[];});}
