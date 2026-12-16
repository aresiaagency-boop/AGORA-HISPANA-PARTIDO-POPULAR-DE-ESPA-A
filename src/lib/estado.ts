// Estado vivo de la plataforma: lo que pinta Visión de Control cada pocos segundos.
import { q, uno, motor } from './db';
import { MODO } from './modo';
import { googleListo, authLista, cifradoListo } from './auth';
import { PLAZOS, ELECCIONES } from './voto';
import { kpis, type Kpi } from './observatorio';
import { modeloListo } from './modelo';
import { observar } from './observador';

export type EstadoCanal = 'conectado' | 'sesion_agente' | 'pendiente' | 'apagado' | 'caducada' | 'sin_respuesta';

export interface Conexion {
  canal: string; nombre: string; via: string; estado: EstadoCanal; cuenta: string | null; detalle: string | null; eventos: number;
}

export interface EstadoVivo {
  modo: string;
  ahora: string;
  kpis: { personas: number; consentimientos: number; senales: number; oportunidades: number; pendientes: number; publicaciones: number; correos: number; conversaciones: number; altas7d: number; firmas: number };
  conexiones: Conexion[];
  actividad: { id: number; actor: string; accion: string; objeto: string; creada: string }[];
  pulso: { pepe: number; estudio: number; total: number };
  pendientes: { tipo: string; id: number; titulo: string }[];
  radar: number[];
  puntuaciones: number[];
  plazos: { nombre: string; fecha: string }[];
  embudo: { etapa: string; n: number }[];
  indicadores: Kpi[];
  horas: number[];
  latencias: number[];
  bandeja: { afiliados: number; piezas: number; correos: number; propuestas: number };
  bajas: number;
  novedades: {
    items: { id: number; fuente: string; tipo: string; titulo: string; url: string; tema: string | null; detectado: string }[];
    h24: number; oficiales: number; medios: number;
    ultima: string | null; ok: boolean | null; detalle: string | null;
  };
  temas: { tema: string; n: number }[];
  informe: { creado: string; modelo: string; puntos: { titulo: string; url: string; porque: string }[] } | null;
  modeloListo: boolean;
  /** El último intento de resumen con modelo falló. */
  informeFallo: boolean;
}

let n8nCache: { t: number; ok: boolean } | null = null;
async function n8nVivo(): Promise<boolean | null> {
  const url = process.env.PEPE_N8N_URL;
  if (!url) return null;
  if (n8nCache && Date.now() - n8nCache.t < 30000) return n8nCache.ok;
  let ok = false;
  try { ok = (await fetch(new URL('/healthz', url), { signal: AbortSignal.timeout(1500) })).ok; } catch { ok = false; }
  n8nCache = { t: Date.now(), ok };
  return ok;
}

const n = async (sql: string) => (await uno<{ n: number }>(sql))?.n ?? 0;

async function informe(): Promise<EstadoVivo['informe']> {
  const f = await uno<{ modelo: string; puntos: unknown; creado: string }>('SELECT modelo, puntos, creado FROM informes_ia ORDER BY id DESC LIMIT 1');
  if (!f) return null;
  const puntos = (typeof f.puntos === 'string' ? JSON.parse(f.puntos) : f.puntos) as NonNullable<EstadoVivo['informe']>['puntos'];
  return { modelo: f.modelo, creado: new Date(f.creado).toISOString(), puntos };
}

async function novedades(): Promise<EstadoVivo['novedades']> {
  const items = await q<{ id: number; fuente: string; tipo: string; titulo: string; url: string; tema: string | null; detectado: string }>(
    `(SELECT id, fuente, tipo, titulo, url, tema, detectado FROM novedades WHERE tipo = 'oficial' ORDER BY id DESC LIMIT 12)
     UNION ALL (SELECT id, fuente, tipo, titulo, url, tema, detectado FROM novedades WHERE tipo = 'medios' ORDER BY id DESC LIMIT 24)`);
  const ultima = await uno<{ creada: string; ok: boolean; detalle: string }>(`SELECT creada, ok, detalle FROM lecturas_fuente WHERE fuente = 'pp' ORDER BY id DESC LIMIT 1`);
  return {
    items: items.map((x) => ({ ...x, detectado: new Date(x.detectado).toISOString() })),
    h24: await n(`SELECT count(*)::int AS n FROM novedades WHERE detectado > now() - interval '24 hours'`),
    oficiales: await n(`SELECT count(*)::int AS n FROM novedades WHERE tipo = 'oficial'`),
    medios: await n(`SELECT count(*)::int AS n FROM novedades WHERE tipo = 'medios'`),
    ultima: ultima ? new Date(ultima.creada).toISOString() : null, ok: ultima?.ok ?? null, detalle: ultima?.detalle ?? null,
  };
}

// Los indicadores documentales cambian despacio: se recalculan como mucho cada 15 s.
let cacheKpis: { t: number; v: Kpi[] } | null = null;
async function indicadores(): Promise<Kpi[]> {
  if (!cacheKpis || Date.now() - cacheKpis.t > 15_000) cacheKpis = { t: Date.now(), v: await kpis() };
  return cacheKpis.v;
}

// Eventos por hora de las últimas 24 horas, de la más antigua a la actual.
async function porHora(): Promise<number[]> {
  const filas = await q<{ h: Date; n: number }>(`SELECT date_trunc('hour', ts) AS h, count(*)::int AS n FROM event_log WHERE ts > now() - interval '24 hours' GROUP BY 1`);
  const ahora = Math.floor(Date.now() / 3_600_000);
  const cubos = new Array<number>(24).fill(0);
  for (const f of filas) { const i = 23 - (ahora - Math.floor(new Date(f.h).getTime() / 3_600_000)); if (i >= 0 && i < 24) cubos[i] = f.n; }
  return cubos;
}

export async function estadoVivo(): Promise<EstadoVivo> {
  const base = await motor();
  // Con base en memoria (demo sin PostgreSQL) cada función de Vercel tiene la suya: la que pinta el panel lee las fuentes ella misma.
  // El Observador respeta su intervalo, así que esto ocurre una vez por instancia.
  if (base.tipo === 'memoria') await observar('panel', false, false).catch(() => undefined);
  const filas = await q<Conexion>('SELECT canal, nombre, via, estado, cuenta, detalle FROM conexiones ORDER BY canal');
  const eventos = await q<{ objeto: string; n: number }>(`SELECT objeto, count(*)::int AS n FROM registro_auditoria WHERE creada > now() - interval '10 minutes' GROUP BY objeto`);
  const ev = (o: string) => eventos.find((e) => e.objeto === o)?.n ?? 0;
  const vivo = await n8nVivo();

  const conexiones: Conexion[] = [
    {
      canal: 'basedatos', nombre: 'Base de datos', via: base.tipo === 'postgres' ? 'PostgreSQL · EasyPanel' : 'Memoria (demo)',
      estado: 'conectado', cuenta: null, eventos: eventos.reduce((a, e) => a + e.n, 0),
      detalle: base.tipo === 'postgres' ? 'Persistente.' : 'Sin DATABASE_URL: los datos no persisten entre reinicios.',
    },
    {
      canal: 'google', nombre: 'Acceso Google', via: 'OIDC · PKCE', estado: googleListo() && authLista() ? 'conectado' : 'pendiente', cuenta: null, eventos: ev('acceso'),
      detalle: googleListo() ? 'Cliente OAuth configurado.' : 'Faltan GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET.',
    },
    ...filas.map((c) => {
      const x = { ...c, eventos: ev(c.canal === 'n8n' ? 'pepe' : c.canal === 'vidiq' ? 'estudio-viral' : c.canal) };
      if (c.canal === 'n8n' && vivo !== null) return { ...x, estado: (vivo ? 'conectado' : 'sin_respuesta') as EstadoCanal, detalle: vivo ? 'n8n responde.' : 'n8n no responde: PEPE sigue en modo local.' };
      if (c.canal === 'gmail' && c.estado === 'conectado' && !cifradoListo()) return { ...x, estado: 'pendiente' as EstadoCanal, detalle: 'Falta DATA_ENCRYPTION_KEY.' };
      return x;
    }),
  ];

  const piezas = await q<{ id: number; titulo: string }>(`SELECT id, titulo FROM piezas WHERE estado = 'pendiente_aprobacion' ORDER BY id`);
  const correos = await q<{ id: number; asunto: string }>(`SELECT id, asunto FROM correos WHERE estado = 'borrador' ORDER BY id`);
  const nuevos = await q<{ id: string; nombre: string }>(`SELECT id, nombre FROM personas WHERE estado = 'pendiente' AND baja IS NULL ORDER BY creada`);
  const act = await q<{ id: number; actor: string; accion: string; objeto: string; creada: Date }>('SELECT id, actor, accion, objeto, creada FROM registro_auditoria ORDER BY id DESC LIMIT 9');

  return {
    modo: MODO,
    ahora: new Date().toISOString(),
    kpis: {
      personas: await n('SELECT count(*)::int AS n FROM personas WHERE baja IS NULL'),
      consentimientos: await n('SELECT count(*)::int AS n FROM consentimientos WHERE otorgado'),
      senales: await n('SELECT count(*)::int AS n FROM senales'),
      oportunidades: await n(`SELECT count(*)::int AS n FROM oportunidades WHERE estado = 'producir'`),
      pendientes: piezas.length + correos.length + nuevos.length,
      publicaciones: await n('SELECT count(*)::int AS n FROM publicaciones'),
      correos: await n('SELECT count(*)::int AS n FROM correos'),
      conversaciones: await n('SELECT count(*)::int AS n FROM conversaciones'),
      altas7d: await n(`SELECT count(*)::int AS n FROM personas WHERE baja IS NULL AND creada > now() - interval '7 days'`),
      firmas: await n('SELECT count(*)::int AS n FROM personas WHERE baja IS NULL AND interes_afiliacion'),
    },
    conexiones,
    actividad: act.map((a) => ({ ...a, creada: new Date(a.creada).toISOString() })),
    pulso: { pepe: ev('pepe'), estudio: ev('estudio-viral') + ev('higgsfield') + ev('instagram') + ev('facebook') + ev('tiktok'), total: eventos.reduce((a, e) => a + e.n, 0) },
    pendientes: [...nuevos.map((x, i) => ({ tipo: 'afiliado', id: i + 1, titulo: x.nombre })), ...piezas.map((p) => ({ tipo: 'pieza', id: p.id, titulo: p.titulo })), ...correos.map((c) => ({ tipo: 'correo', id: c.id, titulo: c.asunto }))],
    radar: (await q<{ multiplicador: number }>('SELECT multiplicador FROM senales ORDER BY multiplicador DESC')).map((s) => s.multiplicador),
    puntuaciones: (await q<{ puntuacion: number }>('SELECT puntuacion FROM oportunidades ORDER BY puntuacion DESC')).map((o) => o.puntuacion),
    embudo: [
      { etapa: 'Perfiles creados', n: await n('SELECT count(*)::int AS n FROM personas WHERE baja IS NULL') },
      { etapa: 'Aprobados por Dirección', n: await n(`SELECT count(*)::int AS n FROM personas WHERE baja IS NULL AND estado = 'aprobado'`) },
      { etapa: 'Aceptan comunicaciones', n: await n(`SELECT count(*)::int AS n FROM personas p WHERE p.baja IS NULL AND (SELECT c.otorgado FROM consentimientos c WHERE c.persona_id = p.id AND c.finalidad = 'comunicaciones_politicas' ORDER BY c.id DESC LIMIT 1)`) },
      { etapa: 'Voluntariado', n: await n(`SELECT count(*)::int AS n FROM personas p WHERE p.baja IS NULL AND (SELECT c.otorgado FROM consentimientos c WHERE c.persona_id = p.id AND c.finalidad = 'voluntariado' ORDER BY c.id DESC LIMIT 1)`) },
      { etapa: 'Llegaron por invitación', n: await n('SELECT count(*)::int AS n FROM personas WHERE baja IS NULL AND invitado_por IS NOT NULL') },
    ],
    bajas: await n('SELECT count(*)::int AS n FROM personas WHERE baja IS NOT NULL'),
    novedades: await novedades(),
    temas: await q<{ tema: string; n: number }>(`SELECT coalesce(tema, 'General') AS tema, count(*)::int AS n FROM novedades WHERE detectado > now() - interval '7 days' GROUP BY 1 ORDER BY 2 DESC, 1`),
    informe: await informe(),
    modeloListo: modeloListo(),
    informeFallo: (await uno<{ estado: string }>(`SELECT estado FROM agent_executions WHERE agent_id = 'AG-02' AND canal = 'informe' ORDER BY id DESC LIMIT 1`))?.estado === 'error',
    indicadores: await indicadores(),
    horas: await porHora(),
    latencias: (await q<{ ms: number }>(`SELECT ms FROM agent_executions WHERE agent_id = 'AG-01' ORDER BY id DESC LIMIT 24`)).map((x) => x.ms).reverse(),
    bandeja: { afiliados: nuevos.length, piezas: piezas.length, correos: correos.length, propuestas: await n(`SELECT count(*)::int AS n FROM propuestas WHERE estado = 'recibida'`) },
    plazos: [
      { nombre: 'Elecciones generales', fecha: `${ELECCIONES.generales}T09:00:00+01:00` },
      { nombre: 'Abre el censo de extranjeros', fecha: `${PLAZOS.acuerdoDesde}T00:00:00+01:00` },
      { nombre: 'Cierra el plazo de ciudadanos UE', fecha: `${PLAZOS.ueHasta}T23:59:59+01:00` },
      { nombre: 'Cierra el censo de extranjeros', fecha: `${PLAZOS.acuerdoHasta}T23:59:59+01:00` },
      { nombre: 'Municipales y Parlament', fecha: `${ELECCIONES.municipales}T09:00:00+02:00` },
    ],
  };
}
