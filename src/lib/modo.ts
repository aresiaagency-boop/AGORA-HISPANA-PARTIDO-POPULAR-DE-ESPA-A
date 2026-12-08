// Modo de operación. `oficial` solo lo activa el OWNER con la autorización
// escrita del partido archivada en docs/autorizacion/. Ver CLAUDE.md.
// `comunidad`: registro abierto con aprobación de Dirección, acceso solo con Google, sin nombre ni marca del partido
// y con una línea fija que dice que no es un canal oficial. Lo enciende el OWNER; no necesita permiso del partido.
export type Modo = 'demo' | 'comunidad' | 'oficial';

/** Cualquier valor desconocido es demo, el modo más cerrado. */
export const modoDe = (v: string | undefined): Modo => (v === 'oficial' ? 'oficial' : v === 'comunidad' ? 'comunidad' : 'demo');
export const rotuloDe = (m: Modo): string | null =>
  m === 'demo' ? 'Demo · propuesta para el Partido Popular · no oficial'
    : m === 'comunidad' ? 'Comunidad independiente · no es un canal oficial del Partido Popular'
      : null;

export const MODO: Modo = modoDe(process.env.AGORA_MODO);
export const esDemo = MODO === 'demo';
export const esOficial = MODO === 'oficial';

export const MARCA = 'ÁGORA HISPANA';
// El nombre del partido en la cabecera es solo del modo oficial.
export const NOMBRE = esOficial ? 'ÁGORA HISPANA · Partido Popular de España' : MARCA;
export const ROTULO = rotuloDe(MODO);

// Quién responde de los datos. En demo no hay responsable designado todavía.
export const RESPONSABLE =
  process.env.RESPONSABLE_TRATAMIENTO ?? 'los promotores de Ágora Hispana (responsable pendiente de designar)';

// En una vista previa de Vercel el origen es el de la rama, para que el acceso con Google vuelva a ella y no a producción.
const rama = process.env.VERCEL_ENV === 'preview' ? process.env.VERCEL_BRANCH_URL : undefined;
export const ORIGEN = rama ? `https://${rama}` : process.env.APP_ORIGEN ?? 'http://localhost:3000';
