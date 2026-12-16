// Guía de PEPE para crear propuestas: relaciona una frase con los temas del programa 2026.
// Determinista y sin red: corre en el navegador, así que la idea no sale del dispositivo hasta que la persona la envía.
import { TEMAS, type Tema } from './programa';

export const AMBITOS = ['Mi municipio', 'Baleares', 'Toda España'] as const;
export const LIMITES = { titulo: [8, 120], texto: [30, 1500] } as const;
export const TEMA_NUEVO = 'nuevo';
/** Tope de propuestas de una misma persona esperando revisión. */
export const MAX_EN_REVISION = 3;

export const PREGUNTAS = [
  '¿Qué problema concreto quieres resolver, y dónde pasa?',
  '¿Qué habría que hacer exactamente? Una acción, no un deseo.',
  '¿A quién beneficia y cómo se notaría dentro de un año?',
];

/** Inmigración y nacionalidad se enseñan siempre enteras: aquí no se extraen medidas sueltas de esos temas. */
const SIEMPRE_ENTEROS = new Set(['inmigracion', 'nacionalidad']);

// Raíces sin acentos. Las de cuatro letras o menos tienen que coincidir enteras («paro» no acierta en «preparo»).
const CLAVES: Record<string, string[]> = {
  inmigracion: ['extranjer', 'inmigra', 'migrant', 'papeles', 'arraigo', 'visado', 'nie', 'tie', 'asilo', 'regulariz', 'reagrup', 'fronter', 'homolog', 'convalid'],
  nacionalidad: ['nacionalidad', 'nacionaliz', 'pasaporte', 'jura', 'ciudadania', 'dni'],
  iberoamerica: ['iberoameric', 'hispanoameric', 'latinoameric', 'hispanidad', 'consulado', 'remesa'],
  vivienda: ['vivienda', 'alquil', 'piso', 'pisos', 'hipoteca', 'okupa', 'inquilin', 'casero', 'vpo', 'desahuci', 'casa', 'casas'],
  empleo: ['empleo', 'trabajo', 'trabajar', 'paro', 'sueldo', 'salario', 'contrato', 'desemple', 'jornada', 'laboral', 'smi'],
  autonomos: ['autonom', 'pyme', 'pymes', 'negocio', 'emprend', 'cuota', 'comerci', 'empresa', 'empresari', 'tienda'],
  impuestos: ['impuesto', 'irpf', 'iva', 'fiscal', 'tasa', 'tasas', 'tribut', 'hacienda', 'sucesiones', 'patrimonio'],
  familia: ['familia', 'hijo', 'hijos', 'hija', 'guarderi', 'concilia', 'natalidad', 'cuidado', 'dependencia', 'maternidad', 'paternidad', 'bebe', 'mayores'],
  sanidad: ['sanidad', 'sanitari', 'medico', 'medica', 'salud', 'hospital', 'pediatr', 'urgencias', 'enfermer', 'ambulatori'],
  educacion: ['educacion', 'educativ', 'colegio', 'escuela', 'fp', 'formacion', 'universidad', 'beca', 'becas', 'profesor', 'instituto', 'alumno', 'estudiar', 'estudiante'],
  seguridad: ['seguridad', 'policia', 'delincuen', 'robo', 'robos', 'guardia', 'delito', 'vandal', 'multirreincid'],
  pensiones: ['pension', 'jubila'],
};

const VACIAS = new Set('que los las para por con una uno del mas muy hay ser esta este esto como pero sus mis nos les tan sin sobre entre cuando donde porque tambien todo toda todos todas hace hacer tener tiene quiero queremos deberia deberian propongo propuesta partido popular palma mallorca baleares espana gente personas ayuntamiento gobierno'.split(' '));
export const plano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const palabras = (t: string) => plano(t).split(/[^a-z0-9]+/).filter((w) => w.length >= 2 && !VACIAS.has(w));

export interface Relacion { tema: Tema; puntos: number; /** Las primeras medidas del tema, en el orden del programa: no se eligen a dedo. */ medidas: [number | string, string][]; entero: boolean }

/** Temas del programa con los que encaja un texto, de más a menos. Vacío = tema nuevo, que también vale. */
export function relacionar(texto: string, max = 3): Relacion[] {
  const ws = palabras(texto);
  if (!ws.length) return [];
  return TEMAS.map((tema) => {
    const claves = CLAVES[tema.id] ?? [];
    const porClave = ws.filter((w) => claves.some((c) => (c.length <= 4 ? w === c : w.startsWith(c)))).length;
    const entero = SIEMPRE_ENTEROS.has(tema.id);
    return { tema, puntos: porClave, medidas: entero ? [] : tema.medidas.slice(0, 3), entero };
  })
    // Solo cuenta una palabra clave del tema. Coincidir por casualidad con una palabra de una medida («prohibir», «menos») no relaciona nada.
    .filter((r) => r.puntos > 0)
    .sort((a, b) => b.puntos - a.puntos)
    .slice(0, max);
}

export const tituloTema = (id: string | null) => TEMAS.find((t) => t.id === id)?.titulo ?? 'Tema nuevo';
