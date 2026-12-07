// Hueco de «marca del partido». Vacío en demo, siempre. En modo oficial muestra
// los archivos que entregue el partido, colocados por el OWNER en
// public/marca-partido/ y declarados en MARCA_PARTIDO_LOGO / MARCA_PARTIDO_ICONO.
// El agente no dibuja, copia ni activa la marca de un tercero. Ver CLAUDE.md.
import { esOficial } from './modo';

const valida = (v?: string) => (v && /^\/marca-partido\/[\w.-]+\.(svg|png|webp)$/.test(v) ? v : null);

export const LOGO_PARTIDO = !esOficial ? null : valida(process.env.MARCA_PARTIDO_LOGO);
export const ICONO_PARTIDO = !esOficial ? null : valida(process.env.MARCA_PARTIDO_ICONO);
