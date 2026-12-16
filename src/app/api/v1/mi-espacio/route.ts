// Lo que un miembro aprobado hace en su espacio: proponer, apoyar, retirar su propuesta y anotar su colegio electoral.
import { mismoOrigen, puedeVerPublico, sesion } from '@/lib/auth';
import { auditar, q, uno } from '@/lib/db';
import { json } from '@/lib/guardias';
import { AMBITOS, LIMITES, MAX_EN_REVISION, TEMA_NUEVO } from '@/lib/creadores';
import { TEMAS } from '@/lib/programa';
import { consienteParticipar, huellaApoyo, registrarParticipacion } from '@/lib/propuestas';

const INVISIBLES = /[\u200B-\u200F\u2028-\u202F\u2060-\u206F\uFEFF\u00AD]/g;
const limpio = (v: unknown, max: number) => String(v ?? '').replace(INVISIBLES, '').replace(/\s+/g, ' ').trim().slice(0, max);
const letras = (t: string) => (t.match(/[\p{L}\p{N}]/gu) ?? []).length;
const entero = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v > 0 && v < 2_147_483_647 ? v : null);

export async function POST(req: Request) {
  if (!mismoOrigen(req)) return json({ error: 'Origen no permitido.' }, 403);
  const s = await sesion();
  if (!s || !puedeVerPublico(s)) return json({ error: 'Sin sesión.' }, 401);
  const p = await uno<{ id: string; municipio: string | null }>(`SELECT id, municipio FROM personas WHERE email = $1 AND baja IS NULL AND estado = 'aprobado'`, [s.email]);
  if (!p) return json({ error: 'Necesitas un perfil de miembro aprobado por Dirección.' }, 403);
  const cuerpo: unknown = await req.json().catch(() => null);
  const c = (cuerpo && typeof cuerpo === 'object' ? cuerpo : {}) as Record<string, unknown>;

  // Proponer y apoyar revelan una opinión: hace falta el consentimiento expreso, que se puede dar en el mismo gesto.
  const participa = async (): Promise<boolean> => {
    if (await consienteParticipar(p.id)) return true;
    if (c.acepto !== true) return false;
    await registrarParticipacion(p.id);
    return true;
  };
  const SIN_CONSENTIMIENTO = 'Marca la casilla de consentimiento para participar.';

  if (c.accion === 'proponer') {
    const titulo = limpio(c.titulo, LIMITES.titulo[1]);
    const texto = String(c.texto ?? '').replace(INVISIBLES, '').trim().slice(0, LIMITES.texto[1]);
    const tema = String(c.tema ?? TEMA_NUEVO);
    const ambito = String(c.ambito ?? '');
    if (letras(titulo) < LIMITES.titulo[0]) return json({ error: `El título necesita al menos ${LIMITES.titulo[0]} letras.` }, 400);
    if (letras(texto) < LIMITES.texto[0]) return json({ error: `Cuenta la propuesta con al menos ${LIMITES.texto[0]} letras.` }, 400);
    if (tema !== TEMA_NUEVO && !TEMAS.some((t) => t.id === tema)) return json({ error: 'Ese tema no existe.' }, 400);
    if (!(AMBITOS as readonly string[]).includes(ambito)) return json({ error: 'Elige dónde se aplicaría.' }, 400);
    const espera = await uno<{ n: number }>(`SELECT count(*)::int AS n FROM propuestas WHERE persona_id = $1 AND estado = 'recibida'`, [p.id]);
    if ((espera?.n ?? 0) >= MAX_EN_REVISION) return json({ error: `Ya tienes ${MAX_EN_REVISION} propuestas esperando revisión. Cuando Dirección las revise podrás enviar más.` }, 429);
    if (!(await participa())) return json({ error: SIN_CONSENTIMIENTO }, 400);
    const r = await uno<{ id: number }>(`INSERT INTO propuestas (autor, titulo, texto, tema, ambito, municipio, persona_id) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [s.email, titulo, texto, tema === TEMA_NUEVO ? null : tema, ambito, p.municipio, p.id]);
    await auditar('persona', 'proponer', 'voz', { propuesta: r!.id });
    return json({ ok: true, propuesta_id: r!.id, estado: 'recibida' });
  }

  if (c.accion === 'apoyar') {
    const id = entero(c.propuesta_id);
    if (!id || !(await uno(`SELECT id FROM propuestas WHERE id = $1 AND estado = 'publicada'`, [id]))) return json({ error: 'Esa propuesta no está publicada.' }, 404);
    if (!(await participa())) return json({ error: SIN_CONSENTIMIENTO }, 400);
    const huella = huellaApoyo(id, p.id);
    // No se audita quién apoya qué: quedaría la lista de nombres que la huella evita.
    const quitado = await q(`DELETE FROM apoyos WHERE propuesta_id = $1 AND huella = $2 RETURNING huella`, [id, huella]);
    if (!quitado.length) await q(`INSERT INTO apoyos (propuesta_id, huella) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [id, huella]);
    const n = await uno<{ n: number }>('SELECT count(*)::int AS n FROM apoyos WHERE propuesta_id = $1', [id]);
    return json({ ok: true, apoyos: n?.n ?? 0, mio: !quitado.length });
  }

  if (c.accion === 'retirar') {
    const id = entero(c.propuesta_id);
    const r = id ? await q(`UPDATE propuestas SET estado = 'retirada' WHERE id = $1 AND persona_id = $2 AND estado IN ('recibida','publicada') RETURNING id`, [id, p.id]) : [];
    if (!r.length) return json({ error: 'No es una propuesta tuya que se pueda retirar.' }, 404);
    await q('DELETE FROM apoyos WHERE propuesta_id = $1', [id]);
    await auditar('persona', 'retirar', 'voz', { propuesta: id });
    return json({ ok: true, estado: 'retirada' });
  }

  if (c.accion === 'colegio') {
    const texto = limpio(c.texto, 160);
    await q('UPDATE personas SET colegio_electoral = $1 WHERE id = $2', [texto || null, p.id]);
    await auditar('persona', texto ? 'anotar-colegio' : 'borrar-colegio', 'comunidad', { persona: p.id });
    return json({ ok: true, colegio: texto || null });
  }

  return json({ error: 'Acción desconocida.' }, 400);
}
