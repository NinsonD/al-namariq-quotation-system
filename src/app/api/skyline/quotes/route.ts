import { allocateSerial, recordQuotation, skylineSnapshot, quoteTransaction } from '@/lib/quotation/register';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireApiUser } from '@/lib/auth/security';
import { canCreateQuote } from '@/lib/auth/permissions';
import { prepareSkylineQuote, skylineError } from '@/lib/skyline/storage';

export async function GET(req: NextRequest) {
  const user = await requireApiUser(req); if (user instanceof NextResponse) return user;
  const quotes = await prisma.skylineQuotation.findMany({ orderBy: { updatedAt: 'desc' }, select: { id: true, quoteNumber: true, projectName: true, clientName: true, systemCode: true, status: true, totalAed: true, updatedAt: true } });
  return NextResponse.json(quotes);
}

export async function POST(req: NextRequest) {
  const user = await requireApiUser(req); if (user instanceof NextResponse) return user;
  if (!canCreateQuote(user.role)) return NextResponse.json({ error: 'Your account cannot create quotations.' }, { status: 403 });
  try {
    const { record } = prepareSkylineQuote({ ...await req.json(), quoteNumber: 'Assigned on save' }, user.role);
    const quote = await quoteTransaction(async tx => {
      const serialNumber = await allocateSerial(tx, 'SKY');
      const payload = { ...JSON.parse(record.payload), quoteNumber: serialNumber };
      const created = await tx.skylineQuotation.create({ data: { ...record, quoteNumber: serialNumber, payload: JSON.stringify(payload), userId: user.id } });
      await recordQuotation(tx, skylineSnapshot(created), user, 'CREATED', serialNumber);
      return created;
    });
    return NextResponse.json({ id: quote.id, quoteNumber: quote.quoteNumber, updatedAt: quote.updatedAt }, { status: 201 });
  } catch (error) { return skylineError(error); }
}
