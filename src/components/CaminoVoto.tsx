'use client';
// Camino para poder votar: una pregunta por pantalla y, al final, la ruta con su plazo y su fuente oficial.
// Las respuestas no salen del dispositivo: calcula el motor determinista de voto.ts y el servidor no guarda nada.
import { useEffect, useState } from 'react';
import { ELECCIONES, FUENTE_CENSO, FUENTE_MESA, FUENTE_VOTO, PAISES_ACUERDO, PAISES_HISPANOAMERICANOS, puedoVotar, situacionPlazo, type EntradaVoto } from '@/lib/voto';

type Paso = 'espanola' | 'ue' | 'pais' | 'residencia' | 'anos' | 'resultado';
interface PasoRuta { k: string; titulo: string; detalle: string; enlace?: { texto: string; url: string } }
const ORDEN: Paso[] = ['espanola', 'ue', 'pais', 'residencia', 'anos', 'resultado'];
const VACIO: EntradaVoto = { nacionalidadEspanola: false, pasaporteUE: false, pais: '', residenciaLegal: false, anosResidencia: 0 };
const fecha = (iso: string) => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' }).format(new Date(`${iso}T12:00:00Z`));
// Las fechas del motor llegan en ISO: aquí se escriben como las lee una persona.
const legible = (s: string) => s.replace(/\d{4}-\d{2}-\d{2}/g, (d) => fecha(d));
// Hispanoamérica y, además, todos los países con acuerdo de voto: nadie con derecho se queda en «otro país».
const PAISES = [...new Set([...PAISES_HISPANOAMERICANOS, ...Object.keys(PAISES_ACUERDO)])].sort((a, b) => a.localeCompare(b, 'es'));
const hoyMadrid = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date());
const MUNICIPALES = { si: 'Sí', si_con_tramite: 'Con un trámite', no: 'Todavía no' } as const;

export default function CaminoVoto() {
  const [paso, setPaso] = useState<Paso>('espanola');
  const [e, setE] = useState<EntradaVoto>(VACIO);
  // Solo se recuerdan, y solo en este dispositivo, las casillas de pasos hechos. Las respuestas no se guardan en ningún sitio.
  const [hechos, setHechos] = useState<Record<string, boolean>>({});
  useEffect(() => { try { setHechos(JSON.parse(localStorage.getItem('agora-camino') ?? '{}')); } catch { /* sin memoria local: la lista empieza vacía */ } }, []);
  const marcar = (k: string) => {
    const n = { ...hechos, [k]: !hechos[k] };
    setHechos(n);
    try { localStorage.setItem('agora-camino', JSON.stringify(n)); } catch { /* idem */ }
  };
  const ir = (cambio: Partial<EntradaVoto>, a: Paso) => { setE({ ...e, ...cambio }); setPaso(a); };
  const n = ORDEN.indexOf(paso);
  const r = paso === 'resultado' ? puedoVotar({ ...e, pais: e.pais === 'Otro' ? '' : e.pais }) : null;
  const sp = r ? situacionPlazo(r.plazo, hoyMadrid()) : null;
  const siNo = (si: () => void, no: () => void) => (
    <div className="linea respuestas"><button type="button" className="boton primario" onClick={si}>Sí</button><button type="button" className="boton" onClick={no}>No</button></div>
  );

  const ruta: PasoRuta[] = [];
  if (r?.tramite) {
    ruta.push({ k: 'tramite', titulo: r.tramite, detalle: `${r.plazo ? `Plazo: ${legible(r.plazo)}. ` : ''}Se hace en el portal oficial.`, enlace: { texto: 'Abrir el portal del INE', url: FUENTE_VOTO.url } });
    ruta.push({ k: 'justificante', titulo: 'Guarda el justificante de tu solicitud', detalle: 'Te servirá si hay que reclamar.' });
  }
  if (r && r.municipales !== 'no') {
    ruta.push({ k: 'censo', titulo: 'Comprueba que estás en el censo electoral', detalle: 'Se consulta en la Sede electrónica del INE con Cl@ve.', enlace: { texto: 'Abrir la consulta del censo', url: FUENTE_CENSO.url } });
    ruta.push({ k: 'mesa', titulo: 'Localiza tu mesa electoral', detalle: 'Convocadas las elecciones, la Oficina del Censo Electoral te envía a casa la tarjeta censal con tu sección, tu mesa, tu local y su dirección.', enlace: { texto: 'Ver cómo lo explica el INE', url: FUENTE_MESA.url } });
    ruta.push({ k: 'votar', titulo: `Vota el ${fecha(ELECCIONES.municipales)}`, detalle: `${r.autonomicas && ELECCIONES.autonomicas === ELECCIONES.municipales ? 'Elecciones municipales y autonómicas.' : 'Elecciones municipales.'} Tu voto es tuyo y secreto.` });
  }
  const llevas = ruta.filter((x) => hechos[x.k]).length;

  return (
    <div className="pila camino" aria-live="polite">
      {paso !== 'resultado' && <>
        <div className="progreso" role="progressbar" aria-valuenow={n + 1} aria-valuemin={1} aria-valuemax={5} aria-label="Preguntas"><i style={{ width: `${((n + 1) / 5) * 100}%` }} /></div>
        <p className="tenue mono">Pregunta {n + 1} de 5 · tus respuestas no se guardan</p>
      </>}

      {paso === 'espanola' && <><h2 className="pregunta">¿Tienes la nacionalidad española?</h2>{siNo(() => ir({ nacionalidadEspanola: true }, 'resultado'), () => ir({ nacionalidadEspanola: false }, 'ue'))}</>}
      {paso === 'ue' && <><h2 className="pregunta">¿Tienes pasaporte de un país de la Unión Europea?</h2>{siNo(() => ir({ pasaporteUE: true }, 'residencia'), () => ir({ pasaporteUE: false }, 'pais'))}</>}
      {paso === 'pais' && <>
        <h2 className="pregunta">¿De qué país es tu pasaporte?</h2>
        <label className="campo"><span>País</span>
          <select value={e.pais} onChange={(x) => setE({ ...e, pais: x.target.value })}>
            <option value="">Elige un país</option>
            {PAISES.map((p) => <option key={p} value={p}>{p}</option>)}
            <option value="Otro">Otro país</option>
          </select>
        </label>
        <div className="linea"><button type="button" className="boton primario" disabled={!e.pais} onClick={() => setPaso('residencia')}>Continuar</button></div>
      </>}
      {paso === 'residencia' && <><h2 className="pregunta">¿Tienes residencia legal en España?</h2>{siNo(() => ir({ residenciaLegal: true }, 'anos'), () => ir({ residenciaLegal: false }, 'resultado'))}</>}
      {paso === 'anos' && <>
        <h2 className="pregunta">¿Cuántos años llevas con residencia legal?</h2>
        <label className="campo"><span>Años completos</span><input type="number" inputMode="numeric" min={0} max={60} value={e.anosResidencia} onChange={(x) => setE({ ...e, anosResidencia: Math.max(0, Math.min(60, Number(x.target.value) || 0)) })} /></label>
        <div className="linea"><button type="button" className="boton primario" onClick={() => setPaso('resultado')}>Ver mi camino</button></div>
      </>}

      {r && <>
        <div className="tres-cifras">
          <div><span className="tenue">Municipales</span><b>{MUNICIPALES[r.municipales]}</b></div>
          <div><span className="tenue">Autonómicas</span><b>{r.autonomicas ? 'Sí' : 'No'}</b></div>
          <div><span className="tenue">Generales</span><b>{r.generales ? 'Sí' : 'No'}</b></div>
        </div>
        <p>{r.explicacion}</p>
        {ruta.length > 0 && <>
          <h2 className="pregunta">Tu ruta, paso a paso</h2>
          {sp?.estado === 'abierto' && <p className="nota">{sp.dias === 0 ? 'El plazo termina hoy.' : sp.dias === 1 ? 'Queda 1 día de plazo.' : `Quedan ${sp.dias} días de plazo.`}</p>}
          {sp?.estado === 'no_abierto' && sp.fecha && <p className="nota">El plazo se abre el {fecha(sp.fecha)}.</p>}
          {sp?.estado === 'cerrado' && sp.fecha && <p className="nota aviso">El plazo terminó el {fecha(sp.fecha)}. Mira en el portal oficial si queda alguna vía para estas elecciones.</p>}
          <div className="progreso" role="progressbar" aria-valuenow={llevas} aria-valuemin={0} aria-valuemax={ruta.length} aria-label="Pasos hechos"><i style={{ width: `${(llevas / ruta.length) * 100}%` }} /></div>
          <p className="tenue mono">Llevas {llevas} de {ruta.length} pasos · lo marcas tú y se queda en este dispositivo</p>
          {ruta.map((x, i) => (
            <div className="paso-ruta" key={x.k}>
              <label className="paso"><input type="checkbox" checked={!!hechos[x.k]} onChange={() => marcar(x.k)} /><span><span className="tenue mono">Paso {i + 1}</span><br /><b>{x.titulo}</b><br /><span className="tenue">{x.detalle}</span></span></label>
              {x.enlace && <a className="boton" href={x.enlace.url} target="_blank" rel="noopener noreferrer">{x.enlace.texto} ↗</a>}
            </div>
          ))}
        </>}
        {!r.tramite && r.camino && <p className="nota">{r.camino}</p>}
        <p className="tenue">Fuente: <a href={FUENTE_VOTO.url} target="_blank" rel="noopener noreferrer">{FUENTE_VOTO.titulo}</a>. Ágora te guía y te lleva al portal oficial; el trámite lo haces tú con tus datos.</p>
        <div className="linea"><a className="boton primario" href="#pepe">Preguntar a PEPE</a><button type="button" className="boton" onClick={() => { setE(VACIO); setPaso('espanola'); }}>Empezar de nuevo</button></div>
      </>}
    </div>
  );
}
