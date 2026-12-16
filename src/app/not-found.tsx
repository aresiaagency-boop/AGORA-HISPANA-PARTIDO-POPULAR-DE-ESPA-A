// Página de «no encontrado». Lleva la misma línea de identidad que el resto: nadie debe dudar de quién es el sitio.
import { connection } from 'next/server';
import { NOMBRE, ROTULO } from '@/lib/modo';
import Logo from '@/components/Logo';

export default async function NoEncontrado() {
  // Se pinta en cada petición: una copia fijada al compilar llevaría el rótulo del modo de aquel momento.
  await connection();
  return (
    <main className="publico">
      <div className="caja panel">
        <div className="panel-cuerpo">
          <div className="marca"><Logo />{NOMBRE}</div>
          {ROTULO && <span className="rotulo">{ROTULO}</span>}
          <h1>Esta página no existe</h1>
          <p className="tenue">Puede que el enlace esté mal escrito o que la página se haya movido.</p>
          <div><a className="boton" href="/">Ir al inicio</a></div>
        </div>
      </div>
    </main>
  );
}
