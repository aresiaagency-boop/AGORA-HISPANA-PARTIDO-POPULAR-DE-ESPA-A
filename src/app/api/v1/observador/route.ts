// Lanza una pasada del Observador (AG-02). La llama el cron de Vercel una vez al día y el panel
// cuando alguien del equipo lo mira. Solo lee la lista cerrada de observador.ts, así que no acepta parámetros.
import { esEquipo, sesion } from '@/lib/auth';
import { json } from '@/lib/guardias';
import { observar } from '@/lib/observador';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: Request) {
  const s = await sesion();
  const secreto = process.env.CRON_SECRET;
  const esCron = !!secreto && req.headers.get('authorization') === `Bearer ${secreto}`;
  // Sin sesión ni secreto se atiende igual, pero respetando el intervalo mínimo entre lecturas.
  const r = await observar(esEquipo(s) ? s.email : 'cron', false);
  return json(esEquipo(s) || esCron ? r : { omitida: r.omitida, lecturas: r.lecturas.length });
}
