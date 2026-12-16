'use client';
// Visión de Control (antes Mission Control): cifras medidas y conexiones, en vivo. Sondea /api/v1/estado cada 5 s.
// Nada de lo que se mueve es decorado: cada pulso, onda y contador sale de un dato real.
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { Conexion, EstadoVivo } from '@/lib/estado';
import { LivingGoldenOrb } from '@/components/LivingGoldenOrb';
import { orb, type OrbManifestDetail } from '@/lib/orb-events';
import { TEMAS } from '@/lib/programa';

// Diez temas alrededor de la orbe. Cada nodo cuenta noticias reales de los últimos siete días.
const TEMAS_NUCLEO = ['Instituciones', 'Vivienda', 'Impuestos', 'Empleo', 'Inmigración', 'Sanidad', 'Educación', 'Seguridad', 'Iberoamérica', 'General'];
const MEDIDAS_PROGRAMA = TEMAS.reduce((s, t) => s + t.medidas.reduce((a, [n]) => { const m = String(n).match(/^(\d+)–(\d+)$/); return a + (m ? Number(m[2]) - Number(m[1]) + 1 : 1); }, 0), 0);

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

// Barras de eventos por hora (24 h). La última barra es la hora en curso.

// Línea de las últimas latencias medidas.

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
  const lista = conexiones;
  const enLinea = lista.filter((c) => c.estado === 'conectado').length;
  const forma = `${TALLA},0 ${g.nw},0 ${g.nw},${g.nh - TALLA} ${g.nw - TALLA},${g.nh} 0,${g.nh} 0,${TALLA}`;
  const bisel = `${TALLA},0 ${TALLA + 30},0 0,${TALLA + 30} 0,${TALLA}`;
  return (
    <div ref={caja} className="nucleo-caja" >
      <svg className="nucleo-svg" viewBox={`0 0 ${g.w} ${g.h}`} role="group" aria-label="Temas con noticias del Partido Popular en los últimos siete días">
        <defs>
          <radialGradient id="brillo"><stop offset="0" stopColor="#D4AF37" stopOpacity="0.5" /><stop offset="0.7" stopColor="#D4AF37" stopOpacity="0.08" /><stop offset="1" stopColor="#D4AF37" stopOpacity="0" /></radialGradient>
          <linearGradient id="plasma" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF6D6" /><stop offset="0.35" stopColor="#D4AF37" /><stop offset="0.7" stopColor="#0066FF" /><stop offset="1" stopColor="#0066FF" /></linearGradient>
          <filter id="halo" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <g stroke="rgba(212, 175, 55,0.2)" strokeWidth="0.6" fill="none">
          <line x1={g.cx} y1="6" x2={g.cx} y2={g.h - 6} /><line x1="6" y1={g.cy} x2={g.w - 6} y2={g.cy} />
          {!g.columnas && <><ellipse cx={g.cx} cy={g.cy} rx={g.rx} ry={g.ry} strokeDasharray="2 6" /><ellipse cx={g.cx} cy={g.cy} rx={g.rx * 0.6} ry={g.ry * 0.6} strokeDasharray="1 8" /></>}
        </g>
        <text className="cota" x="12" y="16">TEMAS CON NOTICIAS {enLinea}/{lista.length} · 7 DÍAS</text>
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
          const etiqueta = c.detalle ?? ETIQUETA[c.estado];
          return (
            <g key={c.canal} className={`nodo ${c.estado}${sel === c.canal ? ' sel' : ''}`} transform={`translate(${r1(n.x - g.nw / 2)} ${r1(n.y - g.nh / 2)})`}
              role="button" tabIndex={0} aria-label={`${c.nombre}: ${etiqueta}`} aria-pressed={sel === c.canal}
              onClick={() => elegir(c.canal)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(c.canal); } }}>
              <polygon className="cuerpo" points={forma} stroke={COLOR[c.estado]} />
              <polygon className="bisel" points={bisel} />
              <rect className="luz" x="14" y="14" width="8" height="8" transform="rotate(45 18 18)" fill={COLOR[c.estado]} filter="url(#halo)" />
              <text className="nombre" x="31" y="23">{c.nombre}</text>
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
  const nodos: Conexion[] = TEMAS_NUCLEO.map((t, i) => {
    const n = e.temas.find((x) => x.tema === t)?.n ?? 0;
    return { canal: ORDEN[i], nombre: t, via: '', estado: n > 0 ? 'conectado' : 'apagado', cuenta: null, detalle: n === 1 ? '1 NOTICIA' : `${n} NOTICIAS`, eventos: 0 };
  });
  const temaSel = sel ? TEMAS_NUCLEO[ORDEN.indexOf(sel)] ?? null : null;
  const delTema = (x: { tema: string | null }) => !temaSel || (x.tema ?? 'General') === temaSel;
  const oficiales = e.novedades.items.filter((x) => x.tipo === 'oficial' && delTema(x)).slice(0, 6);
  const medios = e.novedades.items.filter((x) => x.tipo === 'medios' && delTema(x)).slice(0, 6);
  const noticia = (x: EstadoVivo['novedades']['items'][number]) => (
    <a key={x.id} className={`nov ${x.tipo === 'oficial' ? 'oficial' : 'medios'}`} href={x.url} target="_blank" rel="noopener noreferrer">
      <span>{x.titulo}</span><small>{x.tema ?? 'General'} · {dia.format(new Date(x.detectado))}</small>
    </a>
  );
  const totalBandeja = e.bandeja.afiliados + e.bandeja.piezas + e.bandeja.correos + e.bandeja.propuestas;
  const cifra = (rotulo: string, valor: string | number, barra: number | null, clase = '', pie = '') => (
    <div className={`kpi ${clase}`}><span>{rotulo}</span><b>{valor}</b>{barra !== null && <i className="barra-kpi"><i style={{ width: `${Math.max(0, Math.min(100, barra))}%` }} /></i>}{pie && <span className="pie">{pie}</span>}</div>
  );
  return (
    <div className="mc">
      <section className="a-kpi kpis" aria-label="Cifras clave">
        {cifra('Novedades · 24 h', e.novedades.h24, null, '', `${e.novedades.oficiales} oficiales en total`)}
        {cifra('Tema principal', e.temas[0]?.tema ?? '—', null, '', e.temas[0] ? `${e.temas[0].n} noticias en 7 días` : 'sin noticias leídas')}
        {cifra('En los medios', e.novedades.medios, null, '', 'titulares sin verificar')}
        {cifra('Programa 2026', MEDIDAS_PROGRAMA, null, '', `medidas en ${TEMAS.length} temas`)}
        {cifra('Próximo plazo', siguiente ? `${cuenta.d} d` : '—', null, '', siguiente ? siguiente.nombre : 'sin plazos')}
        {cifra('Miembros', k.personas, null, '', `+${k.altas7d} en 7 días`)}
        {cifra('Por decidir', totalBandeja, null, '', totalBandeja ? 'esperan a una persona' : 'nada pendiente')}
        {cifra('Última lectura', e.novedades.ultima ? hora.format(new Date(e.novedades.ultima)) : '—', null, '', e.novedades.ok === false ? 'no se pudo leer pp.es' : 'AG-02 · Observador')}
      </section>

      <div className="a-izq columna">
        <section className="panel"><div className="panel-cab"><h3>Noticias del partido</h3><span className="meta">{temaSel ?? 'pp.es'}</span></div>
          <div className="panel-cuerpo nov-col">
            {!oficiales.length && <p className="tenue">{temaSel ? 'Sin noticias de este tema.' : e.novedades.ok === false ? 'No se pudo leer pp.es en la última pasada.' : 'Sin datos: el Observador aún no ha leído.'}</p>}
            {oficiales.map(noticia)}
          </div></section>
        <section className="panel"><div className="panel-cab"><h3>Bandeja de decisiones</h3><span className="meta">{totalBandeja}</span></div>
          <div className="panel-cuerpo">
            <div className="tramos" role="img" aria-label={`Miembros ${e.bandeja.afiliados}, piezas ${e.bandeja.piezas}, correos ${e.bandeja.correos}, propuestas ${e.bandeja.propuestas}`}>
              {totalBandeja === 0 ? <i className="vacio" style={{ flex: 1 }} /> : <>
                {e.bandeja.afiliados > 0 && <i className="t1" style={{ flex: e.bandeja.afiliados }} />}
                {e.bandeja.piezas > 0 && <i className="t2" style={{ flex: e.bandeja.piezas }} />}
                {e.bandeja.correos > 0 && <i className="t3" style={{ flex: e.bandeja.correos }} />}
                {e.bandeja.propuestas > 0 && <i className="t4" style={{ flex: e.bandeja.propuestas }} />}
              </>}
            </div>
            <div className="tres-cifras cuatro">
              <Link href="/consola/afiliados"><b>{e.bandeja.afiliados}</b><span><i className="t1" />Miembros</span></Link>
              <Link href="/consola/estudio-viral"><b>{e.bandeja.piezas}</b><span><i className="t2" />Piezas</span></Link>
              <Link href="/consola/correo"><b>{e.bandeja.correos}</b><span><i className="t3" />Correos</span></Link>
              <Link href="/consola/voz"><b>{e.bandeja.propuestas}</b><span><i className="t4" />Propuestas</span></Link>
            </div>
          </div></section>
        <section className="panel"><div className="panel-cab"><h3>Embudo de la comunidad</h3><span className="meta">{e.bajas} bajas</span></div>
          <div className="panel-cuerpo pila">
            {e.embudo.map((x) => <div key={x.etapa} className="embudo-fila"><span>{x.etapa}</span><b>{x.n}</b><div className="medidor"><i style={{ width: `${(x.n / maxEmbudo) * 100}%` }} /></div></div>)}
          </div></section>
      </div>

      <section className="panel a-nucleo">
        <div className="panel-cab"><h3>Núcleo informativo</h3><span className={`meta ${senal && flujoVivo ? '' : 'c-caducada'}`} aria-live="polite">{aviso || (senal && flujoVivo ? '● EN VIVO · SSE' : senal ? '● RECONECTANDO' : '● SIN SEÑAL')}</span></div>
        <div className="panel-cuerpo sin nucleo-marco"><Nucleo conexiones={nodos} sel={sel} elegir={(c) => setSel(sel === c ? null : c)} modo={e.modo} ahora={e.ahora} /></div>
        <div className="detalle-nodo" aria-live="polite">
          {temaSel
            ? <span><b>{temaSel}</b> · las noticias de los lados muestran solo este tema. Toca otra vez para verlo todo.</span>
            : <span className="tenue">Toca un tema para filtrar las noticias. La orbe reacciona cuando el Observador lee una fuente o PEPE responde.</span>}
        </div>
      </section>

      <div className="a-der columna">
        <section className="panel"><div className="panel-cab"><h3>Lo más importante hoy</h3><span className="meta">{e.informe ? `IA · ${e.informe.modelo}` : 'IA'}</span></div>
          <div className="panel-cuerpo nov-col">
            {e.informe
              ? <>
                  {e.informe.puntos.map((x) => <a key={x.url} className="nov resumen" href={x.url} target="_blank" rel="noopener noreferrer"><span>{x.porque}</span><small>{x.titulo}</small></a>)}
                  <p className="tenue">Resumen hecho con IA sobre los titulares leídos el {dia.format(new Date(e.informe.creado))}. Sin verificar: abre cada enlace.</p>
                </>
              : <p className="tenue">{e.modeloListo ? (e.informeFallo ? 'El modelo no devolvió un resumen válido en el último intento. Se reintenta en una hora.' : 'El resumen se redacta en la próxima lectura con noticias.') : 'Sin modelo conectado: falta la clave del modelo en Vercel. Mientras tanto ves los titulares tal cual.'}</p>}
          </div></section>
        <section className="panel"><div className="panel-cab"><h3>En los medios</h3><span className="meta">sin verificar</span></div>
          <div className="panel-cuerpo nov-col">
            {!medios.length && <p className="tenue">Sin datos.</p>}
            {medios.slice(0, 4).map(noticia)}
          </div></section>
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


      <div className="a-pie par">
        <section className="panel">
          <div className="panel-cab"><h3>Programa 2026 por temas</h3><span className="meta"><Link href="/programa">Ver todo</Link></span></div>
          <div className="panel-cuerpo temas-rejilla">
            {TEMAS.map((t) => <Link key={t.id} href={`/programa#${t.id}`} className="tema-ficha"><b>{t.titulo}</b><span>{t.medidas.length} {t.medidas.length === 1 ? 'medida' : 'medidas'}</span></Link>)}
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
