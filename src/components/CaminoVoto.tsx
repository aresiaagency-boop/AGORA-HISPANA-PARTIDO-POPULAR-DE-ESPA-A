'use client';
// Camino para poder votar: una pregunta por pantalla y, al final, la ruta con su plazo y su fuente oficial.
// Nada sale del dispositivo ni se guarda en él: calcula el motor determinista de voto.ts y todo vive en memoria.
import { useEffect, useRef, useState } from 'react';
import { ELECCIONES, FUENTE_CENSO, FUENTE_MESA, FUENTE_VOTO, PAISES_VOTO, fechaLarga, fechasLegibles, puedoVotar, situacionPlazo, type EntradaVoto } from '@/lib/voto';

type Paso = 'espanola' | 'ue' | 'pais' | 'residencia' | 'anos' | 'resultado';
interface PasoRuta { k: string; titulo: string; detalle: string; enlace?: { texto: string; url: string } }
const VACIO: EntradaVoto = { nacionalidadEspanola: false, pasaporteUE: false, pais: '', residenciaLegal: false, anosResidencia: 0 };
const hoyMadrid = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date());
const MUNICIPALES = { si: 'Sí', si_con_tramite: 'Con un trámite', no: 'Todavía no' } as const;

export default function CaminoVoto() {
  // La pila guarda las preguntas ya hechas: permite volver a la anterior.
  const [pila, setPila] = useState<Paso[]>(['espanola']);
  const [e, setE] = useState<EntradaVoto>(VACIO);
  const [anos, setAnos] = useState('');
  // Las casillas de pasos hechos viven solo en memoria: guardarlas en el dispositivo dejaría rastro de la situación de la persona.
  const [hechos, setHechos] = useState<Record<string, boolean>>({});
  const titulo = useRef<HTMLHeadingElement>(null);
  const quieto = useRef(false);
  const primera = useRef(true);
  const paso = pila[pila.length - 1];

  // Al cambiar de pantalla el foco va al nuevo título: teclado y lector de pantalla siguen el camino.
  useEffect(() => { if (primera.current) { primera.current = false; return; } titulo.current?.focus(); }, [paso]);

  // Un doble toque no debe contestar también la pregunta siguiente, que aparece en el mismo sitio.
  const libre = () => { if (quieto.current) return false; quieto.current = true; setTimeout(() => { quieto.current = false; }, 400); return true; };
  const avanzar = (cambio: Partial<EntradaVoto>, a: Paso) => { if (!libre()) return; setE((x) => ({ ...x, ...cambio })); setPila((p) => [...p, a]); };
  const atras = () => { if (libre()) setPila((p) => (p.length > 1 ? p.slice(0, -1) : p)); };
  const reiniciar = () => { if (!libre()) return; setE(VACIO); setAnos(''); setHechos({}); setPila(['espanola']); };
  const anosOk = /^\d{1,2}$/.test(anos.trim());

  const r = paso === 'resultado' ? puedoVotar({ ...e, pais: e.pais === 'Otro' ? '' : e.pais }) : null;
  const sp = r ? situacionPlazo(r.plazo, hoyMadrid()) : null;
  const cerrado = sp?.estado === 'cerrado';

  const ruta: PasoRuta[] = [];
  if (r?.tramite && !cerrado) {
    ruta.push({ k: 'tramite', titulo: r.tramite, detalle: `${r.plazo ? `Plazo: ${fechasLegibles(r.plazo)}. ` : ''}Se hace en el portal oficial.`, enlace: { texto: 'Abrir el portal del INE', url: FUENTE_VOTO.url } });
    ruta.push({ k: 'justificante', titulo: 'Guarda el justificante de tu solicitud', detalle: 'Te servirá si hay que reclamar.' });
  }
  if (r && r.municipales !== 'no') {
    ruta.push({ k: 'censo', titulo: 'Comprueba que estás en el censo electoral', detalle: 'Se consulta en la Sede electrónica del INE con Cl@ve.', enlace: { texto: 'Abrir la consulta del censo', url: FUENTE_CENSO.url } });
    ruta.push({ k: 'mesa', titulo: 'Localiza tu mesa electoral', detalle: 'Convocadas las elecciones, la Oficina del Censo Electoral te envía a casa la tarjeta censal con tu sección, tu mesa, tu local y su dirección.', enlace: { texto: 'Ver cómo lo explica el INE', url: FUENTE_MESA.url } });
    ruta.push({ k: 'votar', titulo: `Vota el ${fechaLarga(ELECCIONES.municipales)}`, detalle: `${r.autonomicas && ELECCIONES.autonomicas === ELECCIONES.municipales ? 'Elecciones municipales y autonómicas.' : 'Elecciones municipales.'} Tu voto es tuyo y secreto.` });
  }
  const llevas = ruta.filter((x) => hechos[x.k]).length;

  const tit = (t: string) => <h4 ref={titulo} tabIndex={-1} className="pregunta">{t}</h4>;
  const siNo = (si: () => void, no: () => void) => (
    <div className="linea respuestas"><button type="button" className="boton primario" onClick={si}>Sí</button><button type="button" className="boton" onClick={no}>No</button></div>
  );

  return (
    <div className="pila camino">
      {paso !== 'resultado' && <>
        <div className="progreso" role="progressbar" aria-valuenow={pila.length} aria-valuemin={0} aria-valuemax={5} aria-label="Preguntas"><i style={{ width: `${(pila.length / 5) * 100}%` }} /></div>
        <p className="tenue mono">Pregunta {pila.length} · tus respuestas no se guardan</p>
      </>}

      {paso === 'espanola' && <>{tit('¿Tienes la nacionalidad española?')}{siNo(() => avanzar({ nacionalidadEspanola: true }, 'resultado'), () => avanzar({ nacionalidadEspanola: false }, 'ue'))}</>}
      {paso === 'ue' && <>{tit('¿Tienes pasaporte de un país de la Unión Europea?')}{siNo(() => avanzar({ pasaporteUE: true }, 'resultado'), () => avanzar({ pasaporteUE: false }, 'pais'))}</>}
      {paso === 'pais' && <>
        {tit('¿De qué país es tu pasaporte?')}
        <label className="campo"><span>País</span>
          <select value={e.pais} onChange={(x) => setE({ ...e, pais: x.target.value })}>
            <option value="">Elige un país</option>
            {PAISES_VOTO.map((p) => <option key={p} value={p}>{p}</option>)}
            <option value="Otro">Otro país</option>
          </select>
        </label>
        <div className="linea"><button type="button" className="boton primario" disabled={!e.pais} onClick={() => avanzar({}, 'residencia')}>Continuar</button></div>
      </>}
      {paso === 'residencia' && <>{tit('¿Tienes residencia legal en España?')}{siNo(() => avanzar({ residenciaLegal: true }, 'anos'), () => avanzar({ residenciaLegal: false }, 'resultado'))}</>}
      {paso === 'anos' && <form className="pila" onSubmit={(x) => { x.preventDefault(); if (anosOk) avanzar({ anosResidencia: Number(anos.trim()) }, 'resultado'); }}>
        {tit('¿Cuántos años llevas con residencia legal?')}
        {/* Se deja escribir lo que sea y se avisa: recortar «4,9» en silencio lo convertía en 49. */}
        <label className="campo"><span>Años completos</span><input type="text" inputMode="numeric" autoComplete="off" maxLength={4} value={anos} aria-invalid={anos !== '' && !anosOk} onChange={(x) => setAnos(x.target.value)} /></label>
        {anos !== '' && !anosOk && <p className="nota aviso" role="alert">Escribe solo el número de años completos, sin comas ni letras.</p>}
        <div className="linea"><button className="boton primario" disabled={!anosOk}>Ver mi camino</button></div>
      </form>}
      {paso !== 'resultado' && pila.length > 1 && <div className="linea"><button type="button" className="boton" onClick={atras}>← Pregunta anterior</button></div>}

      {r && <>
        {tit('Tu resultado')}
        <div className="tres-cifras">
          <div><span className="tenue">Municipales</span><b>{cerrado && r.municipales === 'si_con_tramite' ? 'Plazo cerrado' : MUNICIPALES[r.municipales]}</b></div>
          <div><span className="tenue">Autonómicas</span><b>{r.autonomicas ? 'Sí' : 'No'}</b></div>
          <div><span className="tenue">Generales</span><b>{r.generales ? 'Sí' : 'No'}</b></div>
        </div>
        <p>{r.explicacion}</p>
        {sp?.estado === 'abierto' && <p className="nota">{sp.dias === 0 ? 'El plazo termina hoy.' : sp.dias === 1 ? 'Queda 1 día de plazo.' : `Quedan ${sp.dias} días de plazo.`}</p>}
        {sp?.estado === 'no_abierto' && sp.fecha && <p className="nota">El plazo se abre el {fechaLarga(sp.fecha)}.</p>}
        {cerrado && sp?.fecha && <>
          <p className="nota aviso">El plazo para este trámite terminó el {fechaLarga(sp.fecha)}. Si lo hiciste a tiempo, sigue los pasos de abajo. Si no, mira en el portal oficial qué opciones quedan.</p>
          <div className="linea"><a className="boton" href={FUENTE_VOTO.url} target="_blank" rel="noopener noreferrer">Abrir el portal del INE ↗</a></div>
        </>}
        {r.camino && !cerrado && <p className="nota">{r.camino}</p>}
        {ruta.length > 0 && <>
          <h4 className="pregunta">{cerrado ? 'Si lo pediste a tiempo' : 'Tu ruta, paso a paso'}</h4>
          <div className="progreso" role="progressbar" aria-valuenow={llevas} aria-valuemin={0} aria-valuemax={ruta.length} aria-label="Pasos hechos"><i style={{ width: `${(llevas / ruta.length) * 100}%` }} /></div>
          <p className="tenue mono">Llevas {llevas} de {ruta.length} pasos · las casillas son para esta visita, no se guardan</p>
          {ruta.map((x, i) => (
            <div className="paso-ruta" key={x.k}>
              <label className="paso"><input type="checkbox" checked={!!hechos[x.k]} onChange={() => setHechos({ ...hechos, [x.k]: !hechos[x.k] })} /><span><span className="tenue mono">Paso {i + 1}</span><br /><b>{x.titulo}</b><br /><span className="tenue">{x.detalle}</span></span></label>
              {x.enlace && <a className="boton" href={x.enlace.url} target="_blank" rel="noopener noreferrer">{x.enlace.texto} ↗</a>}
            </div>
          ))}
        </>}
        <p className="tenue fuente">Fuente: <a href={FUENTE_VOTO.url} target="_blank" rel="noopener noreferrer">{FUENTE_VOTO.titulo}</a></p>
        <p className="tenue">Ágora te guía y te lleva al portal oficial; el trámite lo haces tú con tus datos.</p>
        <div className="linea"><a className="boton primario" href="#pepe">Preguntar a PEPE</a><button type="button" className="boton" onClick={atras}>← Cambiar la última respuesta</button><button type="button" className="boton" onClick={reiniciar}>Empezar de nuevo</button></div>
      </>}
    </div>
  );
}
