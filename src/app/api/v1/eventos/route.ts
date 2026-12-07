// Flujo de eventos del sistema por SSE, solo para sesiones del equipo.
// La orbe y Visión de Control se sincronizan con esto: lo que llega aquí ha pasado.
// En Vercel la función vive un máximo de 60 s; EventSource reconecta solo y
// retoma desde Last-Event-ID, así que no se pierde ningún evento.
import { esEquipo, sesion } from '@/lib/auth';
import { q, uno } from '@/lib/db';
import { json } from '@/lib/guardias';
import { manifiesto } from '@/lib/orb-events';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: Request) {
  if (!esEquipo(await sesion())) return json({ error: 'Sin sesión de equipo.' }, 401);
  const pedido = req.headers.get('last-event-id') ?? new URL(req.url).searchParams.get('desde');
  let cursor = pedido !== null && /^\d+$/.test(pedido) ? Number(pedido) : (await uno<{ n: number }>('SELECT coalesce(max(id), 0)::int AS n FROM event_log'))!.n;
  const cod = new TextEncoder();
  let vivo = true;
  req.signal.addEventListener('abort', () => { vivo = false; });

  const flujo = new ReadableStream<Uint8Array>({
    async start(c) {
      const manda = (t: string) => { try { c.enqueue(cod.encode(t)); } catch { vivo = false; } };
      manda('retry: 2000\n: conectado\n\n');
      const fin = Date.now() + 50_000;
      while (vivo && Date.now() < fin) {
        const filas = await q('SELECT id, event_id, event_type, schema_version, correlation_id, source, ts, authorized_scope, payload, processing_status FROM event_log WHERE id > $1 ORDER BY id LIMIT 50', [cursor]);
        for (const f of filas) {
          cursor = f.id;
          manda(`id: ${f.id}\nevent: manifest\ndata: ${JSON.stringify({
            event_id: f.event_id, event_type: f.event_type, schema_version: f.schema_version, correlation_id: f.correlation_id, source: f.source,
            timestamp: new Date(f.ts).toISOString(), authorized_scope: f.authorized_scope, payload: f.payload, processing_status: f.processing_status,
            orb: manifiesto(f.event_type, f.payload),
          })}\n\n`);
        }
        if (!filas.length) manda(': latido\n\n');
        await new Promise((r) => setTimeout(r, 1500));
      }
      try { c.close(); } catch { /* ya cerrado */ }
    },
    cancel() { vivo = false; },
  });
  return new Response(flujo, { headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache, no-transform', 'x-accel-buffering': 'no' } });
}
