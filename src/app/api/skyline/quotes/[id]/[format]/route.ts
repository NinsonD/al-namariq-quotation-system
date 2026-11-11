import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireApiUser } from '@/lib/auth/security';
import { skylineQuoteSchema } from '@/lib/skyline/calculator';
import { skylineCostingExcel } from '@/lib/skyline/exporters';
import { skylineFormattedExcel, skylineFormattedPdf } from '@/lib/skyline/formatted-exporters';

export const runtime = 'nodejs';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string; format: string }> }) {
  const user = await requireApiUser(req); if (user instanceof NextResponse) return user;
  const { id, format } = await params;
  if (format !== 'export' && format !== 'pdf' && format !== 'costing') return NextResponse.json({ error: 'Download not found.' }, { status: 404 });
  const quote = await prisma.skylineQuotation.findUnique({ where: { id } });
  if (!quote) return NextResponse.json({ error: 'Quotation not found.' }, { status: 404 });
  const data = skylineQuoteSchema.parse(JSON.parse(quote.payload));
  if (data.items.some(item => item.sellingPrice === null)) return NextResponse.json({ error: 'Enter all prices before exporting this quotation.' }, { status: 409 });
  if (format === 'costing' && data.systemCode === 'SKY-TILE-PRODUCT') return NextResponse.json({ error: 'Costing is not available for rate-only quotations.' }, { status: 404 });
  const filename = data.quoteNumber.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 100);
  const bytes = format === 'pdf' ? await skylineFormattedPdf(data) : format === 'costing' ? await skylineCostingExcel(data) : await skylineFormattedExcel(data);
  return new NextResponse(new Uint8Array(bytes), { headers: { 'Content-Type': format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="${filename}${format === 'costing' ? '-INTERNAL-COSTING' : ''}.${format === 'pdf' ? 'pdf' : 'xlsx'}"`, 'Cache-Control': 'no-store' } });
}
