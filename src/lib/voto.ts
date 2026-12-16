// Motor determinista de «¿Puedo votar?». Sin modelos: reglas del INE.
// Auditado por eval/voto.jsonl. Fuente: https://www.ine.es/dyngs/CEL/index.htm?cid=383
export const FUENTE_VOTO = {
  titulo: 'INE · Censo electoral de extranjeros residentes para las municipales de 2027',
  url: 'https://www.ine.es/dyngs/CEL/index.htm?cid=383',
};

export const ELECCIONES = {
  generales: '2026-11-29',
  municipales: '2027-05-23',
  autonomicas: '2027-05-23',
};

export const PLAZOS = {
  acuerdoDesde: '2026-12-01',
  acuerdoHasta: '2027-01-15',
  ueHasta: '2026-12-30',
};

// País → años de residencia legal exigidos por su acuerdo.
export const PAISES_ACUERDO: Record<string, number> = {
  Bolivia: 5,
  'Cabo Verde': 5,
  Chile: 5,
  Colombia: 5,
  Corea: 5,
  Ecuador: 5,
  Islandia: 5,
  Noruega: 3,
  'Nueva Zelanda': 5,
  Paraguay: 5,
  Perú: 5,
  'Reino Unido': 3,
  'Trinidad y Tobago': 5,
};

export const PAISES_HISPANOAMERICANOS = [
  'Argentina', 'Bolivia', 'Chile', 'Colombia', 'Costa Rica', 'Cuba', 'Ecuador', 'El Salvador',
  'Guatemala', 'Honduras', 'México', 'Nicaragua', 'Panamá', 'Paraguay', 'Perú',
  'República Dominicana', 'Uruguay', 'Venezuela',
];

export interface EntradaVoto {
  nacionalidadEspanola: boolean;
  pasaporteUE: boolean;
  pais: string;
  residenciaLegal: boolean;
  anosResidencia: number;
}

export type Municipales = 'si' | 'si_con_tramite' | 'no';

export interface ResultadoVoto {
  generales: boolean;
  autonomicas: boolean;
  municipales: Municipales;
  tramite: string | null;
  plazo: string | null;
  explicacion: string;
  camino: string;
}

export function puedoVotar(e: EntradaVoto): ResultadoVoto {
  if (e.nacionalidadEspanola) {
    return {
      generales: true, autonomicas: true, municipales: 'si', tramite: null, plazo: null,
      explicacion: 'Con nacionalidad española votas en todas las elecciones. Comprueba que estás en el censo de tu municipio.',
      camino: 'Ya eres votante. Puedes dar el paso a simpatizante, afiliado o voluntario.',
    };
  }
  if (e.pasaporteUE) {
    return {
      generales: false, autonomicas: false, municipales: 'si_con_tramite',
      tramite: 'Estar empadronado y declarar tu voluntad de votar en España ante el INE o tu ayuntamiento.',
      plazo: `Hasta el ${PLAZOS.ueHasta}`,
      explicacion: 'Como ciudadano de otro país de la UE votas en las municipales si lo declaras a tiempo. No votas en generales ni autonómicas.',
      camino: 'Haz la declaración antes del plazo. Si ya la hiciste en otras municipales, sigue vigente.',
    };
  }
  const anos = PAISES_ACUERDO[e.pais];
  if (anos && e.residenciaLegal && e.anosResidencia >= anos) {
    return {
      generales: false, autonomicas: false, municipales: 'si_con_tramite',
      tramite: 'Pedir la inscripción en el censo electoral de extranjeros (CERE), por internet con Cl@ve o en tu ayuntamiento.',
      plazo: `Del ${PLAZOS.acuerdoDesde} al ${PLAZOS.acuerdoHasta}`,
      explicacion: `${e.pais} tiene acuerdo de voto con España. Con ${anos} años o más de residencia legal votas en las municipales si pides la inscripción en plazo. Hay que pedirla en cada elección, aunque ya votaras antes.`,
      camino: 'Pide la inscripción dentro del plazo: fuera de él se desestima.',
    };
  }
  if (anos && e.residenciaLegal) {
    return {
      generales: false, autonomicas: false, municipales: 'no', tramite: null, plazo: null,
      explicacion: `${e.pais} tiene acuerdo de voto, pero exige ${anos} años de residencia legal y aún no los cumples.`,
      camino: PAISES_HISPANOAMERICANOS.includes(e.pais)
        ? 'Con dos años de residencia legal puedes pedir la nacionalidad española y, con ella, votar en todo.'
        : `Tu vía es cumplir los ${anos} años de residencia legal que exige el acuerdo: entonces podrás votar en las municipales pidiendo la inscripción en plazo.`,
    };
  }
  const iberoamericano = PAISES_HISPANOAMERICANOS.includes(e.pais);
  return {
    generales: false, autonomicas: false, municipales: 'no', tramite: null, plazo: null,
    explicacion: anos
      ? 'El voto municipal por acuerdo exige residencia legal en España.'
      : `${e.pais || 'Tu país'} no tiene acuerdo de voto municipal con España.`,
    camino: iberoamericano && e.residenciaLegal
      ? 'Tu vía es la nacionalidad: se puede pedir con dos años de residencia legal y continuada.'
      : 'Sin voto no te quedas fuera: puedes informarte, proponer y, si resides legalmente, afiliarte.',
  };
}

// Fuentes de los pasos comunes a quien ya puede votar. Contrastadas el 16 de diciembre de 2026.
export const FUENTE_CENSO = { titulo: 'INE · Sede electrónica · Consulta de inscripción en el Censo Electoral', url: 'https://sede.ine.gob.es/tramite/censo_electoral/' };
export const FUENTE_MESA = { titulo: 'INE · Oficina del Censo Electoral · Procesos electorales', url: 'https://www.ine.es/dyngs/CEL/index.htm?cid=53' };

export interface SituacionPlazo { estado: 'sin_plazo' | 'no_abierto' | 'abierto' | 'cerrado'; dias: number; fecha: string | null }
/** Dónde cae un día respecto al plazo que devuelve `puedoVotar`. No tiene reloj propio: el día (AAAA-MM-DD) se le pasa. */
export function situacionPlazo(plazo: string | null, hoy: string): SituacionPlazo {
  const f = plazo?.match(/\d{4}-\d{2}-\d{2}/g) ?? [];
  if (!f.length) return { estado: 'sin_plazo', dias: 0, fecha: null };
  const dia = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86_400_000;
  const fin = f[f.length - 1];
  const ini = f.length > 1 ? f[0] : null;
  if (ini && hoy < ini) return { estado: 'no_abierto', dias: dia(ini) - dia(hoy), fecha: ini };
  if (hoy > fin) return { estado: 'cerrado', dias: 0, fecha: fin };
  return { estado: 'abierto', dias: dia(fin) - dia(hoy), fecha: fin };
}

/** Hispanoamérica y, además, todos los países con acuerdo de voto: nadie con derecho se queda en «otro país». */
export const PAISES_VOTO = [...new Set([...PAISES_HISPANOAMERICANOS, ...Object.keys(PAISES_ACUERDO)])].sort((a, b) => a.localeCompare(b, 'es'));

export const fechaLarga = (iso: string) => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
/** Las fechas del motor van en ISO: así se escriben como las lee una persona. */
export const fechasLegibles = (s: string) => s.replace(/\d{4}-\d{2}-\d{2}/g, fechaLarga);

/** Resumen general que da PEPE sin modelo. Sale de las mismas tablas que el camino, para que no se contradigan. */
export function resumenVoto(): string {
  const lista = (anos: number) => Object.keys(PAISES_ACUERDO).filter((p) => PAISES_ACUERDO[p] === anos).sort((a, b) => a.localeCompare(b, 'es'));
  const y = (x: string[]) => (x.length > 1 ? `${x.slice(0, -1).join(', ')} y ${x[x.length - 1]}` : x[0] ?? '');
  return [
    `Depende de tu nacionalidad y de tus años de residencia legal. Las municipales son el ${fechaLarga(ELECCIONES.municipales)}.`,
    '· Con nacionalidad española votas en todas las elecciones.',
    `· Con pasaporte de otro país de la Unión Europea votas en las municipales si estás empadronado y declaras tu voluntad de votar: hasta el ${fechaLarga(PLAZOS.ueHasta)}.`,
    `· Si tu país tiene acuerdo de voto, pides la inscripción en el censo entre el ${fechaLarga(PLAZOS.acuerdoDesde)} y el ${fechaLarga(PLAZOS.acuerdoHasta)}. Con cinco años de residencia legal: ${y(lista(5))}. Con tres: ${y(lista(3))}.`,
    'Tu caso, paso a paso, está en «Tu camino para poder votar», dentro de tu espacio, y en «¿Puedo votar?» (/puedo-votar).',
    'Fuente: INE, censo electoral de extranjeros residentes.',
  ].join('\n');
}
