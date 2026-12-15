'use client';
// Camino para poder votar: una pregunta por pantalla y, al final, la ruta con su plazo y su fuente oficial.
// Las respuestas no salen del dispositivo: calcula el motor determinista de voto.ts y el servidor no guarda nada.
import { useEffect, useState } from 'react';
import { ELECCIONES, FUENTE_VOTO, PAISES_HISPANOAMERICANOS, puedoVotar, type EntradaVoto } from '@/lib/voto';

type Paso = 'espanola' | 'ue' | 'pais' | 'residencia' | 'anos' | 'resultado';
const ORDEN: Paso[] = ['espanola', 'ue', 'pais', 'residencia', 'anos', 'resultado'];
const VACIO: EntradaVoto = { nacionalidadEspanola: false, pasaporteUE: false, pais: '', residenciaLegal: false, anosResidencia: 0 };
const fecha = (iso: string) => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' }).format(new Date(`${iso}T12:00:00Z`));
const legible = (s: string) => s.replace(/\d{4}-\d{2}-\d{2}/g, (d) => fecha(d));
const MUNICIPALES = { si: 'Sí', si_con_tramite: 'Con un trámite', no: 'Todavía no' } as const;

export default function CaminoVoto() {
  const [paso, setPaso] = useState<Paso>('espanola');
  const [e, setE] = useState<EntradaVoto>(VACIO);
  const [hechos, setHechos] = useState<Record<string, boolean>>({});
  useEffect(() => { try { setHechos(JSON.parse(localStorage.getItem('agora-camino') ?? '{}')); } catch { /* sin memoria local: la lista empieza vacía */ } }, []);
  const marcar = (k: string) => {
    const n = { ...hechos, [k]: !hechos[k] };
    setHechos(n);
    try { localStorage.setItem('agora-camino', JSON.stringify(n)); } catch { /* idem */ }
  };
  const ir = (cambio: Partial<EntradaVoto>, a: Paso) => { setE({ ...e, ...cambio }); setPaso(a); };
  const n = ORDEN.indexOf(paso);
  const r = paso === 'resultado' ? puedoVotar(e) : null;
  const siNo = (si: () => void, no: () => void) => (
    <div className="linea respuestas"><button type="button" className="boton primario" onClick={si}>Sí</button><button type="button" className="boton" onClick={no}>No</button></div>
  );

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
            {PAISES_HISPANOAMERICANOS.map((p) => <option key={p} value={p}>{p}</option>)}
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
        {r.tramite && <>
          <h2 className="pregunta">Tu ruta, paso a paso</h2>
          <label className="paso"><input type="checkbox" checked={!!hechos.tramite} onChange={() => marcar('tramite')} /><span><b>{r.tramite}</b><br /><span className="tenue">{r.plazo ? `Plazo: ${legible(r.plazo)}. ` : ''}Se hace en el portal oficial.</span></span></label>
          <label className="paso"><input type="checkbox" checked={!!hechos.justificante} onChange={() => marcar('justificante')} /><span><b>Guarda el justificante de tu solicitud</b><br /><span className="tenue">Te servirá si hay que reclamar.</span></span></label>
          <label className="paso"><input type="checkbox" checked={!!hechos.votar} onChange={() => marcar('votar')} /><span><b>Vota el {fecha(ELECCIONES.municipales)}</b><br /><span className="tenue">Elecciones municipales. Tu voto es tuyo y secreto.</span></span></label>
          <div className="linea"><a className="boton primario" href={FUENTE_VOTO.url} target="_blank" rel="noopener noreferrer">Abrir el portal oficial del INE</a><a className="boton" href="#pepe">Preguntar a PEPE</a></div>
        </>}
        {!r.tramite && r.camino && <p className="nota">{r.camino}</p>}
        <p className="tenue">Fuente: <a href={FUENTE_VOTO.url} target="_blank" rel="noopener noreferrer">{FUENTE_VOTO.titulo}</a>. Ágora te guía y te lleva al portal; el trámite lo haces tú con tus datos.</p>
        <div className="linea"><button type="button" className="boton" onClick={() => { setE(VACIO); setPaso('espanola'); }}>Empezar de nuevo</button></div>
      </>}
    </div>
  );
}
