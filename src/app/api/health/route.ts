import { motor } from '@/lib/db';
import { json } from '@/lib/guardias';
import { MODO } from '@/lib/modo';
import { VERSION } from '@/lib/version';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const m = await motor();
    await m.query('SELECT 1');
    return json({ ok: true, modo: MODO, base: m.tipo, version: VERSION });
  } catch {
    return json({ ok: false, modo: MODO, version: VERSION }, 503);
  }
}
