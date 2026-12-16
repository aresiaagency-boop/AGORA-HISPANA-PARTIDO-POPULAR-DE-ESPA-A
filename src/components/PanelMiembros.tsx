'use client';
// Lista de miembros con buscador y filtro por estado. Solo filtra lo que el servidor ya ha entregado a Dirección.
import { useState } from 'react';
import FichaAfiliado, { type P } from './FichaAfiliado';

const ESTADOS: [string, string][] = [['todos', 'Todos'], ['pendiente', 'Esperan aprobación'], ['aprobado', 'Aprobados'], ['rechazado', 'Rechazados'], ['baja', 'De baja']];
const plano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export default function PanelMiembros({ miembros }: { miembros: P[] }) {
  const [texto, setTexto] = useState('');
  const [estado, setEstado] = useState('todos');
  const t = plano(texto.trim());
  const vistos = miembros.filter((m) => {
    if (estado === 'baja' ? !m.baja : estado !== 'todos' && (m.baja || m.estado !== estado)) return false;
    return !t || plano(`${m.nombre} ${m.email} ${m.municipio ?? ''} ${m.pais_origen ?? ''} ${(m.intereses ?? []).join(' ')}`).includes(t);
  });
  return (
    <div className="pila">
      <div className="dos">
        <label>Buscar por nombre, correo, municipio, origen o interés<input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribe para filtrar" /></label>
        <label>Estado<select value={estado} onChange={(e) => setEstado(e.target.value)}>{ESTADOS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
      </div>
      <p className="tenue mono" role="status">{vistos.length} de {miembros.length}</p>
      {!vistos.length && <p className="tenue">Nadie coincide con ese filtro.</p>}
      {vistos.map((m) => <FichaAfiliado key={m.id} p={m} />)}
    </div>
  );
}
