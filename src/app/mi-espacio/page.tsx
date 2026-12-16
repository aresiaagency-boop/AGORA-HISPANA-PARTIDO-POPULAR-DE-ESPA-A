// Espacio del usuario: su perfil, lo que puede hacer y PEPE. Sobrio: una columna.
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { q, uno } from '@/lib/db';
import { firmaBaja } from '@/lib/auth';
import { TEMAS, URL_AFILIACION, temasDe } from '@/lib/programa';
import { VERSION } from '@/lib/version';
import CaminoVoto from '@/components/CaminoVoto';
import FichaElectoral from '@/components/FichaElectoral';
import { publicadas } from '@/lib/propuestas';
import { MARCA as MARCA_ESPERA, ROTULO as ROTULO_ESPERA, esDemo as ES_DEMO } from '@/lib/modo';
import { exigirPublico } from '@/lib/guardias';
import { NOMBRE, ROTULO } from '@/lib/modo';
import { FINALIDADES } from '@/lib/textos';
import BarraNav from '@/components/BarraNav';
import ChatPepe from '@/components/ChatPepe';
import Logo from '@/components/Logo';
import MarcaPartido from '@/components/MarcaPartido';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mi espacio' };

export default async function MiEspacio() {
  const s = await exigirPublico();
  if (!s) redirect('/alta');
  const p = await uno('SELECT * FROM personas WHERE email = $1 AND baja IS NULL', [s.email]);
  if (!p) redirect('/alta');
  // Hasta que Dirección aprueba el perfil, la persona no ve nada más que su estado y cómo darse de baja.
  if (p.estado !== 'aprobado') return (
    <main className="publico">
      <div className="caja panel"><div className="panel-cuerpo">
        <div className="marca">{MARCA_ESPERA}</div>
        {ROTULO_ESPERA && <span className="rotulo">{ROTULO_ESPERA}</span>}
        <h1>{p.estado === 'rechazado' ? 'Tu solicitud no ha sido aprobada' : 'Tu solicitud está en revisión'}</h1>
        <p className="tenue">{p.estado === 'rechazado' ? 'Dirección ha revisado tu perfil y no lo ha aprobado.' : `Hola, ${p.nombre}. Dirección tiene que aprobar tu perfil antes de que puedas entrar. No hace falta que hagas nada más.`}</p>
        <div className="linea">
          <form method="post" action="/api/auth/salir"><button className="boton">Salir</button></form>
          <a className="boton peligro" href={`/baja?e=${encodeURIComponent(p.email)}&t=${firmaBaja(p.email)}`}>Darme de baja</a>
          <a className="boton" href="/privacidad">Privacidad</a>
        </div>
      </div></div>
    </main>
  );
  const [cons, actos, piezas] = await Promise.all([
    q('SELECT DISTINCT ON (finalidad) finalidad, otorgado FROM consentimientos WHERE persona_id = $1 ORDER BY finalidad, id DESC', [p.id]),
    // Fuera de demo no se enseñan los actos ficticios de la semilla ni los que ya pasaron.
    q(ES_DEMO ? 'SELECT titulo, municipio, fecha FROM actos ORDER BY fecha LIMIT 3'
      : `SELECT titulo, municipio, fecha FROM actos WHERE lugar <> 'Lugar ficticio de demostración' AND fecha >= to_char(now(), 'YYYY-MM-DD') ORDER BY fecha LIMIT 3`),
    q(`SELECT titulo FROM piezas WHERE estado IN ('publicada_simulada','en_publicacion') ORDER BY id DESC LIMIT 3`),
  ]);
  const dados = cons.filter((c) => c.otorgado).map((c) => c.finalidad as string);
  // Lo último que el Observador ha leído en la web del partido. Igual para todos: no se personaliza por origen ni por perfil.
  const noticias = await q<{ id: number; titulo: string; url: string }>(`SELECT id, titulo, url FROM novedades WHERE tipo = 'oficial' ORDER BY id DESC LIMIT 4`);
  const wa = (process.env.PEPE_WHATSAPP ?? '').replace(/\D/g, '');
  // Los temas salen de lo que la persona marcó en su alta. No se deduce nada de su origen ni de sus respuestas.
  const intereses = typeof p.intereses === 'string' ? JSON.parse(p.intereses) : p.intereses;
  const propuestas = await publicadas();
  const marcados = Array.isArray(intereses) ? (intereses as string[]) : [];
  const misTemas = temasDe(marcados);
  return (
    <main className="publico" style={{ placeItems: 'start center' }}>
      <div className="caja pila" style={{ width: 'min(680px, 100%)' }}>
        <BarraNav salir />
        <section className="panel"><div className="panel-cuerpo">
          <div className="linea" style={{ justifyContent: 'space-between' }}><div className="marca"><Logo />{NOMBRE}</div><MarcaPartido /></div>
          {ROTULO && <span className="rotulo">{ROTULO}</span>}
          <h1>Hola, {String(p.nombre).split(' ')[0]}</h1>
          <p className="tenue">Aquí tienes, paso a paso, lo que necesitas para poder votar y para entender las propuestas del partido. PEPE te acompaña en cada paso.</p>
        </div></section>

        <section className="panel" id="camino"><div className="panel-cab"><h3>Tu camino para poder votar</h3><span className="meta">paso a paso</span></div><div className="panel-cuerpo pila">
          <CaminoVoto />
        </div></section>

        <section className="panel" id="ficha"><div className="panel-cab"><h3>Tu ficha electoral</h3><span className="meta">censo y mesa</span></div><div className="panel-cuerpo pila">
          <FichaElectoral municipio={p.municipio} colegio={p.colegio_electoral} />
        </div></section>

        <section className="panel" id="creadores"><div className="panel-cab"><h3>Creadores de propuestas</h3><span className="meta">{propuestas.length} publicadas</span></div><div className="panel-cuerpo pila">
          <p>Convierte una idea en una propuesta con la guía de PEPE, mira cómo encaja con el programa y apoya las de otros miembros.</p>
          {propuestas.slice(0, 3).map((x) => <div key={x.id} className="linea" style={{ justifyContent: 'space-between' }}><span>{x.titulo}</span><span className="mono tenue">{x.apoyos} {x.apoyos === 1 ? 'apoyo' : 'apoyos'}</span></div>)}
          {!propuestas.length && <p className="tenue">Todavía no hay propuestas publicadas. La tuya puede ser la primera.</p>}
          <div className="linea"><Link className="boton primario" href="/creadores">Crear o apoyar una propuesta</Link></div>
        </div></section>

        <section className="panel" id="propuestas"><div className="panel-cab"><h3>Lo que propone el partido</h3><span className="meta">programa 2026</span></div><div className="panel-cuerpo pila">
          <div className="temas-rejilla">
            {(misTemas.length ? misTemas : TEMAS).map((t) => <Link key={t.id} href={`/programa#${t.id}`} className="tema-ficha"><b>{t.titulo}</b><span>{t.medidas.length} {t.medidas.length === 1 ? 'medida' : 'medidas'}</span></Link>)}
          </div>
          <p className="tenue">{misTemas.length ? 'Son los temas del programa que corresponden a los intereses que marcaste al darte de alta.' : marcados.length ? 'Los intereses que marcaste no corresponden a un tema concreto del programa, así que aquí están todos.' : 'No marcaste intereses al darte de alta, así que aquí están todos.'} Cada uno se abre entero, con todas sus medidas y su fuente. Son propuestas del partido, no ley.</p>
          <p className="tenue">Nada de esto está condicionado a afiliarte ni a tu voto, que es tuyo y secreto.</p>
        </div></section>

        <section className="panel" id="noticias"><div className="panel-cab"><h3>Lo último del Partido Popular</h3><span className="meta">pp.es</span></div><div className="panel-cuerpo nov-col">
          {!noticias.length && <p className="tenue">Todavía no hay noticias leídas.</p>}
          {noticias.map((x) => <a key={x.id} className="nov oficial" href={x.url} target="_blank" rel="noopener noreferrer"><span>{x.titulo}</span><small>Fuente: web del partido</small></a>)}
        </div></section>
        <a className="paso" href="/programa"><span className="mono n">P</span><span><b>Programa 2026 del Partido Popular</b><br /><span className="tenue">Sus propuestas por temas, con el número de cada medida y la fuente. Son propuestas, no ley.</span></span></a>
        <a className="paso" href={URL_AFILIACION} target="_blank" rel="noopener noreferrer"><span className="mono n">↗</span><span><b>Afiliación en el canal oficial del partido</b><br /><span className="tenue">Se hace allí. Ágora no la tramita ni guarda si te afilias.</span></span></a>
        <a className="paso" href="/servicios"><span className="mono n">i</span><span><b>Servicios de la comunidad</b><br /><span className="tenue">Extranjería y creación de empresas. Información abierta a todos, sin condiciones.</span></span></a>

        <section className="panel" id="pepe"><div className="panel-cab"><h3>Habla con PEPE</h3><span className="meta">asistente de IA</span></div><div className="panel-cuerpo pila">
          <ChatPepe sugerencias={['¿Qué tengo que hacer para votar en las municipales?', '¿Hasta cuándo puedo inscribirme en el censo?', '¿Qué propone el PP sobre vivienda?', 'Necesito ayuda con un trámite', 'Tengo una propuesta']} />
          {wa ? <div><a className="boton" href={`https://wa.me/${wa}?text=${encodeURIComponent('Hola PEPE')}`} target="_blank" rel="noreferrer">Seguir por WhatsApp</a></div> : <p className="tenue">WhatsApp se activará cuando el equipo abra ese canal.</p>}
        </div></section>

        {piezas.length > 0 && <section className="panel"><div className="panel-cab"><h3>Lo último</h3></div><div className="panel-cuerpo pila">{piezas.map((x) => <p key={x.titulo}>{x.titulo}</p>)}</div></section>}

        <section className="panel" id="actos"><div className="panel-cab"><h3>Próximos actos</h3></div><div className="panel-cuerpo pila">
          {actos.map((a) => <div key={a.titulo} className="linea" style={{ justifyContent: 'space-between' }}><span>{a.titulo} <span className="tenue">· {a.municipio}</span></span><span className="mono tenue">{a.fecha}</span></div>)}
        </div></section>

        <section className="panel" id="perfil"><div className="panel-cab"><h3>Tu perfil</h3></div><div className="panel-cuerpo pila">
          <p>{p.nombre} · <span className="mono tenue">{p.email}</span></p>
          <p className="tenue">{p.municipio ?? 'Municipio sin indicar'} · {p.pais_origen ?? 'Origen sin indicar'}</p>
          {Object.keys(FINALIDADES).map((f) => <div key={f} className="linea" style={{ justifyContent: 'space-between' }}><span>{f.replaceAll('_', ' ')}</span><span className={`chip ${dados.includes(f) ? 'c-conectado' : 'c-apagado'}`}>{dados.includes(f) ? 'Sí' : 'No'}</span></div>)}
          <p className="tenue" id="invitar">Tu enlace para invitar: <span className="mono">/alta?i={p.codigo_invitacion}</span></p>
          <div className="linea"><Link className="boton peligro" href={`/baja?e=${encodeURIComponent(p.email)}&t=${firmaBaja(p.email)}`}>Darme de baja</Link></div>
          <p className="tenue mono">Ágora Hispana · versión {VERSION}</p>
        </div></section>
      </div>
    </main>
  );
}
