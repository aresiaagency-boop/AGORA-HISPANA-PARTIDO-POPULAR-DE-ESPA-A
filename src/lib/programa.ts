// Programa electoral 2026 del Partido Popular, resumido por temas a partir del PDF oficial.
// Cada línea resume una medida con palabras propias y cita su número para poder comprobarla.
// Son propuestas de un partido: no son ley ni derechos reconocidos. Ver docs/os3/03-programa-2026.md.

export const PROGRAMA = {
  titulo: 'Reconstrucción Nacional. El programa del cambio necesario para España',
  autor: 'Partido Popular',
  url: 'https://programaelectoralpp.com/programa-electoral.pdf',
  portal: 'https://programaelectoralpp.com/',
  verificado: '2026-12-07',
};

export const AVISO_HOY = 'Es una propuesta del programa electoral. Hoy no cambia nada: rige la norma publicada en el BOE.';
export const AVISO_FUTURO = 'Para aplicarse tiene que aprobarse como ley o reglamento y publicarse en el BOE. Hasta entonces puede cambiar.';

export interface Tema {
  id: string;
  titulo: string;
  /** Fuente institucional donde comprobar qué rige hoy. */
  contraste: [nombre: string, url: string];
  medidas: [numero: number | string, texto: string][];
}

export const TEMAS: Tema[] = [
  {
    id: 'inmigracion', titulo: 'Inmigración y trabajo', contraste: ['Ministerio de Inclusión, Seguridad Social y Migraciones', 'https://www.inclusion.gob.es/'],
    medidas: [
      [35, 'Una sola autoridad dirigiría la política migratoria y presentaría un informe cada año.'],
      [40, 'Visado por puntos y dos vías para venir a trabajar a sectores donde falta personal. La homologación de títulos sería más rápida en las profesiones más demandadas, con más garantías.'],
      [41, 'Cupos anuales por sector, fijados según el paro y la capacidad de acogida.'],
      [42, 'Sin regularizaciones masivas. El arraigo quedaría para casos individuales y excepcionales.'],
    ],
  },
  {
    id: 'nacionalidad', titulo: 'Nacionalidad española', contraste: ['Boletín Oficial del Estado · Código Civil', 'https://www.boe.es/'],
    medidas: [
      [140, 'El paso del tiempo dejaría de bastar, casi por sí solo, para obtener la nacionalidad.'],
      [141, 'Nueva Ley de Nacionalidad con requisitos más exigentes y trato preferente para los países de la Hispanidad.'],
      [142, 'Pérdida de la nacionalidad tras condena firme por ciertos delitos graves, sin dejar a nadie apátrida.'],
      [143, 'Los descendientes de exiliados tendrían que acreditar esa condición para obtenerla.'],
    ],
  },
  {
    id: 'iberoamerica', titulo: 'Iberoamérica', contraste: ['Congreso de los Diputados', 'https://www.congreso.es/'],
    medidas: [
      [243, 'Iberoamérica como socio prioritario: cooperación educativa, cultural y científica, y vínculos con las comunidades hispanas de Estados Unidos.'],
      [244, 'Exigir la liberación de los presos políticos y apoyar la transición democrática en Cuba, Nicaragua y Venezuela.'],
      [137, 'Refuerzo del Instituto Cervantes.'],
    ],
  },
  {
    id: 'vivienda', titulo: 'Vivienda', contraste: ['Ministerio de Vivienda y Agenda Urbana', 'https://www.mivau.gob.es/'],
    medidas: [
      [144, 'Un millón de viviendas con suelo público y privado, y una nueva Ley del Suelo.'],
      [145, 'Derogar la Ley de Vivienda, con sus zonas tensionadas y su índice de precios.'],
      ['153–155', 'Para menores de 40 años: IVA del 4 % en la primera vivienda, aval público y cuenta de ahorro con deducción del 20 %.'],
      [156, 'Deducciones en el IRPF para inquilinos y para propietarios que renueven tres años con una subida inferior al IPC.'],
      [157, 'Recuperar en 48 horas, por orden judicial, una vivienda ocupada.'],
    ],
  },
  {
    id: 'empleo', titulo: 'Empleo', contraste: ['Servicio Público de Empleo Estatal', 'https://www.sepe.es/'],
    medidas: [
      [169, 'Cheque de formación para cada trabajador.'],
      [174, 'Menos cotización por desempleo para las empresas con plantillas más estables.'],
      [175, 'Hasta el 100 % de la base reguladora para quien padece una enfermedad grave.'],
      [99, 'Incentivos al empleo estable en las zonas que pierden población.'],
    ],
  },
  {
    id: 'autonomos', titulo: 'Autónomos y pymes', contraste: ['Seguridad Social', 'https://www.seg-social.es/'],
    medidas: [
      [170, 'Primer año sin cuota para el nuevo autónomo, y también el segundo si no llega al salario mínimo.'],
      [171, 'Quien facture menos de 85.000 € no repercutiría ni declararía IVA.'],
      [172, 'Cuota bonificada por enfermedad grave y cese de actividad ampliado.'],
      [7, 'Un 25 % menos de cargas administrativas, y un 35 % menos para las pymes, antes de 2029.'],
    ],
  },
  {
    id: 'impuestos', titulo: 'Impuestos', contraste: ['Boletín Oficial del Estado', 'https://www.boe.es/'],
    medidas: [
      [177, 'Rebaja del IRPF a rentas medias y bajas y a familias. Quien cobra el salario mínimo no pagaría IRPF.'],
      [178, 'Tarifa del IRPF ajustada a la inflación.'],
      [179, 'Reducción del IRPF durante cuatro años para jóvenes de 18 a 35.'],
      [180, 'IVA del 0 % en alimentos básicos mientras dure la crisis de inflación.'],
    ],
  },
  {
    id: 'familia', titulo: 'Familia y cuidados', contraste: ['Seguridad Social', 'https://www.seg-social.es/'],
    medidas: [
      [158, 'Mínimos familiares actualizados con la inflación y una deducción reembolsable que se cobraría cada mes.'],
      [160, 'Permisos por nacimiento más flexibles.'],
      [163, 'Escuela infantil de 0 a 3 años gratuita. El Estado pagaría la mitad de cada plaza.'],
      [114, 'El Estado cotizaría por quien deja de trabajar o reduce su jornada para cuidar a un familiar dependiente.'],
    ],
  },
  {
    id: 'sanidad', titulo: 'Sanidad', contraste: ['Boletín Oficial del Estado', 'https://www.boe.es/'],
    medidas: [
      [219, 'Plan urgente contra las listas de espera y un pacto por la sanidad pública.'],
      [220, 'Al menos 4.500 médicos más en Atención Primaria.'],
      [223, 'Plan Nacional de Salud Mental 2027–2037 con financiación garantizada.'],
      [93, 'Tarjeta e historial sociosanitarios únicos, consultables en toda España.'],
    ],
  },
  {
    id: 'educacion', titulo: 'Educación y FP', contraste: ['Boletín Oficial del Estado', 'https://www.boe.es/'],
    medidas: [
      [209, 'Un nuevo marco educativo en lugar de la LOMLOE, con más lectura y cálculo.'],
      [216, 'Más plazas de FP en los ciclos con salida laboral y FP dual con las mismas reglas en toda España.'],
      [218, 'La beca como derecho por ley y FP de alta demanda sin matrícula.'],
      [95, 'Una prueba de acceso a la universidad común en toda España.'],
    ],
  },
  {
    id: 'seguridad', titulo: 'Seguridad', contraste: ['Ministerio del Interior', 'https://www.interior.gob.es/'],
    medidas: [
      [20, 'Impulso a los juicios rápidos.'],
      [27, 'Desalojo inmediato de los narcopisos y más presencia policial.'],
      [24, 'Multa mínima de 3.000 € por vandalismo en desórdenes.'],
    ],
  },
  {
    id: 'pensiones', titulo: 'Pensiones', contraste: ['Seguridad Social', 'https://www.seg-social.es/'],
    medidas: [
      [108, 'Pensiones revalorizadas cada año con el IPC, Pacto de Toledo y deducciones en el IRPF para la jubilación activa.'],
    ],
  },
];

/** Canales del partido. La afiliación se hace allí: esta plataforma ni la tramita ni la registra. */
export const ENLACES_OFICIALES: [nombre: string, url: string, nota: string][] = [
  ['Afiliación al Partido Popular', 'https://afiliado.pp.es/afiliate', 'Se tramita solo en el canal del partido.'],
  ['Programa electoral 2026', PROGRAMA.portal, 'Texto completo y PDF.'],
  ['Actualidad', 'https://www.pp.es/actualidad/', 'Noticias y comunicados.'],
  ['Agenda', 'https://www.pp.es/actualidad/agenda/', 'Actos públicos.'],
  ['Sedes', 'https://www.pp.es/sedes/', 'Dónde encontrar cada sede.'],
  ['Transparencia', 'https://www.pp.es/transparencia/', 'Cuentas y organización.'],
];
export const URL_AFILIACION = ENLACES_OFICIALES[0][1];

const lit = (s: string) => `'${s.replace(/'/g, "''")}'`;

/** Fichas del programa para la migración 004: una por tema, sin segmentar por perfil. */
export function sqlFichasPrograma(): string {
  const filas = TEMAS.map((t) => {
    const numeros = t.medidas.map(([n]) => n).join(', ');
    return `(${[
      `prog26-${t.id}`,
      `Programa 2026 · ${t.titulo}`,
      'nacional',
      'Propuesta del programa',
      t.medidas.map(([n, x]) => `Medida ${n}: ${x}`).join(' '),
      AVISO_HOY,
      AVISO_FUTURO,
      `Propuesta de partido, no derecho reconocido. Lo que rige hoy se comprueba en: ${t.contraste[0]} (${t.contraste[1]}).`,
    ].map(lit).join(', ')}, '[]'::jsonb, ${lit(`Partido Popular · programa electoral 2026, medidas ${numeros}`)}, ${lit(PROGRAMA.url)}, ${lit(PROGRAMA.verificado)}, 'publicada')`;
  });
  return `
INSERT INTO fichas (id, titulo, ambito, etiqueta, que_dice, efecto_hoy, efecto_futuro, lectura, perfiles, fuente_titulo, fuente_url, revisada, estado) VALUES
${filas.join(',\n')}
ON CONFLICT (id) DO NOTHING;
`;
}
