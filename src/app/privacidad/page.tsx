// Política de privacidad. Pública siempre, también en demo: quien llega desde la pantalla de Google tiene que poder leerla.
// Describe lo que el código hace hoy. Antes del modo oficial la revisa el responsable del tratamiento (docs/acciones-owner.md).
import { MARCA, RESPONSABLE, ROTULO } from '@/lib/modo';
import { FINALIDADES, VERSION_TEXTOS } from '@/lib/textos';
import Logo from '@/components/Logo';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Privacidad' };

export default function Privacidad() {
  return (
    <main className="publico">
      <div className="caja panel" style={{ width: 'min(760px, 100%)' }}>
        <div className="panel-cuerpo">
          <div className="linea"><a className="boton" href="/">Inicio</a></div>
          <div className="marca"><Logo />{MARCA}</div>
          {ROTULO && <span className="rotulo">{ROTULO}</span>}
          <h1>Privacidad</h1>
          <p className="tenue">Versión {VERSION_TEXTOS}.</p>

          <section className="tarjeta"><h2>Quién responde de tus datos</h2>
            <p>{RESPONSABLE}. {MARCA} es una plataforma de la comunidad hispanoamericana de Baleares. No es un canal del Partido Popular y el partido no recibe tus datos.</p>
          </section>
          <section className="tarjeta"><h2>Qué guardamos</h2>
            <p>Al entrar con Google recibimos tu nombre y tu correo, nada más. En tu perfil guardas tu nombre, tu municipio y, si quieres, tu país de origen y los temas que te interesan.</p>
            <p>Si propones, guardamos tu propuesta y que es tuya: la lee Dirección y, si se publica, los demás miembros la ven sin tu nombre. Si apoyas una propuesta, guardamos una huella que impide contarte dos veces, sin fecha y sin tu nombre: Dirección ve el total, no quién apoya qué. No es un anonimato absoluto: quien administra el sistema y su base de datos podría averiguarlo, y en una comunidad pequeña un recuento que sube puede dar pistas. Tu mesa y colegio electoral solo se guardan si los anotas tú; Dirección los ve y los puede corregir, y tú los puedes borrar. Lo que escribes a PEPE se guarda sin tu nombre, con un código ligado a tu cuenta, para atenderte y mejorar las respuestas; Dirección lo lee sin saber de quién es. Si te das de baja se borran tus apoyos, tus propuestas, tu colegio y tus conversaciones con PEPE. Las respuestas del camino para votar no se envían ni se guardan.</p>
            <p>No guardamos tu situación migratoria ni tu intención de voto, y no deducimos tu ideología. Desde diciembre de 2026 tampoco registramos si quieres afiliarte a un partido; las manifestaciones de interés firmadas antes se conservan hasta que su titular pida borrarlas.</p>
          </section>
          <section className="tarjeta"><h2>Para qué, y solo si lo marcas</h2>
            <ul className="medidas">{Object.entries(FINALIDADES).map(([k, t]) => <li key={k}><span className="mono">{k.replaceAll('_', ' ')}</span><span>{t}</span></li>)}</ul>
            <p className="tenue">La base es tu consentimiento, una casilla por finalidad y ninguna premarcada. Recibir un mensaje tuyo no te mete en ninguna lista.</p>
          </section>
          <section className="tarjeta"><h2>Quién más los trata</h2>
            <p>Los proveedores que hacen funcionar la plataforma: alojamiento web, base de datos, Google para identificarte y Gmail para enviarte los correos que hayas pedido. No se ceden a otras empresas, tampoco a las de los promotores.</p>
          </section>
          <section className="tarjeta"><h2>Tus derechos</h2>
            <p>Puedes ver tus datos en tu espacio, pedir al responsable que los corrija o los borre, y darte de baja con un clic desde allí o desde cualquier correo. La baja se ejecuta siempre. También puedes reclamar ante la Agencia Española de Protección de Datos.</p>
          </section>
          <section className="tarjeta"><h2>Inteligencia artificial</h2>
            <p>PEPE es un asistente de IA y lo dice siempre. No habla en nombre de ninguna persona. Lo que publica la plataforma lo aprueba antes una persona del equipo.</p>
          </section>
        </div>
      </div>
    </main>
  );
}
