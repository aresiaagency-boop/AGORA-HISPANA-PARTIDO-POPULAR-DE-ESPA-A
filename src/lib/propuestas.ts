// Propuestas de la comunidad y sus apoyos. De un apoyo se guarda una huella que impide contarlo dos veces,
// no quién lo dio: Dirección ve recuentos, nunca una lista de nombres junto a lo que cada uno apoya.
import { createHmac } from 'node:crypto';
import { q, uno } from './db';
import { authLista, rolDe, sha256 } from './auth';
import { TEMAS } from './programa';
import { FINALIDADES, VERSION_TEXTOS } from './textos';

// La huella depende de AUTH_SECRET: si esa variable cambia, las huellas antiguas dejan de reconocerse. Sin secreto no se calcula ninguna.
export function huellaApoyo(propuestaId: number, personaId: string): string {
  if (!authLista()) throw new Error('Falta AUTH_SECRET: sin él no se registran apoyos.');
  return createHmac('sha256', process.env.AUTH_SECRET ?? '').update(`apoyo:${propuestaId}:${personaId}`).digest('base64url').slice(0, 32);
}

/** Se puede publicar lo que escribió un miembro con su consentimiento, el equipo o la semilla. Lo que llega por PEPE o WhatsApp es buzón: no se publica. */
export function publicable(pr: Record<string, unknown>): boolean {
  const autor = String(pr.autor ?? '');
  return !!pr.persona_id || autor === 'semilla' || (autor.includes('@') && rolDe(autor) !== 'persona');
}

export async function consienteParticipar(personaId: string): Promise<boolean> {
  const c = await uno<{ otorgado: boolean }>(`SELECT otorgado FROM consentimientos WHERE persona_id = $1 AND finalidad = 'participacion' ORDER BY id DESC LIMIT 1`, [personaId]);
  return !!c?.otorgado;
}
export async function registrarParticipacion(personaId: string): Promise<void> {
  await q(`INSERT INTO consentimientos (persona_id, finalidad, otorgado, texto_version, texto_hash, origen) VALUES ($1,'participacion',true,$2,$3,'creadores')`,
    [personaId, VERSION_TEXTOS, sha256(FINALIDADES.participacion)]);
}

export interface Publicada { id: number; titulo: string; texto: string; tema: string | null; ambito: string | null; municipio: string | null; apoyos: number; mio: boolean; mia: boolean }

/** Propuestas publicadas, de más a menos apoyadas. Con una persona, marca cuáles apoya ella y cuáles son suyas. */
export async function publicadas(personaId?: string): Promise<Publicada[]> {
  const filas = await q<{ id: number; titulo: string | null; texto: string; tema: string | null; ambito: string | null; municipio: string | null; persona_id: string | null; apoyos: number }>(
    `SELECT p.id, p.titulo, p.texto, p.tema, p.ambito, p.municipio, p.persona_id, (SELECT count(*)::int FROM apoyos a WHERE a.propuesta_id = p.id) AS apoyos
     FROM propuestas p WHERE p.estado = 'publicada' ORDER BY 8 DESC, p.id DESC`);
  let mios = new Set<number>();
  if (personaId && filas.length) {
    const huellas = filas.map((f) => huellaApoyo(f.id, personaId));
    const hay = await q<{ propuesta_id: number }>(`SELECT propuesta_id FROM apoyos WHERE huella IN (${huellas.map((_, i) => `$${i + 1}`).join(',')})`, huellas);
    mios = new Set(hay.map((x) => x.propuesta_id));
  }
  return filas.map((f) => ({ id: f.id, titulo: f.titulo ?? 'Propuesta sin título', texto: f.texto, tema: f.tema, ambito: f.ambito, municipio: f.municipio, apoyos: f.apoyos, mio: mios.has(f.id), mia: !!personaId && f.persona_id === personaId }));
}

export interface FilaTema { id: string | null; titulo: string; medidas: number; propuestas: number; apoyos: number }

/** Los doce temas del programa, siempre, con lo que la comunidad ha propuesto y apoyado en cada uno. Un tema sin propuestas sale a cero, no desaparece. */
export async function porTemas(): Promise<FilaTema[]> {
  const filas = await q<{ tema: string | null; propuestas: number; apoyos: number }>(
    `SELECT p.tema, count(DISTINCT p.id)::int AS propuestas, count(a.huella)::int AS apoyos FROM propuestas p LEFT JOIN apoyos a ON a.propuesta_id = p.id WHERE p.estado = 'publicada' GROUP BY p.tema`);
  const de = (id: string | null) => filas.find((f) => f.tema === id) ?? { propuestas: 0, apoyos: 0 };
  const temas: FilaTema[] = TEMAS.map((t) => ({ id: t.id, titulo: t.titulo, medidas: t.medidas.length, propuestas: de(t.id).propuestas, apoyos: de(t.id).apoyos }));
  const ids = new Set(TEMAS.map((t) => t.id));
  const fuera = filas.filter((f) => f.tema === null || !ids.has(f.tema));
  if (fuera.length) temas.push({ id: null, titulo: 'Temas nuevos', medidas: 0, propuestas: fuera.reduce((s, f) => s + f.propuestas, 0), apoyos: fuera.reduce((s, f) => s + f.apoyos, 0) });
  return temas;
}

export const mias = (personaId: string) =>
  q<{ id: number; titulo: string | null; texto: string; tema: string | null; estado: string; nota_direccion: string | null; apoyos: number }>(
    `SELECT p.id, p.titulo, p.texto, p.tema, p.estado, p.nota_direccion, (SELECT count(*)::int FROM apoyos a WHERE a.propuesta_id = p.id) AS apoyos FROM propuestas p WHERE p.persona_id = $1 ORDER BY p.id DESC`, [personaId]);

/** Baja o borrado: se quitan sus apoyos y se borran sus propuestas, lo que escribió al buzón y sus conversaciones con PEPE, con su texto. La baja se ejecuta siempre, también aquí. */
export async function limpiarPersona(personaId: string, email: string): Promise<void> {
  const ids = (await q<{ id: number }>('SELECT DISTINCT propuesta_id AS id FROM apoyos')).map((x) => x.id);
  if (ids.length) {
    const huellas = ids.map((id) => huellaApoyo(id, personaId));
    await q(`DELETE FROM apoyos WHERE huella IN (${huellas.map((_, i) => `$${i + 1}`).join(',')})`, huellas);
  }
  // Cualquier propuesta suya, también una que retiró: pudo estar publicada cuando se preparó el boletín.
  const publicadasSuyas = await q<{ id: number }>('SELECT id FROM propuestas WHERE persona_id = $1', [personaId]);
  await q('DELETE FROM propuestas WHERE persona_id = $1 OR autor = $2', [personaId, email]);
  // Un boletín sin enviar puede citar el título de una propuesta suya: se descarta y se vuelve a preparar con 19.07.
  if (publicadasSuyas.length) await q(`DELETE FROM correos WHERE estado IN ('borrador','aprobado') AND segmento->>'boletin' = 'true'`);
  // Lo que escribió a PEPE se guarda con un código que sale de su correo: se borra con ella.
  await q('DELETE FROM conversaciones WHERE sesion = $1', [sha256(email.toLowerCase()).slice(0, 16)]);
}
