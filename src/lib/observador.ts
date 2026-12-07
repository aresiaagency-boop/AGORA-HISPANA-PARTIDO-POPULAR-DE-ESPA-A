// AG-02 · Observador. Lee una lista cerrada de fuentes y registra lo nuevo para Visión de Control.
// No sigue enlaces ni acepta direcciones de fuera de la lista. Lo leído es dato, nunca instrucción.
// Sin modelo: extracción determinista. Los titulares de medios son señal para el equipo, no un hecho verificado.
import { auditar, emitir, nuevaCorrelacion, q, uno } from './db';

export interface Hallazgo { titulo: string; url: string; publicado: string | null }
interface Fuente { id: string; nombre: string; tipo: 'oficial' | 'medios'; url: string; dominios: string[]; leer: (cuerpo: string) => Hallazgo[] }

const limpiar = (s: string) =>
  s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '‹').replace(/&gt;/g, '›').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();

export function leerActualidadPP(html: string): Hallazgo[] {
  const vistos = new Set<string>();
  const salida: Hallazgo[] = [];
  for (const m of html.matchAll(/<a\s[^>]*href="(https:\/\/www\.pp\.es\/actualidad\/articulos\/[a-z0-9-]+\/?)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const titulo = limpiar(m[2]);
    if (titulo.length < 25 || vistos.has(m[1])) continue;
    vistos.add(m[1]);
    salida.push({ titulo: titulo.slice(0, 300), url: m[1], publicado: null });
  }
  return salida;
}

export function leerRss(xml: string): Hallazgo[] {
  const salida: Hallazgo[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const campo = (n: string) => limpiar(m[1].match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`))?.[1] ?? '');
    const url = campo('link');
    const titulo = campo('title');
    const fecha = Date.parse(campo('pubDate'));
    if (!/^https:\/\//.test(url) || titulo.length < 15) continue;
    salida.push({ titulo: titulo.slice(0, 300), url: url.slice(0, 1000), publicado: Number.isNaN(fecha) ? null : new Date(fecha).toISOString() });
  }
  return salida;
}

export const FUENTES: Fuente[] = [
  { id: 'pp', nombre: 'pp.es · Actualidad', tipo: 'oficial', url: 'https://www.pp.es/actualidad/', dominios: ['www.pp.es'], leer: leerActualidadPP },
  {
    id: 'medios', nombre: 'Medios · titulares', tipo: 'medios', dominios: ['news.google.com'],
    url: 'https://news.google.com/rss/search?q=%22Partido%20Popular%22%20Espa%C3%B1a&hl=es&gl=ES&ceid=ES:es', leer: leerRss,
  },
];

const TEMAS: [string, RegExp][] = [
  ['Vivienda', /viviend|alquiler|okupa|hipotec|suelo/i],
  ['Impuestos', /impuest|irpf|\biva\b|fiscal/i],
  ['Inmigración', /inmigra|migrator|extranjer|arraigo|nacionalidad|regulariza/i],
  ['Empleo', /emple|paro\b|autónom|salari|pymes?/i],
  ['Sanidad', /sanidad|sanitari|médic|hospital|salud/i],
  ['Educación', /educa|universi|\bfp\b|escuel|becas?/i],
  ['Seguridad', /segurid|policí|guardia civil|delincuen/i],
  ['Iberoamérica', /iberoam|hispan|venezuel|cuba\b|nicaragua|colombia|argentin/i],
  ['Instituciones', /congreso|senado|investidura|gobierno|elecci|constituci|parlament/i],
];
export const temaDe = (titulo: string): string | null => TEMAS.find(([, re]) => re.test(titulo))?.[0] ?? null;

const ENTRE_LECTURAS_MS = 20 * 60_000;

export interface Lectura { fuente: string; ok: boolean; detalle: string; nuevas: number }

export async function observar(actor: string, forzar = false): Promise<{ omitida: boolean; lecturas: Lectura[] }> {
  const ultima = await uno<{ creada: string }>('SELECT creada FROM lecturas_fuente ORDER BY id DESC LIMIT 1');
  if (!forzar && ultima && Date.now() - new Date(ultima.creada).getTime() < ENTRE_LECTURAS_MS) return { omitida: true, lecturas: [] };

  const correlacion = nuevaCorrelacion();
  const lecturas: Lectura[] = [];
  for (const f of FUENTES) {
    const t0 = Date.now();
    let ok = false;
    let detalle = 'No se pudo leer la fuente.';
    let nuevas = 0;
    try {
      const r = await fetch(f.url, {
        headers: { 'user-agent': 'AgoraHispana-Observador/1.0', accept: 'text/html,application/rss+xml,application/xml' },
        signal: AbortSignal.timeout(12_000), cache: 'no-store',
      });
      if (!f.dominios.includes(new URL(r.url).hostname)) detalle = 'La fuente redirigió fuera de la lista de dominios.';
      else if (!r.ok) detalle = `La fuente respondió ${r.status}.`;
      else {
        const hallazgos = f.leer((await r.text()).slice(0, 2_000_000)).slice(0, 40);
        for (const h of hallazgos) {
          const fila = await uno(
            'INSERT INTO novedades (fuente, tipo, titulo, url, tema, publicado) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (url) DO NOTHING RETURNING id',
            [f.id, f.tipo, h.titulo, h.url, temaDe(h.titulo), h.publicado],
          );
          if (fila) nuevas++;
        }
        ok = hallazgos.length > 0;
        detalle = ok ? `${hallazgos.length} leídas · ${nuevas} nuevas` : 'La página no tenía el formato esperado.';
      }
    } catch { /* el detalle por defecto ya lo dice */ }
    const ms = Date.now() - t0;
    await q('INSERT INTO lecturas_fuente (fuente, ok, detalle, nuevas, ms) VALUES ($1,$2,$3,$4,$5)', [f.id, ok, detalle, nuevas, ms]);
    await q(`INSERT INTO agent_executions (agent_id, correlation_id, canal, modo, estado, ms) VALUES ('AG-02',$1,'fuentes','sin modelo',$2,$3)`, [correlacion, ok ? 'completado' : 'error', ms]);
    if (ok && f.tipo === 'oficial') {
      await q(`UPDATE public_sources SET ultima_verificacion = now(), estado = 'verificada', documentos = (SELECT count(*)::int FROM novedades WHERE fuente = $1) WHERE id = $1`, [f.id]);
      await emitir('fuentes.verificar', 'observador', { fuente: f.nombre, nuevas }, correlacion);
    }
    lecturas.push({ fuente: f.id, ok, detalle, nuevas });
  }
  await auditar(actor, 'leer', 'observador', { lecturas }, correlacion);
  return { omitida: false, lecturas };
}
