'use client';
// Una propuesta en el panel de Dirección: publicar, descartar con motivo, clasificar y borrar.
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AMBITOS, TEMA_NUEVO } from '@/lib/creadores';

interface P { deMiembro: boolean; publicable: boolean; id: number; titulo: string | null; texto: string; tema: string | null; temaTitulo: string; ambito: string | null; municipio: string | null; estado: string; autor: string; apoyos: number; creada: string; nota: string | null }
const CHIP: Record<string, [string, string]> = { recibida: ['Por revisar', 'c-pendiente'], publicada: ['Publicada', 'c-conectado'], descartada: ['Descartada', 'c-caducada'], retirada: ['Retirada por su autor', 'c-apagado'], escalada: ['Escalada', 'c-pendiente'], resuelta: ['Resuelta', 'c-apagado'] };

export default function FichaPropuesta({ p, temas }: { p: P; temas: { id: string; titulo: string }[] }) {
  const router = useRouter();
  const [modo, setModo] = useState<'ver' | 'editar' | 'descartar' | 'borrar'>('ver');
  const [f, setF] = useState({ titulo: p.titulo ?? '', tema: p.tema ?? TEMA_NUEVO, ambito: p.ambito ?? '' });
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  async function op(codigo: string, carga: Record<string, unknown>) {
    setOcupado(true); setError(null);
    try {
      const r = await fetch(`/api/v1/operaciones/${codigo}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ propuesta_id: p.id, ...carga }) });
      const j = await r.json();
      if (!r.ok) setError(j.error ?? 'No se ha podido completar.'); else { setModo('ver'); router.refresh(); }
    } catch { setError('No hay conexión con el servidor.'); } finally { setOcupado(false); }
  }
  const [txt, cls] = CHIP[p.estado] ?? [p.estado, 'c-apagado'];
  const decidible = p.estado === 'recibida' || p.estado === 'publicada' || p.estado === 'descartada';
  return (
    <div className="tarjeta">
      <div className="linea" style={{ justifyContent: 'space-between' }}><h2>{p.titulo ?? 'Sin título'}</h2><span className={`chip ${cls}`}>{txt}</span></div>
      <p>{p.texto}</p>
      <span className="tenue">{p.temaTitulo} · {p.ambito ?? 'sin ámbito'}{p.municipio ? ` · ${p.municipio}` : ''} · {p.apoyos} {p.apoyos === 1 ? 'apoyo' : 'apoyos'} · {p.creada}</span>
      <span className="tenue">Autor: <span className="mono">{p.autor}</span>{p.nota ? ` · Motivo: ${p.nota}` : ''}</span>
      {modo === 'editar' && <div className="dos">
        {!p.deMiembro && p.estado !== 'publicada' && <label>Título<input value={f.titulo} maxLength={120} onChange={(e) => setF({ ...f, titulo: e.target.value })} /></label>}
        <label>Tema<select value={f.tema} onChange={(e) => setF({ ...f, tema: e.target.value })}>{temas.map((t) => <option key={t.id} value={t.id}>{t.titulo}</option>)}<option value={TEMA_NUEVO}>Tema nuevo</option></select></label>
        <label>Ámbito<select value={f.ambito} onChange={(e) => setF({ ...f, ambito: e.target.value })}><option value="">Sin ámbito</option>{AMBITOS.map((a) => <option key={a}>{a}</option>)}</select></label>
      </div>}
      {!p.publicable && <p className="nota">Llegó por PEPE o por WhatsApp: es buzón y no se publica, porque su autor no ha dado el consentimiento de participación. Si merece la pena, pídele que la cree en Creadores de propuestas.</p>}
      {modo === 'editar' && (p.deMiembro || p.estado === 'publicada') && <p className="nota">El título y el texto son de quien los escribió: aquí solo se cambian el tema y el ámbito.</p>}
      {modo === 'descartar' && <label>Motivo (lo verá quien la propuso)<input value={motivo} maxLength={300} onChange={(e) => setMotivo(e.target.value)} /></label>}
      {error && <p className="nota error" role="alert">{error}</p>}
      <div className="linea">
        {modo === 'ver' && <>
          {decidible && p.publicable && p.estado !== 'publicada' && <button className="boton primario" disabled={ocupado} onClick={() => op('13.02', { decision: 'publicar' })}>Publicar</button>}
          {decidible && p.estado !== 'descartada' && <button className="boton" disabled={ocupado} onClick={() => setModo('descartar')}>{p.estado === 'publicada' ? 'Retirar de publicadas' : 'Descartar'}</button>}
          <button className="boton" disabled={ocupado} onClick={() => setModo('editar')}>Clasificar</button>
          <button className="boton peligro" disabled={ocupado} onClick={() => setModo('borrar')}>Borrar</button>
        </>}
        {modo === 'editar' && <><button className="boton primario" disabled={ocupado} onClick={() => op('13.03', !p.deMiembro && p.estado !== 'publicada' ? f : { tema: f.tema, ambito: f.ambito })}>Guardar</button><button className="boton" onClick={() => setModo('ver')}>Cancelar</button></>}
        {modo === 'descartar' && <><button className="boton peligro" disabled={ocupado} onClick={() => op('13.02', { decision: 'descartar', motivo })}>Confirmar</button><button className="boton" onClick={() => setModo('ver')}>Cancelar</button></>}
        {modo === 'borrar' && <><button className="boton peligro" disabled={ocupado} onClick={() => op('13.04', {})}>Sí, borrar para siempre</button><button className="boton" onClick={() => setModo('ver')}>Cancelar</button></>}
      </div>
    </div>
  );
}
