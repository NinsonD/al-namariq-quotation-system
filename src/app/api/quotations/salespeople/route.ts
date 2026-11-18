import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireApiUser } from '@/lib/auth/security';

export async function GET(request: NextRequest) {
  const user = await requireApiUser(request);
  if (user instanceof NextResponse) return user;
  try {
    const [register, events] = await Promise.all([
      prisma.quotationRegister.findMany({ select: { salesperson: true } }),
      prisma.quotationEvent.findMany({ select: { snapshot: true }, orderBy: { createdAt: 'desc' } }),
    ]);
    const names = new Map<string, string>();
    const add = (value: unknown) => {
      if (typeof value !== 'string') return;
      const name = value.trim();
      if (name && name.length <= 150 && !names.has(name.toLocaleLowerCase())) names.set(name.toLocaleLowerCase(), name);
    };
    register.forEach(row => add(row.salesperson));
    for (const event of events) { try { add(JSON.parse(event.snapshot).salesperson); } catch { /* Ignore malformed historical entries. */ } }
    return NextResponse.json({ names: [...names.values()].sort((a,b) => a.localeCompare(b)) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not load saved salespeople.' }, { status: 503 });
  }
}
