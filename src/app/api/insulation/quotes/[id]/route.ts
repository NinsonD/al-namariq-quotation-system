import { recordQuotation, insulationSnapshot, quoteTransaction } from '@/lib/quotation/register';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireApiUser } from '@/lib/auth/security';
import { canEditQuoteMeta, canDeleteQuote } from '@/lib/auth/permissions';
import { prepareInsulationQuote, insulationError } from '@/lib/insulation/storage';
import { insulationSchema } from '@/lib/insulation/calculator';

type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Context) {
  const user = await requireApiUser(req); if (user instanceof NextResponse) return user;
  const quote = await prisma.insulationQuotation.findUnique({ where: { id: (await params).id } });
  return quote ? NextResponse.json({ id: quote.id, data: JSON.parse(quote.payload), updatedAt: quote.updatedAt }) : NextResponse.json({ error: 'Quotation not found.' }, { status: 404 });
}

export async function PATCH(req: NextRequest, { params }: Context) {
  const user = await requireApiUser(req); if (user instanceof NextResponse) return user;
  if (!canEditQuoteMeta(user.role)) return NextResponse.json({ error: 'Your account cannot edit quotations.' }, { status: 403 });
  try {
    const id = (await params).id;
    const previous = await prisma.insulationQuotation.findUnique({ where: { id } });
    if (!previous) return NextResponse.json({ error: 'Quotation not found.' }, { status: 404 });
    const { record } = prepareInsulationQuote({ ...await req.json(), quoteNumber: previous.quoteNumber }, user.role, insulationSchema.parse(JSON.parse(previous.payload)));
    const updated = await quoteTransaction(async tx => {
      const changed = await tx.insulationQuotation.updateMany({ where: { id, updatedAt: previous.updatedAt }, data: record });
      if (!changed.count) return false;
      const saved = await tx.insulationQuotation.findUniqueOrThrow({ where: { id } });
      await recordQuotation(tx, insulationSnapshot(saved), user, saved.status !== previous.status ? 'STATUS_CHANGED' : 'UPDATED');
      return true;
    });
    if (!updated) return NextResponse.json({ error: 'This quotation changed while you were editing. Reload before saving.' }, { status: 409 });
    return NextResponse.json({ id });
  } catch (error) { return insulationError(error); }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const user = await requireApiUser(req); if (user instanceof NextResponse) return user;
  if (!canDeleteQuote(user.role)) return NextResponse.json({ error: 'Only administrators can delete quotations.' }, { status: 403 });
  await quoteTransaction(async tx => {
    const id = (await params).id;
    const quote = await tx.insulationQuotation.findUnique({ where: { id } });
    if (quote) { await recordQuotation(tx, insulationSnapshot(quote), user, 'DELETED'); await tx.insulationQuotation.delete({ where: { id } }); }
  });
  return new NextResponse(null, { status: 204 });
}
