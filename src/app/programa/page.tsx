// Programa 2026 del Partido Popular por temas. Solo información: sin segmentar por origen ni por perfil.
// Cada línea es una propuesta con su número de medida; lo que rige hoy se comprueba en la fuente institucional.
import { exigirPublico } from '@/lib/guardias';
import { NOMBRE, ROTULO } from '@/lib/modo';
import BarraNav from '@/components/BarraNav';
import Logo from '@/components/Logo';
import { AVISO_FUTURO, AVISO_HOY, ENLACES_OFICIALES, PROGRAMA, TEMAS } from '@/lib/programa';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Programa 2026' };

export default async function Programa() {
  const s = await exigirPublico();
  return (
    <main className="publico">
      <div className="caja panel" style={{ width: 'min(860px, 100%)' }}>
        <div className="panel-cuerpo">
          <BarraNav salir={!!s} />
          <div className="marca"><Logo />{NOMBRE}</div>
          {ROTULO && <span className="rotulo">{ROTULO}</span>}
          <h1>Programa 2026 del Partido Popular</h1>
          <p className="tenue">«{PROGRAMA.titulo}». Resumen por temas hecho por Ágora Hispana a partir del documento del partido. Comprobado el {PROGRAMA.verificado}.</p>
          <p className="nota aviso">{AVISO_HOY} {AVISO_FUTURO}</p>
          <div><a className="boton" href={PROGRAMA.url} target="_blank" rel="noopener noreferrer">Abrir el programa completo (PDF del partido)</a></div>

          {TEMAS.map((t) => (
            <section key={t.id} className="tarjeta tema" id={t.id}>
              <div className="linea" style={{ justifyContent: 'space-between' }}><h2>{t.titulo}</h2><span className="chip oficial">Propuesta</span></div>
              <ul className="medidas">
                {t.medidas.map(([n, texto]) => <li key={String(n)}><span className="mono">Medida {n}</span><span>{texto}</span></li>)}
              </ul>
              <p className="tenue">Qué rige hoy: <a href={t.contraste[1]} target="_blank" rel="noopener noreferrer">{t.contraste[0]}</a>.</p>
            </section>
          ))}

          <section className="tarjeta" id="canales">
            <h2>Canales oficiales del partido</h2>
            <ul className="medidas">
              {ENLACES_OFICIALES.map(([nombre, url, nota]) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{nombre}</a><span className="tenue">{nota}</span></li>)}
            </ul>
          </section>
          <p className="tenue">Ágora Hispana no es un canal del partido. Este resumen no sustituye al documento original ni a la norma publicada.</p>
        </div>
      </div>
    </main>
  );
}
