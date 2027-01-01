import { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '@/lib/db';
import { importExistingQuotations } from './register';

let initialization: Promise<void> | undefined;
export function ensureQuotationRegister() {
  initialization ??= importExistingQuotations().catch(error => { initialization = undefined; throw error; });
  return initialization;
}

const date = z.union([z.literal(''), z.iso.date()]).default('');
export const reportFilters = z.object({
  family: z.string().trim().max(100).default(''), search: z.string().trim().max(300).default(''), brand: z.enum(['ALL', 'KNF', 'SKY', 'GYP', 'INS']).default('ALL'),
  status: z.enum(['ALL', 'DRAFT', 'ISSUED', 'APPROVED', 'REVISED', 'CANCELLED']).default('ALL'),
  view: z.enum(['all', 'issued']).default('all'),
  from: date, to: date, salesperson: z.string().trim().max(150).default(''),
  deleted: z.enum(['yes', 'no']).default('no'), page: z.coerce.number().int().min(1).max(1000000).default(1),
}).refine(value => !value.from || !value.to || value.from <= value.to, 'The start date must be before the end date.');
export type ReportFilters = z.infer<typeof reportFilters>;
export const brandNames: Record<string, string> = { KNF: 'KNAUF', SKY: 'SKYLINE', GYP: 'GYPSEMNA', INS: 'INSULATION' };
export const money = (value: number) => value.toLocaleString('en-AE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const dubaiDate = (value: Date) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', dateStyle: 'medium' }).format(value);

export function reportWhere(filters: ReportFilters): Prisma.QuotationRegisterWhereInput {
  const start = filters.from ? new Date(`${filters.from}T00:00:00+04:00`) : undefined;
  const end = filters.to ? new Date(new Date(`${filters.to}T00:00:00+04:00`).getTime() + 86400000) : undefined;
  return {
    ...(filters.deleted === 'no' ? { deletedAt: null } : {}),
    ...(filters.family ? {AND:[{OR:[{reference:filters.family},{reference:{startsWith:`${filters.family}-R`}}]}]} : {}),
    ...(filters.brand !== 'ALL' ? { brand: filters.brand } : {}), ...(filters.view === 'issued' ? { status: 'ISSUED', deletedAt: null } : filters.status !== 'ALL' ? { status: filters.status } : {}),
    ...(start || end ? { quotedAt: { ...(start ? { gte: start } : {}), ...(end ? { lt: end } : {}) } } : {}),
    ...(filters.salesperson ? { salesperson: { contains: filters.salesperson } } : {}),
    ...(filters.search ? { OR: ['serialNumber', 'reference', 'clientName', 'projectName', 'systemCode', 'salesperson'].map(key => ({ [key]: { contains: filters.search } })) } : {}),
  };
}

/** Select the latest currently issued revision within the requested report filters. */
export function latestIssuedVersions<T extends {brand:string;reference:string;status:string;deletedAt:Date|null;quotedAt:Date}>(rows:T[]):T[] {
  const selected = new Map<string,T>();
  const revision=(reference:string)=>Number(reference.match(/-R(\d{2,4})$/)?.[1]||0);
  for(const row of rows){
    if(row.status!=='ISSUED'||row.deletedAt)continue;
    const key=`${row.brand}:${row.reference.replace(/-R\d{2,4}$/,'')}`;
    const prior=selected.get(key);
    if(!prior||revision(row.reference)>revision(prior.reference)||(revision(row.reference)===revision(prior.reference)&&row.quotedAt>prior.quotedAt))selected.set(key,row);
  }
  return [...selected.values()].sort((a,b)=>b.quotedAt.getTime()-a.quotedAt.getTime());
}

export async function quotationReport(filters: ReportFilters) {
  await ensureQuotationRegister();
  const where = reportWhere(filters);
  // One consistent snapshot supplies the table and every summary, including filtered exports.
  const found = await prisma.quotationRegister.findMany({ where, orderBy: [{ quotedAt: 'desc' }, { id: 'desc' }] });
  const records = filters.view === 'issued' ? latestIssuedVersions(found) : found;
  const active = records.filter(row => !row.deletedAt && row.status !== 'CANCELLED');
  const totalValue = active.reduce((sum, row) => sum + row.totalAed, 0);
  const approvedValue = active.filter(row => row.status === 'APPROVED').reduce((sum, row) => sum + row.totalAed, 0);
  const groups = new Map<string, { brand: string; count: number; value: number }>();
  const people = new Map<string, { name: string; count: number; value: number }>();
  const months = new Map<string, { month: string; count: number; value: number }>();
  for (const row of records) {
    const brand = groups.get(row.brand) || { brand: row.brand, count: 0, value: 0 }; brand.count++;
    if (!row.deletedAt && row.status !== 'CANCELLED') brand.value += row.totalAed;
    groups.set(row.brand, brand);
    const name = row.salesperson || 'Unassigned';
    const person = people.get(name) || { name, count: 0, value: 0 }; person.count++;
    if (!row.deletedAt && row.status !== 'CANCELLED') person.value += row.totalAed;
    people.set(name, person);
    const parts = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit' }).formatToParts(row.quotedAt);
    const month = `${parts.find(part => part.type === 'year')!.value}-${parts.find(part => part.type === 'month')!.value}`;
    const monthly = months.get(month) || { month, count: 0, value: 0 }; monthly.count++;
    if (!row.deletedAt && row.status !== 'CANCELLED') monthly.value += row.totalAed;
    months.set(month, monthly);
  }
  const statusCounts = ['DRAFT', 'ISSUED', 'APPROVED', 'REVISED', 'CANCELLED'].map(status => ({ status, count: records.filter(row => row.status === status && !row.deletedAt).length }));
  const pages = Math.max(1, Math.ceil(records.length / 25)); const page = Math.min(filters.page, pages);
  return { records, rows: records.slice((page - 1) * 25, page * 25), count: records.length, totalValue, approvedValue, deletedCount: records.filter(row => row.deletedAt).length, groups: [...groups.values()], people: [...people.values()].sort((a, b) => b.value - a.value), months: [...months.values()].sort((a, b) => a.month.localeCompare(b.month)), statusCounts, pages, page };
}

export function reportQuery(filters: ReportFilters, changes: Record<string, string> = {}) {
  return new URLSearchParams({ ...Object.fromEntries(Object.entries(filters).map(([key, value]) => [key, String(value)])), ...changes }).toString();
}

export function safeCsv(value: string | number) {
  const raw = String(value); const safe = typeof value === 'string' && /^[\s]*[=+\-@\t\r\n]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}
