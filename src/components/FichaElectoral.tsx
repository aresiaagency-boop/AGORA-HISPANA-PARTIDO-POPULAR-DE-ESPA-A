'use client';
// Ficha electoral del miembro: dónde comprobar su inscripción y, si quiere, su mesa y colegio, que anota ella misma.
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FUENTE_CENSO, FUENTE_MESA } from '@/lib/voto';

export default function FichaElectoral({ municipio, colegio }: { municipio: string | null; colegio: string | null }) {
  const router = useRouter();
  const [texto, setTexto] = useState(colegio ?? '');
  const [estado, setEstado] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  async function guardar(valor: string) {
    setOcupado(true); setEstado(null);
    try {
      const r = await fetch('/api/v1/mi-espacio', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ accion: 'colegio', texto: valor }) });
      const j = await r.json();
      if (!r.ok) setEstado(j.error ?? 'No se ha podido guardar.'); else { setTexto(j.colegio ?? ''); setEstado(j.colegio ? 'Guardado.' : 'Borrado.'); router.refresh(); }
    } catch { setEstado('No hay conexión con el servidor.'); } finally { setOcupado(false); }
  }
  const ayuntamiento = municipio && !/^otro/i.test(municipio) ? `el Ayuntamiento de ${municipio}` : 'tu ayuntamiento';
  return (
    <div className="pila">
      <div className="tarjeta-dato"><span className="tenue">Tu municipio</span><b>{municipio ?? 'Sin indicar'}</b></div>
      <div className="tarjeta-dato"><span className="tenue">Dónde comprobar o pedir tu inscripción en el censo</span>
        <span>En la Sede electrónica del INE, con Cl@ve, o en {ayuntamiento}.</span>
        <div className="linea"><a className="boton" href={FUENTE_CENSO.url} target="_blank" rel="noopener noreferrer">Abrir la consulta del censo ↗</a></div>
      </div>
      <form className="tarjeta-dato" onSubmit={(e) => { e.preventDefault(); guardar(texto); }}>
        <label className="campo"><span>Tu mesa y colegio electoral (opcional)</span>
          <input value={texto} maxLength={160} onChange={(x) => setTexto(x.target.value)} placeholder="Como viene en tu tarjeta censal: sección, mesa y local" />
        </label>
        <span className="tenue">Te llega en la tarjeta censal cuando se convocan las elecciones. Lo copias tú. Dirección lo ve y puede corregirlo, y tú lo puedes borrar cuando quieras; con la baja se borra. <a href={FUENTE_MESA.url} target="_blank" rel="noopener noreferrer">Cómo lo explica el INE</a></span>
        <div className="linea"><button className="boton primario" disabled={ocupado || texto.trim() === (colegio ?? '')}>Guardar</button>{colegio && <button type="button" className="boton" disabled={ocupado} onClick={() => guardar('')}>Borrar</button>}{estado && <span className="tenue" role="status">{estado}</span>}</div>
      </form>
    </div>
  );
}
