'use client';
// Creador de propuestas: de una frase a una propuesta con forma. PEPE guía con reglas fijas y relaciona la idea
// con los temas del programa en el propio dispositivo: nada se envía hasta que la persona pulsa «Enviar a Dirección».
import { useMemo, useRef, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AMBITOS, LIMITES, PREGUNTAS, TEMA_NUEVO, relacionar } from '@/lib/creadores';
import { TEMAS } from '@/lib/programa';

type Paso = 'idea' | 'forma' | 'enviada';

export default function Creador({ municipio, consiente, consentimiento }: { municipio: string | null; consiente: boolean; consentimiento: string }) {
  const router = useRouter();
  const [paso, setPaso] = useState<Paso>('idea');
  const [idea, setIdea] = useState('');
  const [f, setF] = useState({ titulo: '', texto: '', tema: TEMA_NUEVO, ambito: AMBITOS[0] as string });
  const [acepto, setAcepto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);
  const primera = useRef(true);
  useEffect(() => { if (primera.current) { primera.current = false; return; } titulo.current?.focus(); }, [paso]);

  const relaciones = useMemo(() => (idea.trim().length >= 12 ? relacionar(idea) : []), [idea]);
  const lista = idea.trim().length >= 12;

  const darForma = () => { setF({ titulo: f.titulo, texto: f.texto || idea.trim(), tema: relaciones[0]?.tema.id ?? TEMA_NUEVO, ambito: f.ambito }); setError(null); setPaso('forma'); };
  async function enviar(ev: React.FormEvent) {
    ev.preventDefault(); setOcupado(true); setError(null);
    try {
      const r = await fetch('/api/v1/mi-espacio', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ accion: 'proponer', ...f, acepto }) });
      const j = await r.json();
      if (!r.ok) setError(j.error ?? 'No se ha podido enviar.'); else { setPaso('enviada'); router.refresh(); }
    } catch { setError('No hay conexión con el servidor.'); } finally { setOcupado(false); }
  }
  const otra = () => { setIdea(''); setF({ titulo: '', texto: '', tema: TEMA_NUEVO, ambito: AMBITOS[0] }); setPaso('idea'); };

  return (
    <div className="pila creador">
      {paso === 'idea' && <>
        <h4 ref={titulo} tabIndex={-1} className="pregunta">Cuéntalo en una frase</h4>
        <label className="campo"><span>Tu idea, con tus palabras</span>
          <textarea className="escribir" rows={3} maxLength={300} value={idea} onChange={(x) => setIdea(x.target.value)} placeholder="Por ejemplo: el alquiler en mi barrio se lleva medio sueldo" />
        </label>
        <p className="tenue mono">Paso 1 de 2 · mientras escribes, nada se envía</p>
        {lista && <div className="pila guia" aria-live="polite">
          <p className="nota"><b>Guía de PEPE.</b> Relaciono tus palabras con los temas del programa 2026 mediante reglas fijas, sin modelo de IA.</p>
          {relaciones.length === 0 && <p>No encuentro un tema del programa que encaje. Puede ser un <b>tema nuevo</b>, y también cuenta: sigue adelante.</p>}
          {relaciones.map((r) => (
            <div key={r.tema.id} className="hilo">
              <b>{r.tema.titulo}</b> <span className="tenue">· {r.tema.medidas.length} {r.tema.medidas.length === 1 ? 'medida' : 'medidas'} en el programa</span>
              {r.entero
                ? <p className="tenue">Este tema se lee entero, con todas sus medidas.</p>
                : r.medidas.length > 0 && <><span className="tenue">{r.coinciden ? 'Medidas del programa que usan tus mismas palabras:' : 'Así empieza este tema en el programa:'}</span><ul className="medidas">{r.medidas.map(([n, t]) => <li key={String(n)}><span className="mono">Medida {n}</span><span>{t}</span></li>)}</ul></>}
              <a className="boton" href={`/programa#${r.tema.id}`} target="_blank" rel="noopener noreferrer">Ver el tema entero ↗</a>
            </div>
          ))}
          <div className="pila">
            <b>Para darle forma, piensa en esto:</b>
            <ol className="preguntas">{PREGUNTAS.map((x) => <li key={x}>{x}</li>)}</ol>
          </div>
        </div>}
        <div className="linea"><button type="button" className="boton primario" disabled={!lista} onClick={darForma}>Darle forma</button></div>
      </>}

      {paso === 'forma' && <form className="pila" onSubmit={enviar}>
        <h4 ref={titulo} tabIndex={-1} className="pregunta">Dale forma</h4>
        <label className="campo"><span>Título ({LIMITES.titulo[0]}–{LIMITES.titulo[1]} letras)</span><input value={f.titulo} maxLength={LIMITES.titulo[1]} onChange={(x) => setF({ ...f, titulo: x.target.value })} placeholder="Qué pides, en una línea" /></label>
        <label className="campo"><span>Tu propuesta: el problema y lo que habría que hacer</span><textarea className="escribir" rows={6} maxLength={LIMITES.texto[1]} value={f.texto} onChange={(x) => setF({ ...f, texto: x.target.value })} /></label>
        <div className="dos">
          <label className="campo"><span>Tema</span>
            <select value={f.tema} onChange={(x) => setF({ ...f, tema: x.target.value })}>
              {TEMAS.map((t) => <option key={t.id} value={t.id}>{t.titulo}</option>)}
              <option value={TEMA_NUEVO}>Tema nuevo</option>
            </select>
          </label>
          <label className="campo"><span>Dónde se aplicaría</span>
            <select value={f.ambito} onChange={(x) => setF({ ...f, ambito: x.target.value })}>{AMBITOS.map((a) => <option key={a} value={a}>{a === 'Mi municipio' && municipio ? `Mi municipio (${municipio})` : a}</option>)}</select>
          </label>
        </div>
        {!consiente && <label className="marca-casilla"><input type="checkbox" checked={acepto} onChange={(x) => setAcepto(x.target.checked)} /><span>{consentimiento}</span></label>}
        <p className="tenue">La leerá Dirección antes de publicarla. Si se publica, los demás miembros la verán sin tu nombre.</p>
        {error && <p className="nota error" role="alert">{error}</p>}
        <div className="linea"><button className="boton primario" disabled={ocupado || (!consiente && !acepto)}>{ocupado ? 'Enviando…' : 'Enviar a Dirección'}</button><button type="button" className="boton" onClick={() => setPaso('idea')}>← Volver a la idea</button></div>
        <p className="tenue mono">Paso 2 de 2</p>
      </form>}

      {paso === 'enviada' && <>
        <h4 ref={titulo} tabIndex={-1} className="pregunta">Recibida</h4>
        <p>Dirección la revisa antes de publicarla. La tienes en «Tus propuestas», con su estado.</p>
        <div className="linea"><button type="button" className="boton" onClick={otra}>Crear otra</button></div>
      </>}
    </div>
  );
}
