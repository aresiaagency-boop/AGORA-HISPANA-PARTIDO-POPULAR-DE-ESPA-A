// Contrato de eventos de la orbe (prompt maestro OS 3.0, sección V):
//   orb.emit("manifest", { action, intensity, status, message })
// Cada estado sale de una operación real del backend. Aquí está la única tabla
// que traduce un evento del sistema a un estado: si un evento no figura, la
// orbe no se mueve. No se simula actividad.
export type OrbState =
  | 'idle' | 'listening' | 'receiving' | 'thinking' | 'consulting_official_source'
  | 'validating' | 'manifesting' | 'success' | 'warning' | 'blocked';

export const ORB_EVENT = 'agora:orb';

export interface OrbManifestDetail {
  action: string;
  intensity: 'subtle' | 'medium' | 'high';
  status: OrbState;
  message: string;
}

export const orb = {
  emit(_tipo: 'manifest', detalle: OrbManifestDetail) {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent<OrbManifestDetail>(ORB_EVENT, { detail: detalle }));
  },
};

type Regla = (p: Record<string, any>) => [OrbState, OrbManifestDetail['intensity'], string] | null;

// event_type = «objeto.accion», tal como lo escribe auditar() o emitir().
const REGLAS: Record<string, Regla> = {
  'pepe.recibir': () => ['receiving', 'medium', 'PEPE recibe un mensaje'],
  'pepe.consultar': (p) => ['consulting_official_source', 'medium', `PEPE consulta ${p.herramienta === 'puedo_votar' ? 'las reglas del INE' : 'las fichas verificadas'}`],
  'pepe.herramienta': (p) => ['consulting_official_source', 'medium', `PEPE usa ${p.nombre ?? 'una herramienta'}`],
  'pepe.responder': (p) => (p.herramienta === 'escalar_humano' ? ['blocked', 'high', 'PEPE no tiene ficha: lo pasa a una persona'] : ['manifesting', 'medium', 'PEPE ha respondido']),
  'estudio-viral.ranking': () => ['thinking', 'subtle', 'Ranking de oportunidades recalculado'],
  'estudio-viral.generar': (p) => (p.estado === 'bloqueada' ? ['warning', 'high', `Pieza ${p.pieza} bloqueada por los límites`] : ['blocked', 'high', `Pieza ${p.pieza} espera aprobación`]),
  'estudio-viral.aprobar': (p) => ['success', 'medium', `Pieza ${p.pieza} aprobada`],
  'estudio-viral.rechazar': (p) => ['warning', 'medium', `Pieza ${p.pieza} rechazada`],
  'estudio-viral.programar': (p) => ['validating', 'subtle', `Pieza ${p.pieza} programada`],
  'higgsfield.producir': (p) => ['manifesting', 'medium', `Vídeo adjuntado a la pieza ${p.pieza}`],
  'instagram.publicar': (p) => ['manifesting', 'high', `Instagram: ${p.estado}`],
  'facebook.publicar': (p) => ['manifesting', 'high', `Facebook: ${p.estado}`],
  'tiktok.publicar': (p) => ['manifesting', 'high', `TikTok: ${p.estado}`],
  'gmail.redactar': (p) => ['blocked', 'medium', `Correo ${p.correo} espera aprobación`],
  'gmail.difundir': (p) => ['blocked', 'medium', `Correo ${p.correo} espera aprobación`],
  'gmail.aprobar': (p) => (p.estado === 'rechazado' ? ['warning', 'medium', `Correo ${p.correo} rechazado`] : ['success', 'medium', `Correo ${p.correo} aprobado`]),
  'gmail.enviar': (p) => (p.fallidos > 0 ? ['warning', 'high', `Correo ${p.correo}: ${p.fallidos} envíos fallidos`] : ['manifesting', 'high', `Correo ${p.correo} enviado`]),
  'gmail.conectar': () => ['success', 'medium', 'Gmail conectado'],
  'comunidad.alta': () => ['receiving', 'medium', 'Nuevo perfil: espera aprobación'],
  'comunidad.aprobar': () => ['success', 'medium', 'Perfil aprobado'],
  'comunidad.rechazar': () => ['warning', 'medium', 'Perfil rechazado'],
  'comunidad.editar': () => ['success', 'subtle', 'Perfil actualizado'],
  'comunidad.baja': () => ['success', 'subtle', 'Baja ejecutada'],
  'comunidad.borrar': () => ['success', 'subtle', 'Perfil borrado'],
  'mediateca.subir': (p) => (p.bloqueado ? ['warning', 'medium', 'Material bloqueado: falta permiso de imagen'] : ['success', 'subtle', 'Material registrado']),
  'voz.proponer': () => ['receiving', 'subtle', 'Propuesta recibida'],
  'fuentes.verificar': (p) => ['consulting_official_source', 'medium', `Fuente verificada: ${p.fuente}`],
  'observador.informar': (p) => ['manifesting', 'medium', `Resumen del día listo: ${p.puntos} puntos`],
};

export function manifiesto(eventType: string, payload: Record<string, any> = {}): OrbManifestDetail | null {
  const r = REGLAS[eventType]?.(payload);
  return r ? { action: eventType, status: r[0], intensity: r[1], message: r[2] } : null;
}

export const EVENTOS_CON_ESTADO = Object.keys(REGLAS);
