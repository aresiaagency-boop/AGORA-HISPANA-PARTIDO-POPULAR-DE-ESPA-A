// Indicadores del Observatorio (prompt maestro OS 3.0, sección IX).
// Regla: solo datos medidos. Si no hay con qué calcular un indicador, vale null
// y la pantalla dice «sin datos». Nunca se rellena con una estimación.
import { q, uno } from './db';

export interface Kpi { sigla: string; nombre: string; valor: number | null; unidad: string; base: string }

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : null);
const cuenta = async (sql: string) => (await uno<{ n: number }>(sql))?.n ?? 0;

export async function kpis(): Promise<Kpi[]> {
  const fuentes = await cuenta('SELECT count(*)::int AS n FROM public_sources');
  const fuentesVerificadas = await cuenta('SELECT count(*)::int AS n FROM public_sources WHERE ultima_verificacion IS NOT NULL');
  const fichas = await q<{ estado: string; fuente_url: string; revisada: string }>('SELECT estado, fuente_url, revisada FROM fichas');
  const respaldadas = fichas.filter((f) => f.estado === 'publicada' && /^https:\/\//.test(f.fuente_url)).length;
  const hace90 = Date.now() - 90 * 86_400_000;
  const vigentes = fichas.filter((f) => new Date(f.revisada).getTime() > hace90).length;
  const solicitudes = await cuenta('SELECT count(*)::int AS n FROM propuestas');
  const resueltas = await cuenta(`SELECT count(*)::int AS n FROM propuestas WHERE estado = 'resuelta'`);
  const ms = (await q<{ ms: number }>(`SELECT ms FROM agent_executions WHERE agent_id = 'AG-01' ORDER BY ms`)).map((x) => x.ms);
  const p95 = ms.length ? ms[Math.min(ms.length - 1, Math.ceil(ms.length * 0.95) - 1)] : null;
  const conCoste = await q<{ c: number }>('SELECT coste_microeur AS c FROM agent_executions WHERE coste_microeur IS NOT NULL');

  return [
    { sigla: 'CF', nombre: 'Cobertura de fuentes', valor: pct(fuentesVerificadas, fuentes), unidad: '%', base: `${fuentesVerificadas} de ${fuentes} fuentes prioritarias verificadas` },
    { sigla: 'IVD', nombre: 'Índice de verificación documental', valor: pct(respaldadas, fichas.length), unidad: '%', base: `${respaldadas} de ${fichas.length} fichas con fuente verificada` },
    { sigla: 'IDC', nombre: 'Índice de discrepancia de contenido', valor: null, unidad: '%', base: 'El contraste entre fuentes no está construido' },
    { sigla: 'TN', nombre: 'Tasa de negatividad', valor: null, unidad: '%', base: 'No hay comunidad con publicaciones que moderar' },
    { sigla: 'VIR', nombre: 'Vigencia de la información', valor: pct(vigentes, fichas.length), unidad: '%', base: `${vigentes} de ${fichas.length} fichas revisadas en los últimos 90 días` },
    { sigla: 'TSR', nombre: 'Tasa de solicitudes resueltas', valor: pct(resueltas, solicitudes), unidad: '%', base: `${resueltas} de ${solicitudes} solicitudes` },
    { sigla: 'τ p95', nombre: 'Latencia del percentil 95', valor: p95, unidad: 'ms', base: `${ms.length} ejecuciones medidas de AG-01` },
    { sigla: 'CM', nombre: 'Coste medio por operación', valor: conCoste.length ? Math.round(conCoste.reduce((s, x) => s + x.c, 0) / conCoste.length) / 1_000_000 : null, unidad: '€', base: conCoste.length ? `${conCoste.length} operaciones con coste registrado` : 'Ningún agente informa todavía de su coste' },
  ];
}
