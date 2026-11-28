import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireApiUser } from '@/lib/auth/security';

export async function GET() {
  const user = await requireApiUser();
  if (user instanceof NextResponse) return user;
  try {
    const products = await prisma.masterProductPrice.findMany({ where: { productName: { startsWith: 'GI ' } }, select: { productName: true, unit: true, defaultPriceAed: true }, orderBy: { productName: 'asc' } });
    return NextResponse.json({ products }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not load saved material prices.' }, { status: 503 });
  }
}
