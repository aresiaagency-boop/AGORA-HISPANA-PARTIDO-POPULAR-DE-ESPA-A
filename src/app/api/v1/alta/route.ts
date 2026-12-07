// Alta: identidad por Google (ya en la sesión), datos mínimos y una casilla por finalidad.
// La afiliación se hace en el canal del partido: aquí ni se tramita ni se registra (OS 3.0, XV).
import { randomBytes } from 'node:crypto';
import { mismoOrigen, puedeVerPublico, sesion, sha256 } from '@/lib/auth';
import { auditar, q, uno } from '@/lib/db';
import { json } from '@/lib/guardias';
import { esDemo } from '@/lib/modo';
import { FINALIDADES, INTERESES, MUNICIPIOS, VERSION_TEXTOS, type Finalidad } from '@/lib/textos';
import { PAISES_HISPANOAMERICANOS } from '@/lib/voto';

export async function POST(req: Request) {
  if (!mismoOrigen(req)) return json({ error: 'Origen no permitido.' }, 403);
  if (!esDemo && !process.env.RESPONSABLE_TRATAMIENTO) return json({ error: 'El registro se abrirá cuando esté designado el responsable de los datos.' }, 503);
  const s = await sesion();
  if (!s || !puedeVerPublico(s)) return json({ error: 'Identifícate con Google para continuar.' }, 401);
  const p = (await req.json().catch(() => ({}))) as Record<string, any>;

  const nombre = String(p.nombre ?? '').trim().replace(/\s+/g, ' ');
  if (nombre.length < 5 || !nombre.includes(' ')) return json({ error: 'Escribe tu nombre y tus apellidos.' }, 400);
  const municipio = MUNICIPIOS.includes(p.municipio) ? p.municipio : null;
  const pais = PAISES_HISPANOAMERICANOS.includes(p.pais) || p.pais === 'España' || p.pais === 'Otro' ? p.pais : null;
  const intereses = (Array.isArray(p.intereses) ? p.intereses : []).filter((x: unknown) => INTERESES.includes(x as string));
  const finalidades = Object.keys(FINALIDADES) as Finalidad[];
  const otorgadas = finalidades.filter((f) => p.finalidades?.[f] === true);
  if (!otorgadas.length) return json({ error: 'Marca al menos una finalidad. Sin tu consentimiento no guardamos nada.' }, 400);

  const padrino = p.invitacion ? await uno('SELECT id FROM personas WHERE codigo_invitacion = $1 AND baja IS NULL', [String(p.invitacion)]) : null;
  const persona = await uno(
    `INSERT INTO personas (email, nombre, municipio, pais_origen, intereses, interes_afiliacion, codigo_invitacion, invitado_por, es_demo)
     VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9)
     ON CONFLICT (email) DO UPDATE SET nombre = EXCLUDED.nombre, municipio = EXCLUDED.municipio, pais_origen = EXCLUDED.pais_origen,
       intereses = EXCLUDED.intereses, baja = NULL
     RETURNING id, codigo_invitacion`,
    [s.email, nombre, municipio, pais, JSON.stringify(intereses), false, randomBytes(5).toString('hex'), padrino?.id ?? null, esDemo],
  );
  for (const f of finalidades) {
    await q(`INSERT INTO consentimientos (persona_id, finalidad, otorgado, texto_version, texto_hash, origen) VALUES ($1,$2,$3,$4,$5,'alta-web')`, [
      persona!.id, f, otorgadas.includes(f), VERSION_TEXTOS, sha256(FINALIDADES[f]),
    ]);
  }
  await auditar('persona', 'alta', 'comunidad', { persona: persona!.id, finalidades: otorgadas });
  return json({ ok: true, codigo_invitacion: persona!.codigo_invitacion, version: VERSION_TEXTOS });
}
