import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';

function enabled(request: NextRequest) {
  return process.env.NODE_ENV === 'development' && process.env.LOCAL_AUTOFILL_ENABLED === '1' && !process.env.VERCEL && Boolean(process.env.DATABASE_URL?.startsWith('file:')) && ['localhost', '127.0.0.1', '[::1]'].includes(request.nextUrl.hostname);
}
export async function GET(request: NextRequest) {
  return new NextResponse(null, { status: enabled(request) ? 204 : 404, headers: { 'Cache-Control': 'no-store' } });
}
// The shortcut is available only for a local development server and local SQLite database.
export async function POST(request: NextRequest) {
  const allowed = new Set(['localhost', '127.0.0.1', '[::1]']);
  let origin: URL;
  try { origin = new URL(request.headers.get('origin') || ''); } catch { return new NextResponse(null, { status: 404 }); }
  if (!enabled(request) || !allowed.has(origin.hostname) || origin.protocol !== 'http:' || origin.host !== request.headers.get('host') || !request.headers.get('content-type')?.includes('application/json')) return new NextResponse(null, { status: 404 });
  try {
    const contents = await readFile(path.join(process.cwd(), 'work', 'LOCAL-LOGIN.txt'), 'utf8');
    const email = contents.match(/^Email:\s*(.+)$/mi)?.[1]?.trim();
    const password = contents.match(/^Password:\s*(.+)$/mi)?.[1]?.trim();
    if (!email || !password) throw new Error('Local account not configured');
    return NextResponse.json({ email, password }, { headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch { return NextResponse.json({ error: 'Local sign-in details are unavailable.' }, { status: 404, headers: { 'Cache-Control': 'no-store' } }); }
}
