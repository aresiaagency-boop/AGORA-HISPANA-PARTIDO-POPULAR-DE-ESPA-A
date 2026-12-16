'use client';
// Apoyar una propuesta publicada, o retirar el apoyo. La primera vez pide el consentimiento expreso.
import { useState } from 'react';
import { useRouter } from 'next/navigation';

async function llamar(carga: Record<string, unknown>) {
  const r = await fetch('/api/v1/mi-espacio', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(carga) });
  return { ok: r.ok, j: await r.json().catch(() => ({})) };
}

export default function ApoyoBoton({ id, mio, consiente, consentimiento }: { id: number; mio: boolean; consiente: boolean; consentimiento: string }) {
  const router = useRouter();
  const [pide, setPide] = useState(false);
  const [acepto, setAcepto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  async function apoyar() {
    if (!consiente && !acepto) { setPide(true); return; }
    setOcupado(true); setError(null);
    const { ok, j } = await llamar({ accion: 'apoyar', propuesta_id: id, acepto }).catch(() => ({ ok: false, j: { error: 'No hay conexión con el servidor.' } }));
    setOcupado(false);
    if (!ok) setError(j.error ?? 'No se ha podido registrar.'); else { setPide(false); router.refresh(); }
  }
  return (
    <div className="pila apoyo">
      {pide && !consiente && <label className="marca-casilla"><input type="checkbox" checked={acepto} onChange={(x) => setAcepto(x.target.checked)} /><span>{consentimiento}</span></label>}
      <div className="linea"><button type="button" className={`boton ${mio ? '' : 'primario'}`} aria-pressed={mio} disabled={ocupado || (pide && !consiente && !acepto)} onClick={apoyar}>{mio ? 'Apoyada ✓ · quitar mi apoyo' : pide && !consiente ? 'Confirmar mi apoyo' : 'Apoyar'}</button></div>
      {error && <p className="nota error" role="alert">{error}</p>}
    </div>
  );
}

export function BotonRetirar({ id }: { id: number }) {
  const router = useRouter();
  const [seguro, setSeguro] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function retirar() {
    const { ok, j } = await llamar({ accion: 'retirar', propuesta_id: id }).catch(() => ({ ok: false, j: { error: 'No hay conexión con el servidor.' } }));
    if (!ok) setError(j.error ?? 'No se ha podido retirar.'); else router.refresh();
  }
  return (
    <div className="linea">
      {!seguro ? <button type="button" className="boton" onClick={() => setSeguro(true)}>Retirar</button>
        : <><button type="button" className="boton peligro" onClick={retirar}>Sí, retirarla</button><button type="button" className="boton" onClick={() => setSeguro(false)}>No</button></>}
      {error && <span className="nota error" role="alert">{error}</span>}
    </div>
  );
}
