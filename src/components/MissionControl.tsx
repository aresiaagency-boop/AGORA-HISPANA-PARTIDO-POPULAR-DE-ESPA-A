'use client';
// Visión de Control (antes Mission Control): cifras medidas y conexiones, en vivo. Sondea /api/v1/estado cada 5 s.
// Nada de lo que se mueve es decorado: cada pulso, onda y contador sale de un dato real.
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { Conexion, EstadoVivo } from '@/lib/estado';
import type { Kpi } from '@/lib/observatorio';
import { LivingGoldenOrb } from '@/components/LivingGoldenOrb';
import { orb, type OrbManifestDetail } from '@/lib/orb-events';

const ORDEN = ['n8n', 'vidiq', 'higgsfield', 'instagram', 'facebook', 'tiktok', 'gmail', 'whatsapp', 'google', 'basedatos'];
const ETIQUETA: Record<string, string> = {
  conectado: 'EN LÍNEA', sesion_agente: 'SESIÓN DE AGENTE', pendiente: 'PENDIENTE', apagado: 'APAGADO', caducada: 'CADUCADA', sin_respuesta: 'SIN RESPUESTA',
};
const COLOR: Record<string, string> = {
  conectado: 'var(--ok)', sesion_agente: 'var(--cian)', pendiente: 'var(--aviso)', apagado: 'var(--apagado)', caducada: 'var(--error)', sin_respuesta: 'var(--error)',
};
const DESTINO: Record<string, string> = {
  n8n: 'pepe', vidiq: 'estudio-viral', higgsfield: 'estudio-viral', instagram: 'estudio-viral', facebook: 'estudio-viral', tiktok: 'estudio-viral',
  gmail: 'correo', whatsapp: 'pepe', google: 'configuracion', basedatos: 'configuracion',
};
const hora = new Intl.DateTimeFormat('es-ES', { timeStyle: 'medium', timeZone: 'Europe/Madrid' });
const dia = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Madrid' });

const NOMBRE_CORTO: Record<string, string> = { facebook: 'Facebook' };
const IZQ = ['n8n', 'basedatos', 'google', 'gmail', 'whatsapp'];
const DER = ['vidiq', 'higgsfield', 'instagram', 'facebook', 'tiktok'];
const TALLA = 11;
const r1 = (n: number) => Math.round(n * 10) / 10;

interface Plano { w: number; h: number; cx: number; cy: number; nw: number; nh: number; esc: number; orbe: number; columnas: boolean; rx: number; ry: number; nodos: Record<string, { x: number; y: number; camino: string }> }

// El mapa se dibuja a tamaño real del contenedor: los nodos conservan su tamaño
// táctil en cualquier pantalla. En ancho sobra una elipse; en estrecho, dos columnas.
// Disposición simétrica: cinco conexiones a cada lado y el núcleo en el eje.
function plano(w: number, h: number): Plano {
  const nh = w < 480 ? 50 : 54;
  const nw = w < 480 ? Math.floor((w - 108) / 2) : Math.min(164, Math.floor((w - 232) / 2));
  const alto = Math.max(IZQ.length * (nh + 12) + 46, h);
  const cx = w / 2, cy = alto / 2;
  // La orbe ocupa el hueco central: sus órbitas miden 1,74 veces su diámetro.
  const orbe = Math.round(Math.max(52, Math.min(186, (w - 2 * nw - 28) / 1.9, (alto - 96) / 2.05)));
  const esc = orbe / 132;
  const paso = (alto - 56 - nh) / (IZQ.length - 1);
  const nodos: Plano['nodos'] = {};
  [IZQ, DER].forEach((col, lado) => col.forEach((canal, fila) => {
    const x = lado ? w - 6 - nw / 2 : 6 + nw / 2, y = 28 + nh / 2 + fila * paso;
    const ex = lado ? x - nw / 2 - 4 : x + nw / 2 + 4;
    const dx = ex - cx, dy = y - cy, len = Math.hypot(dx, dy) || 1;
    const sx = cx + (dx / len) * orbe * 0.8, sy = cy + (dy / len) * orbe * 0.8;
    nodos[canal] = { x: r1(x), y: r1(y), camino: `M${r1(sx)} ${r1(sy)} Q${r1(sx + (ex - sx) * 0.3)} ${r1(y)} ${r1(ex)} ${r1(y)}` };
  }));
  return { w, h: alto, cx, cy, nw, nh, esc, orbe, columnas: true, rx: 0, ry: 0, nodos };
}

// Anillo de porcentaje. Sin dato medido, el anillo queda vacío y lo dice.
function Anillo({ k }: { k: Kpi }) {
  const radio = 26, largo = 2 * Math.PI * radio, v = k.valor;
  return (
    <div className="anillo-kpi" title={k.base}>
      <svg viewBox="0 0 64 64" role="img" aria-label={`${k.nombre}: ${v === null ? 'sin datos' : `${v} ${k.unidad}`}`}>
        <circle cx="32" cy="32" r={radio} className="pista" />
        {v !== null && <circle cx="32" cy="32" r={radio} className="valor" strokeDasharray={`${(Math.min(100, v) / 100) * largo} ${largo}`} transform="rotate(-90 32 32)" />}
        <text x="32" y="37" textAnchor="middle">{v === null ? '—' : Math.round(v)}</text>
      </svg>
      <b>{k.sigla}</b><span>{v === null ? 'sin datos' : k.unidad}</span>
    </div>
  );
}

// Barras de eventos por hora (24 h). La última barra es la hora en curso.
function Barras({ horas }: { horas: number[] }) {
  const max = Math.max(1, ...horas);
  return (
    <svg className="barras" viewBox="0 0 240 64" preserveAspectRatio="none" role="img" aria-label={`Eventos por hora en las últimas 24 horas. Máximo ${max}.`}>
      {[16, 32, 48].map((y) => <line key={y} x1="0" x2="240" y1={y} y2={y} className="guia" />)}
      {horas.map((n, i) => <rect key={i} x={i * 10 + 1.5} width="7" y={62 - (n / max) * 56} height={Math.max(1, (n / max) * 56)} className={i === 23 ? 'actual' : n ? '' : 'vacia'} />)}
    </svg>
  );
}

// Línea de las últimas latencias medidas.
function Chispa({ valores }: { valores: number[] }) {
  if (valores.length < 2) return <p className="tenue" style={{ margin: 0 }}>{valores.length ? 'Una sola medición.' : 'Sin mediciones todavía.'}</p>;
  const max = Math.max(1, ...valores), paso = 240 / (valores.length - 1);
  const pts = valores.map((v, i) => `${(i * paso).toFixed(1)},${(58 - (v / max) * 50).toFixed(1)}`).join(' ');
  return (
    <svg className="barras" viewBox="0 0 240 64" preserveAspectRatio="none" role="img" aria-label={`Últimas ${valores.length} latencias. Máxima ${max} ms.`}>
      {[16, 32, 48].map((y) => <line key={y} x1="0" x2="240" y1={y} y2={y} className="guia" />)}
      <polyline points={pts} className="linea-chispa" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Nucleo({ conexiones, sel, elegir, modo, ahora }: { conexiones: Conexion[]; sel: string | null; elegir: (c: string) => void; modo: string; ahora: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const [t, setT] = useState({ w: 800, h: 524 });
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (width > 0 && height > 0) setT((v) => (Math.abs(v.w - width) < 2 && Math.abs(v.h - height) < 2 ? v : { w: Math.round(width), h: Math.round(height) }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const g = useMemo(() => plano(t.w, t.h), [t]);
  const lista = ORDEN.map((c) => conexiones.find((x) => x.canal === c)).filter(Boolean) as Conexion[];
  const enLinea = lista.filter((c) => c.estado === 'conectado' || c.estado === 'sesion_agente').length;
  const forma = `${TALLA},0 ${g.nw},0 ${g.nw},${g.nh - TALLA} ${g.nw - TALLA},${g.nh} 0,${g.nh} 0,${TALLA}`;
  const bisel = `${TALLA},0 ${TALLA + 30},0 0,${TALLA + 30} 0,${TALLA}`;
  return (
    <div ref={caja} className="nucleo-caja" >
      <svg className="nucleo-svg" viewBox={`0 0 ${g.w} ${g.h}`} role="group" aria-label="Mapa de conexiones en tiempo real">
        <defs>
          <radialGradient id="brillo"><stop offset="0" stopColor="#D4AF37" stopOpacity="0.5" /><stop offset="0.7" stopColor="#D4AF37" stopOpacity="0.08" /><stop offset="1" stopColor="#D4AF37" stopOpacity="0" /></radialGradient>
          <linearGradient id="plasma" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF6D6" /><stop offset="0.35" stopColor="#D4AF37" /><stop offset="0.7" stopColor="#0066FF" /><stop offset="1" stopColor="#0066FF" /></linearGradient>
          <filter id="halo" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <g stroke="rgba(212, 175, 55,0.2)" strokeWidth="0.6" fill="none">
          <line x1={g.cx} y1="6" x2={g.cx} y2={g.h - 6} /><line x1="6" y1={g.cy} x2={g.w - 6} y2={g.cy} />
          {!g.columnas && <><ellipse cx={g.cx} cy={g.cy} rx={g.rx} ry={g.ry} strokeDasharray="2 6" /><ellipse cx={g.cx} cy={g.cy} rx={g.rx * 0.6} ry={g.ry * 0.6} strokeDasharray="1 8" /></>}
        </g>
        <text className="cota" x="12" y="16">CONEXIONES {enLinea}/{lista.length} EN LÍNEA</text>
        <text className="cota" x={g.w - 12} y="16" textAnchor="end">ACTUALIZADO {hora.format(new Date(ahora))}</text>
        <text className="cota" x="12" y={g.h - 8}>MODO {modo.toUpperCase()}</text>
        <text className="cota" x={g.w - 12} y={g.h - 8} textAnchor="end">SONDEO 5 S</text>

        {lista.map((c) => {
          const n = g.nodos[c.canal];
          const dur = Math.max(1.1, 3.4 - c.eventos * 0.25);
          return (
            <g key={c.canal}>
              <path className={`enlace ${c.estado}${sel === c.canal ? ' sel' : ''}`} style={{ color: COLOR[c.estado] }} d={n.camino} />
              {sel === c.canal && (
                <circle r="3.6" fill="#FFF6D6" filter="url(#halo)"><animateMotion dur="0.9s" repeatCount="indefinite" path={n.camino} keyPoints="1;0" keyTimes="0;1" calcMode="linear" /></circle>
              )}
              {c.estado === 'conectado' && (
                <g fill="var(--ok)" filter="url(#halo)">
                  <circle r="2.8"><animateMotion dur={`${dur}s`} repeatCount="indefinite" path={n.camino} /></circle>
                  <circle r="2.2" opacity="0.8"><animateMotion dur={`${dur * 1.35}s`} repeatCount="indefinite" path={n.camino} keyPoints="1;0" keyTimes="0;1" calcMode="linear" /></circle>
                </g>
              )}
              {c.estado === 'sesion_agente' && (
                <circle r="2.4" fill="var(--cian)" filter="url(#halo)"><animateMotion dur="4.2s" repeatCount="indefinite" path={n.camino} /></circle>
              )}
            </g>
          );
        })}

        <g transform={`translate(${g.cx} ${g.cy}) scale(${g.esc.toFixed(3)})`}>
          <circle className="latido" r="96" /><circle className="latido l2" r="96" /><circle className="latido l3" r="96" />
        </g>

        {lista.map((c) => {
          const n = g.nodos[c.canal];
          const etiqueta = ETIQUETA[c.estado];
          return (
            <g key={c.canal} className={`nodo ${c.estado}${sel === c.canal ? ' sel' : ''}`} transform={`translate(${r1(n.x - g.nw / 2)} ${r1(n.y - g.nh / 2)})`}
              role="button" tabIndex={0} aria-label={`${c.nombre}: ${etiqueta}`} aria-pressed={sel === c.canal}
              onClick={() => elegir(c.canal)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(c.canal); } }}>
              <polygon className="cuerpo" points={forma} stroke={COLOR[c.estado]} />
              <polygon className="bisel" points={bisel} />
              <rect className="luz" x="14" y="14" width="8" height="8" transform="rotate(45 18 18)" fill={COLOR[c.estado]} filter="url(#halo)" />
              <text className="nombre" x="31" y="23">{NOMBRE_CORTO[c.canal] ?? c.nombre}</text>
              <text className="estado" x="15" y={g.nh - 12} fill={COLOR[c.estado]}>{etiqueta}</text>
              {c.eventos > 0 && etiqueta.length <= 9 && <text className="estado" x={g.nw - 16} y={g.nh - 12} textAnchor="end" fill="var(--cian-2)">{c.eventos} ev</text>}
            </g>
          );
        })}
      </svg>
      <div className="nucleo-orbe" style={{ '--t': `${g.orbe}px` } as React.CSSProperties}>
        <LivingGoldenOrb onActivate={() => document.getElementById('orden')?.focus()} />
      </div>
    </div>
  );
}

function partes(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}
const dos = (n: number) => String(n).padStart(2, '0');

export default function MissionControl({ inicial }: { inicial: EstadoVivo }) {
  const [e, setE] = useState(inicial);
  const [senal, setSenal] = useState(true);
  const [sel, setSel] = useState<string | null>(null);
  const [ahora, setAhora] = useState(() => new Date(inicial.ahora).getTime());
  const [log, setLog] = useState<{ yo: string; el?: string; via?: string }[]>([]);
  const [texto, setTexto] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  const [flujoVivo, setFlujoVivo] = useState(false);

  useEffect(() => {
    let vivo = true;
    const sondea = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch('/api/v1/estado', { cache: 'no-store' });
        if (!r.ok) throw new Error();
        const j = (await r.json()) as EstadoVivo;
        if (vivo) { setE(j); setSenal(true); }
      } catch { if (vivo) setSenal(false); }
    };
    const a = setInterval(sondea, 5000);
    const b = setInterval(() => setAhora(Date.now()), 1000);
    setAhora(Date.now());

    // La orbe sigue al backend: cada evento llega por SSE autenticado y se reproduce en orden.
    const cola: OrbManifestDetail[] = [];
    let turno: ReturnType<typeof setTimeout> | null = null;
    const reproduce = () => {
      if (turno || !vivo) return;
      const m = cola.shift();
      if (!m) { orb.emit('manifest', { action: 'reposo', intensity: 'subtle', status: 'idle', message: '' }); setAviso(''); return; }
      orb.emit('manifest', m);
      setAviso(m.message);
      turno = setTimeout(() => { turno = null; reproduce(); }, cola.length ? 1300 : 3600);
    };
    const flujo = new EventSource('/api/v1/eventos');
    flujo.addEventListener('manifest', (ev) => {
      try {
        const d = JSON.parse((ev as MessageEvent<string>).data) as { orb: OrbManifestDetail | null };
        if (d.orb) { cola.push(d.orb); reproduce(); }
        sondea();
      } catch { /* evento ilegible: se ignora */ }
    });
    flujo.onopen = () => setFlujoVivo(true);
    flujo.onerror = () => setFlujoVivo(false);
    return () => { vivo = false; clearInterval(a); clearInterval(b); if (turno) clearTimeout(turno); flujo.close(); };
  }, []);

  const siguiente = e.plazos.find((p) => new Date(p.fecha).getTime() > ahora);
  const cuenta = partes(siguiente ? new Date(siguiente.fecha).getTime() - ahora : 0);
  const elegido = e.conexiones.find((c) => c.canal === sel);
  const k = e.kpis;

  // El Observador se despierta cuando alguien mira el panel y la última lectura es vieja. El servidor impone el intervalo.
  const ultimaLectura = e.novedades.ultima;
  useEffect(() => {
    const edad = ultimaLectura ? Date.now() - new Date(ultimaLectura).getTime() : Infinity;
    if (edad > 60 * 60_000) fetch('/api/v1/observador').catch(() => {});
  }, [ultimaLectura]);

  async function preguntar(ev: React.FormEvent) {
    ev.preventDefault();
    const mensaje = texto.trim();
    if (!mensaje || ocupado) return;
    setTexto(''); setOcupado(true);
    // La petición está en vuelo: el backend está procesando. Los pasos siguientes llegan por el flujo de eventos.
    orb.emit('manifest', { action: 'pepe.procesar', intensity: 'medium', status: 'thinking', message: 'PEPE procesa tu mensaje' });
    setLog((l) => [...l, { yo: mensaje }]);
    try {
      const r = await fetch('/api/v1/pepe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mensaje }) });
      const j = await r.json();
      setLog((l) => l.map((x, i) => (i === l.length - 1 ? { ...x, el: j.texto ?? j.error ?? 'Sin respuesta.', via: j.modo ? `${j.modo}${j.herramienta ? ` · ${j.herramienta}` : ''}` : undefined } : x)));
    } catch {
      setLog((l) => l.map((x, i) => (i === l.length - 1 ? { ...x, el: 'No he podido contactar con PEPE.' } : x)));
    } finally { setOcupado(false); }
  }

  const maxEmbudo = Math.max(1, ...e.embudo.map((x) => x.n));
  const ind = (sigla: string) => e.indicadores.find((x) => x.sigla === sigla);
  const pctDe = (sigla: string) => ind(sigla)?.valor ?? null;
  const enLinea = e.conexiones.filter((c) => c.estado === 'conectado' || c.estado === 'sesion_agente').length;
  const p95 = ind('τ p95')?.valor ?? null;
  const eventos24 = e.horas.reduce((s, n) => s + n, 0);
  const totalBandeja = e.bandeja.afiliados + e.bandeja.piezas + e.bandeja.correos;
  const cifra = (rotulo: string, valor: string | number, barra: number | null, clase = '', pie = '') => (
    <div className={`kpi ${clase}`}><span>{rotulo}</span><b>{valor}</b>{barra !== null && <i className="barra-kpi"><i style={{ width: `${Math.max(0, Math.min(100, barra))}%` }} /></i>}{pie && <span className="pie">{pie}</span>}</div>
  );
  return (
    <div className="mc">
      <section className="a-kpi kpis" aria-label="Cifras clave">
        {cifra('Conexiones en línea', `${enLinea}/${e.conexiones.length}`, (enLinea / Math.max(1, e.conexiones.length)) * 100)}
        {cifra('Miembros', k.personas, null, '', `+${k.altas7d} en 7 días`)}
        {cifra('Por decidir', totalBandeja, null, totalBandeja ? 'alerta' : '', totalBandeja ? 'esperan a una persona' : 'bandeja al día')}
        {cifra('Verificación IVD', pctDe('IVD') === null ? '—' : `${pctDe('IVD')} %`, pctDe('IVD'), '', pctDe('IVD') === null ? 'sin datos' : '')}
        {cifra('Vigencia VIR', pctDe('VIR') === null ? '—' : `${pctDe('VIR')} %`, pctDe('VIR'), '', pctDe('VIR') === null ? 'sin datos' : '')}
        {cifra('Fuentes CF', pctDe('CF') === null ? '—' : `${pctDe('CF')} %`, pctDe('CF'), '', pctDe('CF') === null ? 'sin datos' : '')}
        {cifra('Latencia p95', p95 === null ? '—' : `${p95} ms`, null, '', p95 === null ? 'sin datos' : `${e.latencias.length} mediciones`)}
        {cifra('Eventos 24 h', eventos24, null, '', `${e.pulso.total} en 10 min`)}
      </section>

      <div className="a-izq columna">
        <section className="panel"><div className="panel-cab"><h3>Actividad 24 h</h3><span className="meta">{eventos24} eventos</span></div>
          <div className="panel-cuerpo"><Barras horas={e.horas} /><div className="eje"><span>hace 24 h</span><span>ahora</span></div></div></section>
        <section className="panel"><div className="panel-cab"><h3>Bandeja de decisiones</h3><span className="meta">{totalBandeja}</span></div>
          <div className="panel-cuerpo">
            <div className="tramos" role="img" aria-label={`Miembros ${e.bandeja.afiliados}, piezas ${e.bandeja.piezas}, correos ${e.bandeja.correos}`}>
              {totalBandeja === 0 ? <i className="vacio" style={{ flex: 1 }} /> : <>
                {e.bandeja.afiliados > 0 && <i className="t1" style={{ flex: e.bandeja.afiliados }} />}
                {e.bandeja.piezas > 0 && <i className="t2" style={{ flex: e.bandeja.piezas }} />}
                {e.bandeja.correos > 0 && <i className="t3" style={{ flex: e.bandeja.correos }} />}
              </>}
            </div>
            <div className="tres-cifras">
              <Link href="/consola/afiliados"><b>{e.bandeja.afiliados}</b><span><i className="t1" />Miembros</span></Link>
              <Link href="/consola/estudio-viral"><b>{e.bandeja.piezas}</b><span><i className="t2" />Piezas</span></Link>
              <Link href="/consola/correo"><b>{e.bandeja.correos}</b><span><i className="t3" />Correos</span></Link>
            </div>
          </div></section>
        <section className="panel"><div className="panel-cab"><h3>Embudo de la comunidad</h3><span className="meta">{e.bajas} bajas</span></div>
          <div className="panel-cuerpo pila">
            {e.embudo.map((x) => <div key={x.etapa} className="embudo-fila"><span>{x.etapa}</span><b>{x.n}</b><div className="medidor"><i style={{ width: `${(x.n / maxEmbudo) * 100}%` }} /></div></div>)}
          </div></section>
      </div>

      <section className="panel a-nucleo">
        <div className="panel-cab"><h3>Núcleo de conexiones</h3><span className={`meta ${senal && flujoVivo ? '' : 'c-caducada'}`} aria-live="polite">{aviso || (senal && flujoVivo ? '● EN VIVO · SSE' : senal ? '● RECONECTANDO' : '● SIN SEÑAL')}</span></div>
        <div className="panel-cuerpo sin nucleo-marco"><Nucleo conexiones={e.conexiones} sel={sel} elegir={(c) => setSel(sel === c ? null : c)} modo={e.modo} ahora={e.ahora} /></div>
        {elegido && (
          <div className="detalle-nodo" aria-live="polite">
            <div className="linea"><b>{elegido.nombre}</b><span className={`chip c-${elegido.estado}`}>{ETIQUETA[elegido.estado]}</span><span className="tenue mono">{elegido.via}</span></div>
            {elegido.detalle && <span>{elegido.detalle}</span>}
            <span className="tenue">{elegido.cuenta ? `${elegido.cuenta} · ` : ''}{elegido.eventos} eventos en 10 min · <Link href={`/consola/${DESTINO[elegido.canal]}`}>Abrir sección</Link></span>
          </div>
        )}
        <div className="nucleo-pie">
          {(['conectado', 'sesion_agente', 'pendiente', 'apagado', 'caducada'] as const).map((s) => (
            <span key={s} className={`punto c-${s}`}><i />{s === 'caducada' ? 'Error' : ETIQUETA[s].charAt(0) + ETIQUETA[s].slice(1).toLowerCase()}</span>
          ))}
        </div>
      </section>

      <div className="a-der columna">
        <section className="panel"><div className="panel-cab"><h3>Indicadores</h3><span className="meta"><Link href="/consola/observatorio">Observatorio</Link></span></div>
          <div className="panel-cuerpo"><div className="anillos">{['CF', 'IVD', 'VIR', 'TSR'].map((s) => ind(s)).filter((x): x is Kpi => !!x).map((x) => <Anillo key={x.sigla} k={x} />)}</div></div></section>
        <section className="panel"><div className="panel-cab"><h3>Latencia de PEPE</h3><span className="meta">{p95 === null ? 'sin datos' : `p95 ${p95} ms`}</span></div>
          <div className="panel-cuerpo"><Chispa valores={e.latencias} /></div></section>
        <section className="panel">
          <div className="panel-cab"><h3>Cuenta atrás</h3><span className="meta">{siguiente ? siguiente.nombre : 'Sin plazos'}</span></div>
          <div className="panel-cuerpo">
            <div className="cuenta" role="timer" aria-label={siguiente ? `Faltan ${cuenta.d} días para: ${siguiente.nombre}` : undefined}>
              <div className="digito"><b>{cuenta.d}</b><span>DÍAS</span></div><div className="digito"><b>{dos(cuenta.h)}</b><span>HR.</span></div>
              <div className="digito"><b>{dos(cuenta.m)}</b><span>MIN.</span></div><div className="digito"><b>{dos(cuenta.s)}</b><span>SEC.</span></div>
            </div>
            <ul className="plazos">
              {e.plazos.filter((p) => new Date(p.fecha).getTime() > ahora).slice(0, 3).map((p) => (
                <li key={p.nombre} className={p === siguiente ? 'sig' : ''}><span>{p.nombre}</span><span className="mono">{dia.format(new Date(p.fecha))}</span></li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <section className="panel a-nov">
        <div className="panel-cab"><h3>Novedades del Partido Popular</h3>
          <span className={`meta ${e.novedades.ok === false ? 'c-caducada' : ''}`}>
            {e.novedades.ultima ? `AG-02 · leído ${hora.format(new Date(e.novedades.ultima))} · ${e.novedades.detalle}` : 'AG-02 · sin lecturas todavía'}
          </span>
        </div>
        <div className="panel-cuerpo par">
          {(['oficial', 'medios'] as const).map((tipo) => {
            const lista = e.novedades.items.filter((x) => x.tipo === tipo);
            return (
              <div key={tipo} className="nov-col">
                <div className="nov-cab"><b>{tipo === 'oficial' ? 'Fuente oficial · pp.es' : 'Medios · titulares sin verificar'}</b><span className="mono">{tipo === 'oficial' ? e.novedades.oficiales : e.novedades.medios}</span></div>
                {!lista.length && <p className="tenue">Sin datos.</p>}
                {lista.map((x) => (
                  <a key={x.id} className={`nov ${tipo}`} href={x.url} target="_blank" rel="noopener noreferrer">
                    <span>{x.titulo}</span>
                    <small>{x.tema ?? 'General'} · {dia.format(new Date(x.detectado))}</small>
                  </a>
                ))}
              </div>
            );
          })}
        </div>
      </section>

      <div className="a-pie par">
        <section className="panel">
          <div className="panel-cab"><h3>Actividad</h3><span className="meta">{e.pulso.total} eventos / 10 min</span></div>
          <div className="panel-cuerpo sin desliza">
            <table className="tabla">
              <thead><tr><th className="num">N</th><th>Actor</th><th>Acción</th><th>Objeto</th><th className="num">Hora</th></tr></thead>
              <tbody>
                {e.actividad.slice(0, 6).map((a, i) => (
                  <tr key={a.id} className={i === 0 ? 'activa' : ''}><td className="num">{a.id}</td><td>{a.actor}</td><td>{a.accion}</td><td>{a.objeto}</td><td className="num">{hora.format(new Date(a.creada))}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="panel">
          <div className="panel-cab"><h3>PEPE · Orquestador</h3><span className="meta">{k.conversaciones} mensajes</span></div>
          <div className="panel-cuerpo">
            <div className="pepe-log" aria-live="polite">
              {log.map((l, i) => (
                <div key={i} style={{ display: 'grid', gap: 6 }}><div className="yo">{l.yo}</div>{l.el && <div className="el">{l.el}{l.via && <small>{l.via}</small>}</div>}</div>
              ))}
              {!log.length && <span className="tenue">Pregunta a PEPE: «estado», «qué espera aprobación», «ranking». También puedes pulsar la orbe.</span>}
            </div>
          </div>
          <form className="pepe-barra" onSubmit={preguntar}>
            <label className="sr" htmlFor="orden">Mensaje para PEPE</label>
            <input id="orden" value={texto} onChange={(ev) => setTexto(ev.target.value)} placeholder="Escribe a PEPE…" autoComplete="off" maxLength={500} />
            <button className="boton primario" disabled={ocupado}>{ocupado ? '…' : 'Enviar'}</button>
          </form>
        </section>
      </div>
    </div>
  );
}
