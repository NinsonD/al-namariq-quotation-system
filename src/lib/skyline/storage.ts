import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { NextResponse } from 'next/server';
import { SkylineQuote, defaultSkylineQuote, validateSkylineQuote } from './calculator';
import { canEditQuoteItems, UserRole } from '@/lib/auth/permissions';

export function prepareSkylineQuote(value: unknown, role: UserRole, previous?: SkylineQuote) {
  const { data, calculation } = validateSkylineQuote(value);
  if (!canEditQuoteItems(role)) {
    const allowed = previous?.systemCode === data.systemCode ? previous.items : defaultSkylineQuote(data.systemCode).items;
    if (JSON.stringify(data.items) !== JSON.stringify(allowed)) throw new Error('Only administrators and estimators can change materials or pricing.');
  }
  return { data, record: { quoteNumber: data.quoteNumber, projectName: data.projectName, clientName: data.clientName, systemCode: data.systemCode, status: data.status, payload: JSON.stringify(data), totalAed: calculation.total, ratePerM2: calculation.rate } };
}

export function skylineError(error: unknown) {
  if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || 'Check quotation inputs.' }, { status: 400 });
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') return NextResponse.json({ error: 'This quotation reference already exists.' }, { status: 409 });
    return NextResponse.json({ error: 'The quotation could not be saved. Try again.' }, { status: 503 });
  }
  const inputErrors = [
    'Only administrators and estimators can change materials or pricing.',
    'The wall-angle row is required to calculate hammer screws.',
    'Material quantities or prices are too large.',
    'Quotation total is too large.',
    'Enter a selling price for every material before issuing or approving.',
  ];
  if (error instanceof Error && inputErrors.includes(error.message)) return NextResponse.json({ error: error.message }, { status: 400 });
  if (error instanceof SyntaxError) return NextResponse.json({ error: 'Check quotation inputs.' }, { status: 400 });
  return NextResponse.json({ error: 'The quotation could not be saved. Try again.' }, { status: 503 });
}
