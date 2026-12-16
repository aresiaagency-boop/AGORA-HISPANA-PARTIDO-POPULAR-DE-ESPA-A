// Creadores de propuestas: un miembro aprobado da forma a una idea con la guía de PEPE, ve cómo encaja con el
// programa y apoya las de otros. Todo lo que se cuenta aquí sale de la base: un tema sin propuestas está a cero.
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { uno } from '@/lib/db';
import { exigirPublico } from '@/lib/guardias';
import { NOMBRE, ROTULO } from '@/lib/modo';
import { tituloTema } from '@/lib/creadores';
import { consienteParticipar, mias, porTemas, publicadas } from '@/lib/propuestas';
import { FINALIDADES } from '@/lib/textos';
import ApoyoBoton, { BotonRetirar } from '@/components/ApoyoBoton';
import BarraNav from '@/components/BarraNav';
import Creador from '@/components/Creador';
import Logo from '@/components/Logo';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Creadores de propuestas' };

const ESTADO: Record<string, [string, string]> = { recibida: ['En revisión', 'c-pendiente'], publicada: ['Publicada', 'c-conectado'], descartada: ['No publicada', 'c-caducada'], retirada: ['Retirada', 'c-apagado'] };
const Barra = ({ valor, max, etiqueta }: { valor: number; max: number; etiqueta: string }) => (
  <div className="pista" role="img" aria-label={etiqueta} title={etiqueta}><i style={{ width: `${max > 0 ? (valor / max) * 100 : 0}%` }} /></div>
);

export default async function Creadores() {
  const s = await exigirPublico();
  if (!s) redirect('/alta');
  const p = await uno<{ id: string; municipio: string | null; estado: string }>('SELECT id, municipio, estado FROM personas WHERE email = $1 AND baja IS NULL', [s.email]);
  if (!p || p.estado !== 'aprobado') redirect('/mi-espacio');
  const [lista, temas, suyas, consiente] = await Promise.all([publicadas(p.id), porTemas(), mias(p.id), consienteParticipar(p.id)]);
  const apoyos = lista.reduce((n, x) => n + x.apoyos, 0);
  const maxApoyos = Math.max(0, ...lista.map((x) => x.apoyos));
  const maxTema = Math.max(0, ...temas.map((t) => t.apoyos));
  const conPropuestas = temas.filter((t) => t.id && t.propuestas > 0).length;
  return (
    <main className="publico" style={{ placeItems: 'start center' }}>
      <div className="caja pila" style={{ width: 'min(760px, 100%)' }}>
        <BarraNav salir />
        <section className="panel"><div className="panel-cuerpo pila">
          <div className="marca"><Logo />{NOMBRE}</div>
          {ROTULO && <span className="rotulo">{ROTULO}</span>}
          <h1>Creadores de propuestas</h1>
          <p className="tenue">Convierte una idea en una propuesta, mira cómo encaja con el programa del partido y apoya las de otros miembros. Dirección revisa cada propuesta antes de publicarla.</p>
          <div className="tres-cifras cifras-creadores">
            <div><b>{lista.length}</b><span>{lista.length === 1 ? 'propuesta publicada' : 'propuestas publicadas'}</span></div>
            <div><b>{apoyos}</b><span>{apoyos === 1 ? 'apoyo' : 'apoyos'}</span></div>
            <div><b>{conPropuestas} de 12</b><span>temas del programa con propuestas</span></div>
          </div>
        </div></section>

        <section className="panel" id="crear"><div className="panel-cab"><h3>Crea tu propuesta con PEPE</h3><span className="meta">guía paso a paso</span></div><div className="panel-cuerpo pila">
          <Creador municipio={p.municipio} consiente={consiente} consentimiento={FINALIDADES.participacion} />
        </div></section>

        <section className="panel" id="ranking"><div className="panel-cab"><h3>Lo que más apoya la comunidad</h3><span className="meta">{lista.length} publicadas</span></div><div className="panel-cuerpo pila">
          {!lista.length && <p className="tenue">Todavía no hay propuestas publicadas. La tuya puede ser la primera: Dirección la revisa y, si la publica, aparece aquí.</p>}
          {lista.map((x, i) => (
            <article key={x.id} className="propuesta">
              <div className="barra-fila"><span className="nombre"><span className="tenue mono">{i + 1}</span> <b>{x.titulo}</b></span><span className="valor">{x.apoyos} {x.apoyos === 1 ? 'apoyo' : 'apoyos'}</span>
                <Barra valor={x.apoyos} max={maxApoyos} etiqueta={`${x.titulo}: ${x.apoyos} apoyos`} /></div>
              <span className="tenue">{x.tema ? <Link href={`/programa#${x.tema}`}>{tituloTema(x.tema)}</Link> : 'Tema nuevo'} · {x.ambito ?? 'Sin ámbito'}{x.municipio ? ` · ${x.municipio}` : ''}{x.mia ? ' · es tuya' : ''}</span>
              <p>{x.texto}</p>
              <ApoyoBoton id={x.id} mio={x.mio} consiente={consiente} consentimiento={FINALIDADES.participacion} />
            </article>
          ))}
        </div></section>

        <section className="panel" id="temas"><div className="panel-cab"><h3>Apoyos por tema</h3><span className="meta">comunidad y programa 2026</span></div><div className="panel-cuerpo barras-lista">
          {temas.map((t) => (
            <div key={t.id ?? 'nuevos'} className="barra-fila">
              <span className="nombre">{t.id ? <Link href={`/programa#${t.id}`}><b>{t.titulo}</b></Link> : <b>{t.titulo}</b>}</span><span className="valor">{t.apoyos}</span>
              <Barra valor={t.apoyos} max={maxTema} etiqueta={`${t.titulo}: ${t.apoyos} apoyos en ${t.propuestas} propuestas`} />
              <span className="tenue pie">{t.propuestas} {t.propuestas === 1 ? 'propuesta de miembros' : 'propuestas de miembros'}{t.id ? ` · ${t.medidas} ${t.medidas === 1 ? 'medida' : 'medidas'} en el programa` : ''}</span>
            </div>
          ))}
          <p className="tenue">La barra cuenta apoyos de miembros a propuestas publicadas. Las medidas del programa son las del partido: cada tema se abre entero, con su fuente.</p>
        </div></section>

        <section className="panel" id="mias"><div className="panel-cab"><h3>Tus propuestas</h3><span className="meta">{suyas.length}</span></div><div className="panel-cuerpo pila">
          {!suyas.length && <p className="tenue">Aún no has enviado ninguna.</p>}
          {suyas.map((x) => { const [txt, cls] = ESTADO[x.estado] ?? [x.estado, 'c-apagado']; return (
            <div key={x.id} className="propuesta">
              <div className="linea" style={{ justifyContent: 'space-between' }}><b>{x.titulo ?? 'Sin título'}</b><span className={`chip ${cls}`}>{txt}</span></div>
              <span className="tenue">{tituloTema(x.tema)}{x.estado === 'publicada' ? ` · ${x.apoyos} ${x.apoyos === 1 ? 'apoyo' : 'apoyos'}` : ''}</span>
              {x.estado === 'descartada' && <p className="nota aviso">Dirección no la ha publicado{x.nota_direccion ? `: ${x.nota_direccion}` : '.'}</p>}
              {(x.estado === 'recibida' || x.estado === 'publicada') && <BotonRetirar id={x.id} />}
            </div>
          ); })}
        </div></section>

        <div className="linea"><Link className="boton" href="/mi-espacio">← Mi espacio</Link><Link className="boton" href="/programa">Programa 2026 completo</Link></div>
      </div>
    </main>
  );
}
