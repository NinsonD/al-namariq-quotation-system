import { Prisma } from '@prisma/client';
import prisma from '@/lib/db';

export type QuoteBrand = 'KNF' | 'SKY' | 'GYP' | 'INS';
type Tx = Prisma.TransactionClient;
type Actor = { id?: string; name: string };
export type RegisterSnapshot = {
  brand: QuoteBrand; sourceId: string; reference: string; projectName: string; clientName: string;
  salesperson: string; systemCode: string; status: string; area: number; totalAed: number; quotedAt: Date;
};

export function serialYear(date = new Date()) {
  return Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Dubai', year: 'numeric' }).format(date));
}

export async function quoteTransaction<T>(operation: (tx: Tx) => Promise<T>) {
  for (let attempt = 0; ; attempt++) {
    try { return await prisma.$transaction(operation, { maxWait: 10000, timeout: 20000 }); }
    catch (error) {
      const retry = error instanceof Prisma.PrismaClientKnownRequestError && ['P2034', 'P1008', 'P2028', 'P2002'].includes(error.code);
      if (!retry || attempt >= 4) throw error;
      await new Promise(resolve => setTimeout(resolve, 40 * (attempt + 1)));
    }
  }
}

async function allocateLegacySerial(tx: Tx, brand: QuoteBrand, date: Date) {
  const year = serialYear(date);
  const scope = `${brand}-${year}`;
  const prefix = `ANM-${brand}-${year}-`;
  // Reserve pre-existing canonical references before advancing the durable counter.
  const references = brand === 'KNF'
    ? await tx.quotation.findMany({ where: { quoteNumber: { startsWith: prefix } }, select: { quoteNumber: true } })
    : brand === 'SKY' ? await tx.skylineQuotation.findMany({ where: { quoteNumber: { startsWith: prefix } }, select: { quoteNumber: true } }) : brand === 'INS' ? await tx.insulationQuotation.findMany({ where: { quoteNumber: { startsWith: prefix } }, select: { quoteNumber: true } }) : [];
  const highWater = references.reduce((max, row) => {
    const suffix = row.quoteNumber.slice(prefix.length);
    return /^\d+$/.test(suffix) ? Math.max(max, Number(suffix)) : max;
  }, 0);
  await tx.quotationSequence.upsert({ where: { scope }, create: { scope, lastNumber: highWater }, update: {} });
  await tx.quotationSequence.updateMany({ where: { scope, lastNumber: { lt: highWater } }, data: { lastNumber: highWater } });
  const counter = await tx.quotationSequence.update({ where: { scope }, data: { lastNumber: { increment: 1 } } });
  return `${prefix}${String(counter.lastNumber).padStart(6, '0')}`;
}

export async function allocateSerial(tx: Tx, brand: QuoteBrand, date = new Date()) {
  const year = serialYear(date);
  // References allocated before the 2027 transition retain the original scheme.
  if (year < 2027) return allocateLegacySerial(tx, brand, date);
  const scope = `QTN-${year}`;
  const prefix = `NBM-${year}-`;
  const transitionalPrefix = `ANM-QTN-${year}-`;
  // Include all divisions and the register, including deleted rows and revisions,
  // so an already-used root cannot be reissued if a counter is restored.
  const [knauf, skyline, insulation, register] = await Promise.all([
    tx.quotation.findMany({ where: { OR: [{quoteNumber:{startsWith:prefix}},{quoteNumber:{startsWith:transitionalPrefix}}] }, select: { quoteNumber: true } }),
    tx.skylineQuotation.findMany({ where: { OR: [{quoteNumber:{startsWith:prefix}},{quoteNumber:{startsWith:transitionalPrefix}}] }, select: { quoteNumber: true } }),
    tx.insulationQuotation.findMany({ where: { OR: [{quoteNumber:{startsWith:prefix}},{quoteNumber:{startsWith:transitionalPrefix}}] }, select: { quoteNumber: true } }),
    tx.quotationRegister.findMany({ where: { OR: [prefix,transitionalPrefix].flatMap(value=>[{ serialNumber: { startsWith: value } }, { reference: { startsWith: value } }]) }, select: { serialNumber: true, reference: true } }),
  ]);
  const references = [...knauf.map(row => row.quoteNumber), ...skyline.map(row => row.quoteNumber), ...insulation.map(row => row.quoteNumber), ...register.flatMap(row => [row.serialNumber, row.reference])];
  const highWater = references.reduce((max, reference) => {
    const matchedPrefix=[prefix,transitionalPrefix].find(value=>reference.startsWith(value));
    if (!matchedPrefix) return max;
    const match = reference.slice(matchedPrefix.length).match(/^(\d+)(?:-R\d{2,4})?$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  await tx.quotationSequence.upsert({ where: { scope }, create: { scope, lastNumber: highWater }, update: {} });
  await tx.quotationSequence.updateMany({ where: { scope, lastNumber: { lt: highWater } }, data: { lastNumber: highWater } });
  const counter = await tx.quotationSequence.update({ where: { scope }, data: { lastNumber: { increment: 1 } } });
  return `${prefix}${String(counter.lastNumber).padStart(7, '0')}`;
}

export async function recordQuotation(tx: Tx, snapshot: RegisterSnapshot, actor: Actor, action: string, assignedSerial?: string) {
  let entry = await tx.quotationRegister.findUnique({ where: { brand_sourceId: { brand: snapshot.brand, sourceId: snapshot.sourceId } } });
  if (!entry) {
    const canonical = new RegExp(`^(?:ANM-(?:${snapshot.brand}|QTN)-\\d{4}-\\d{6,}|NBM-\\d{4}-\\d{7,})(?:-R\\d{2,4})?$`).test(snapshot.reference);
    // Importing older irregular references must not consume new quotation numbers.
    const serialNumber = assignedSerial || (canonical ? snapshot.reference : action === 'IMPORTED' ? await allocateLegacySerial(tx, snapshot.brand, snapshot.quotedAt) : await allocateSerial(tx, snapshot.brand, snapshot.quotedAt));
    entry = await tx.quotationRegister.create({ data: { ...snapshot, serialNumber } });
  } else {
    entry = await tx.quotationRegister.update({ where: { id: entry.id }, data: { ...snapshot, ...(action === 'DELETED' ? { deletedAt: new Date() } : {}) } });
  }
  if (action === 'DELETED' && !entry.deletedAt) entry = await tx.quotationRegister.update({ where: { id: entry.id }, data: { deletedAt: new Date() } });
  await tx.quotationEvent.create({ data: { registerId: entry.id, action, actorId: actor.id, actorName: actor.name, snapshot: JSON.stringify(snapshot) } });
  return entry;
}

export function knaufSnapshot(quote: { id: string; quoteNumber: string; projectName: string; clientName: string; salesman: string; status: string; scaleM2: number; grandTotalAed: number; createdAt: Date; system: { code: string } }): RegisterSnapshot {
  return { brand: 'KNF', sourceId: quote.id, reference: quote.quoteNumber, projectName: quote.projectName, clientName: quote.clientName, salesperson: quote.salesman, systemCode: quote.system.code, status: quote.status, area: quote.scaleM2, totalAed: quote.grandTotalAed, quotedAt: quote.createdAt };
}

export function skylineSnapshot(quote: { id: string; quoteNumber: string; projectName: string; clientName: string; systemCode: string; status: string; totalAed: number; createdAt: Date; payload: string }): RegisterSnapshot {
  const data = JSON.parse(quote.payload);
  return { brand: 'SKY', sourceId: quote.id, reference: quote.quoteNumber, projectName: quote.projectName, clientName: quote.clientName, salesperson: typeof data.salesman === 'string' ? data.salesman : '', systemCode: quote.systemCode, status: quote.status, area: Number(data.area) || 0, totalAed: quote.totalAed, quotedAt: quote.createdAt };
}

export function insulationSnapshot(quote: { id: string; quoteNumber: string; projectName: string; clientName: string; systemCode: string; status: string; totalAed: number; createdAt: Date; payload: string }): RegisterSnapshot {
  const data = JSON.parse(quote.payload);
  return { brand: 'INS', sourceId: quote.id, reference: quote.quoteNumber, projectName: quote.projectName, clientName: quote.clientName, salesperson: typeof data.salesman === 'string' ? data.salesman : '', systemCode: quote.systemCode, status: quote.status, area: Number(data.area) || 0, totalAed: quote.totalAed, quotedAt: quote.createdAt };
}

export async function importExistingQuotations() {
  const [knauf, skyline, insulation, registered] = await Promise.all([
    prisma.quotation.findMany({ include: { system: { select: { code: true } } }, orderBy: { createdAt: 'asc' } }),
    prisma.skylineQuotation.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.insulationQuotation.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.quotationRegister.findMany({ select: { brand: true, sourceId: true } }),
  ]);
  const known = new Set(registered.map(row => `${row.brand}:${row.sourceId}`));
  for (const snapshot of [...knauf.map(knaufSnapshot), ...skyline.map(skylineSnapshot), ...insulation.map(insulationSnapshot)]) {
    if (known.has(`${snapshot.brand}:${snapshot.sourceId}`)) continue;
    await quoteTransaction(async tx => {
      if (await tx.quotationRegister.findUnique({ where: { brand_sourceId: { brand: snapshot.brand, sourceId: snapshot.sourceId } } })) return;
      await recordQuotation(tx, snapshot, { name: 'Existing quotation import' }, 'IMPORTED');
    });
  }
}
