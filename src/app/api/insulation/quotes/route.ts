import { allocateSerial, recordQuotation, insulationSnapshot, quoteTransaction } from '@/lib/quotation/register';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireApiUser } from '@/lib/auth/security';
import { canCreateQuote } from '@/lib/auth/permissions';
import { prepareInsulationQuote, insulationError } from '@/lib/insulation/storage';

export async function GET(req: NextRequest) {
  const user = await requireApiUser(req); if (user instanceof NextResponse) return user;
  const quotes = await prisma.insulationQuotation.findMany({ orderBy: { updatedAt: 'desc' }, select: { id: true, quoteNumber: true, projectName: true, clientName: true, systemCode: true, status: true, totalAed: true, updatedAt: true } });
  return NextResponse.json(quotes);
}

export async function POST(req: NextRequest) {
  const user = await requireApiUser(req); if (user instanceof NextResponse) return user;
  if (!canCreateQuote(user.role)) return NextResponse.json({ error: 'Your account cannot create quotations.' }, { status: 403 });
  try {
    const body=await req.json();
    if(!['DRAFT','ISSUED'].includes(body.status))return NextResponse.json({error:'Save as Draft or issue this version.'},{status:400});
    const { record } = prepareInsulationQuote({ ...body, roundTotal:false, quoteNumber: 'Assigned on save',revisionNumber:0,revisionOf:'' }, user.role);
    const quote = await quoteTransaction(async tx => {
      const serialNumber = await allocateSerial(tx, 'INS');
      const payload = { ...JSON.parse(record.payload), quoteNumber: serialNumber };
      const created = await tx.insulationQuotation.create({ data: { ...record, quoteNumber: serialNumber, payload: JSON.stringify(payload), userId: user.id } });
      await recordQuotation(tx, insulationSnapshot(created), user, 'CREATED', serialNumber);
      return created;
    });
    return NextResponse.json({ id: quote.id, quoteNumber: quote.quoteNumber, updatedAt: quote.updatedAt }, { status: 201 });
  } catch (error) { return insulationError(error); }
}
