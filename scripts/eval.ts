// Evaluaciones. Lo que no se mide no mejora: cada motor determinista tiene sus
// casos en eval/*.jsonl y un fallo aquí rompe `npm run check`.
import { readFileSync } from 'node:fs';
import { ELECCIONES, FUENTE_CENSO, FUENTE_MESA, FUENTE_VOTO, PAISES_ACUERDO, PAISES_VOTO, PLAZOS, leerVoto, puedoVotar, resumenVoto, situacionPlazo } from '../src/lib/voto';
import { decidir, evaluarHook, generarGuion, puntuar, revisarLimites, type PatronId } from '../src/lib/estudio';
import { FICHAS, OPORTUNIDADES } from '../src/lib/semilla';
import { manifiesto } from '../src/lib/orb-events';
import { leerActualidadPP, leerInforme, leerRss, temaDe } from '../src/lib/observador';
import { ENLACES_OFICIALES, PROGRAMA, TEMAS, TEMAS_POR_INTERES, sqlFichasPrograma, temasDe } from '../src/lib/programa';
import { INTERESES } from '../src/lib/textos';
import { relacionar, tituloTema } from '../src/lib/creadores';
import { huellaApoyo } from '../src/lib/propuestas';
import { GRUPOS, SECCIONES } from '../src/lib/secciones';
import { modoDe, rotuloDe } from '../src/lib/modo';

const lee = <T>(f: string): T[] => readFileSync(new URL(`../eval/${f}.jsonl`, import.meta.url), 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l) as T);
let fallos = 0;
const informe = (nombre: string, total: number, malos: string[]) => {
  fallos += malos.length;
  console.log(`${malos.length ? '✗' : '✓'} ${nombre}: ${total - malos.length}/${total}`);
  malos.forEach((m) => console.log(`    ${m}`));
};

// 1 · ¿Puedo votar?
{
  const casos = lee<{ caso: string; entrada: Parameters<typeof puedoVotar>[0]; espera: Record<string, unknown> }>('voto');
  const malos: string[] = [];
  for (const c of casos) {
    const r = puedoVotar(c.entrada) as unknown as Record<string, unknown>;
    for (const [k, v] of Object.entries(c.espera)) {
      const ok = k === 'plazo_contiene' ? String(r.plazo ?? '').includes(String(v)) : r[k] === v;
      if (!ok) malos.push(`${c.caso}: ${k} esperado ${JSON.stringify(v)}, obtenido ${JSON.stringify(k === 'plazo_contiene' ? r.plazo : r[k])}`);
    }
  }
  informe('voto', casos.length, malos);
}

// 2 · Rúbrica de hooks
{
  const casos = lee<{ hook: string; espera: string }>('hooks');
  informe('hooks', casos.length, casos.filter((c) => evaluarHook(c.hook).veredicto !== c.espera).map((c) => `«${c.hook}»: esperado ${c.espera}, obtenido ${evaluarHook(c.hook).veredicto} (${evaluarHook(c.hook).total})`));
}

// 3 · Límites duros
{
  const casos = lee<{ texto: string; ficha: boolean; espera: string[] }>('limites');
  const malos: string[] = [];
  for (const c of casos) {
    const r = revisarLimites(c.texto, { fichaVerificada: c.ficha }).map((a) => a.regla).sort();
    if (JSON.stringify(r) !== JSON.stringify([...c.espera].sort())) malos.push(`«${c.texto}»: esperado [${c.espera}], obtenido [${r}]`);
  }
  informe('límites', casos.length, malos);
}

// 4 · Ranking de oportunidades
{
  const casos = lee<{ caso: string; factores: Parameters<typeof puntuar>[0]; espera: string }>('ranking');
  informe('ranking', casos.length, casos.filter((c) => decidir(puntuar(c.factores)) !== c.espera).map((c) => `${c.caso}: esperado ${c.espera}, obtenido ${decidir(puntuar(c.factores))} (${puntuar(c.factores)})`));
}

// 5 · Guiones: cada oportunidad sembrada con ficha verificada genera un guion completo,
// bien escrito y que pasa sus propios límites.
{
  const candidatas = OPORTUNIDADES.filter((o) => FICHAS.find((f) => f[0] === o.ficha)?.[11] === 'publicada');
  const malos: string[] = [];
  for (const o of candidatas) {
    const f = FICHAS.find((x) => x[0] === o.ficha)!;
    const g = generarGuion({ titulo: o.titulo, patron: o.patron as PatronId, accion: o.accion, ficha: { id: f[0], titulo: f[1], etiqueta: f[3], que_dice: f[4], efecto_hoy: f[5], fuente_titulo: f[9] } });
    const texto = [...g.hooks, ...g.escenas.map((e) => `${e.pantalla} ${e.voz}`), g.cta].join(' ');
    const bloqueos = revisarLimites(texto, { fichaVerificada: true }).filter((a) => a.nivel === 'bloquea');
    if (bloqueos.length) malos.push(`${o.patron}: bloqueado por ${bloqueos.map((b) => b.regla)}`);
    if (g.hooks.length !== 3 || !g.cta || !g.fuente_en_pantalla.startsWith('Fuente')) malos.push(`${o.patron}: guion incompleto`);
    if (!g.hooks.some((h) => evaluarHook(h).veredicto === 'aprobado')) malos.push(`${o.patron}: ningún hook supera la rúbrica`);
    for (const h of g.hooks) {
      const abre = (h.match(/¿/g) ?? []).length, cierra = (h.match(/\?/g) ?? []).length;
      if (abre !== cierra) malos.push(`${o.patron}: interrogación sin pareja en «${h}»`);
      if (/\bespaña\b|\bmallorca\b|\b(de|sobre) (puedes|homologué)\b/.test(h)) malos.push(`${o.patron}: hook mal construido «${h}»`);
      if (h.split(/\s+/).length > 14) malos.push(`${o.patron}: hook de más de 14 palabras «${h}»`);
    }
    if (g.escenas.some((e) => e.voz.includes('…'))) malos.push(`${o.patron}: la voz se corta a media frase`);
    if (/logotipo del|voz de |rostro de /i.test(g.prompt_higgsfield)) malos.push(`${o.patron}: el encargo pide marca o persona real`);
  }
  informe('guiones', candidatas.length, malos);
}

// 6 · Orbe: cada evento del backend se traduce al estado esperado, y lo que no es una operación no la mueve.
{
  const casos = lee<{ evento: string; payload: Record<string, unknown>; espera: string | null }>('orbe');
  informe('orbe', casos.length, casos.filter((c) => (manifiesto(c.evento, c.payload)?.status ?? null) !== c.espera).map((c) => `${c.evento}: esperado ${c.espera}, obtenido ${manifiesto(c.evento, c.payload)?.status ?? null}`));
}

// 7 · Observador: lo leído es dato. Solo entran enlaces de la lista y nunca se ejecuta su texto.
{
  const casos = lee<{ caso: string; tipo: 'pp' | 'rss'; entrada: string; espera: { n: number; tema?: string | null; sin?: string } }>('observador');
  const malos: string[] = [];
  for (const c of casos) {
    const r = c.tipo === 'pp' ? leerActualidadPP(c.entrada) : leerRss(c.entrada);
    if (r.length !== c.espera.n) malos.push(`${c.caso}: esperaba ${c.espera.n}, obtuvo ${r.length}`);
    else if (r[0] && c.espera.tema !== undefined && temaDe(r[0].titulo) !== c.espera.tema) malos.push(`${c.caso}: tema ${temaDe(r[0].titulo)}`);
    else if (r[0] && c.espera.sin && r[0].titulo.includes(c.espera.sin)) malos.push(`${c.caso}: el título conserva ${c.espera.sin}`);
  }
  informe('observador', casos.length, malos);
}

// 8 · Programa 2026: cada tema lleva medidas numeradas, fuente https y ninguna segmentación; el menú no pierde secciones.
{
  const malos: string[] = [];
  const sql = sqlFichasPrograma();
  if (!/^https:\/\//.test(PROGRAMA.url)) malos.push('la fuente del programa no es https');
  for (const t of TEMAS) {
    if (!t.medidas.length) malos.push(`${t.id}: sin medidas`);
    if (!/^https:\/\//.test(t.contraste[1])) malos.push(`${t.id}: sin fuente de contraste`);
    for (const [n, x] of t.medidas) if (!String(n).match(/^\d+(–\d+)?$/) || x.length < 15 || x.length > 240) malos.push(`${t.id} · medida ${n}: número o longitud`);
    if (!sql.includes(`'prog26-${t.id}'`)) malos.push(`${t.id}: falta su ficha en la migración`);
  }
  if (sql.includes('[VERIFICAR]')) malos.push('hay texto sin verificar');
  if ((sql.match(/'\[\]'::jsonb/g) ?? []).length !== TEMAS.length) malos.push('alguna ficha del programa segmenta por perfil');
  if (!ENLACES_OFICIALES[0][1].startsWith('https://afiliado.pp.es/')) malos.push('la afiliación no apunta al canal del partido');
  for (const i of INTERESES) {
    if (!(i in TEMAS_POR_INTERES)) malos.push(`el interés «${i}» no tiene temas asignados`);
    for (const id of TEMAS_POR_INTERES[i] ?? []) if (!TEMAS.some((x) => x.id === id)) malos.push(`«${i}» apunta a un tema que no existe: ${id}`);
  }
  if (temasDe(['Vivienda', 'un interés inventado']).map((x) => x.id).join() !== 'vivienda') malos.push('temasDe no filtra bien');
  // Guía de PEPE en Creadores: una frase se relaciona con su tema; lo que no encaja es «tema nuevo», no un tema forzado.
  const primero = (t: string) => relacionar(t)[0]?.tema.id ?? null;
  const casos: [string, string | null][] = [
    ['El alquiler en mi barrio se lleva medio sueldo', 'vivienda'], ['Más plazas de FP en Inca para los jóvenes', 'educacion'],
    ['Que renovar los papeles de extranjería no tarde meses', 'inmigracion'], ['Bajar la cuota a los nuevos autónomos', 'autonomos'],
    ['No hay pediatra por las tardes en el centro de salud', 'sanidad'], ['Quiero pedir la nacionalidad y tardan años', 'nacionalidad'],
    ['Más policía en el barrio por los robos', 'seguridad'], ['Subir las pensiones mínimas', 'pensiones'],
    ['Preparo una fiesta con música', null], ['zzzz qqqq xxxx yyyy', null], ['', null],
    ['Prohibir las corridas de toros', null], ['Más carriles bici y menos coches', null], ['Quiero pagar con tarjeta Visa', null],
  ];
  for (const [t, esperado] of casos) if (primero(t) !== esperado) malos.push(`«${t}» debería ir a ${esperado ?? 'tema nuevo'} y va a ${primero(t) ?? 'tema nuevo'}`);
  // Inmigración y nacionalidad no se trocean: la guía no extrae medidas sueltas de esos temas.
  for (const r of [...relacionar('papeles de extranjería y arraigo'), ...relacionar('pedir la nacionalidad española')]) if ((r.tema.id === 'inmigracion' || r.tema.id === 'nacionalidad') && (r.medidas.length || !r.entero)) malos.push(`la guía extrae medidas sueltas de ${r.tema.id}`);
  // Las medidas que enseña la guía son las primeras del tema, en el orden del programa: no se eligen por parecido con la idea.
  const viv = relacionar('El alquiler en mi barrio se lleva medio sueldo').find((r) => r.tema.id === 'vivienda');
  if (!viv || viv.entero || JSON.stringify(viv.medidas) !== JSON.stringify(viv.tema.medidas.slice(0, 3))) malos.push('la guía tiene que enseñar las tres primeras medidas del tema, en su orden');
  // Líneas rojas de Creadores, leídas en el código porque ejecutarlas exige base de datos.
  const fuente = (r: string) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
  const tabla = fuente('src/lib/esquema.ts').match(/CREATE TABLE IF NOT EXISTS apoyos \(([\s\S]*?)\n\);/)?.[1] ?? '';
  if (!tabla || /persona|email|creado|timestamptz|actor/.test(tabla)) malos.push('la tabla de apoyos no puede llevar persona, correo ni fecha');
  const ruta = fuente('src/app/api/v1/mi-espacio/route.ts');
  const apoyar = ruta.slice(ruta.indexOf("c.accion === 'apoyar'"), ruta.indexOf("c.accion === 'retirar'"));
  if (!apoyar || /auditar\(|emitir\(|console\./.test(apoyar)) malos.push('apoyar no se audita ni se registra en ningún log: dejaría la lista de quién apoya qué');
  if (!/INSERT INTO apoyos \(propuesta_id, huella\)/.test(apoyar) || !/await participa\(\)/.test(apoyar)) malos.push('apoyar guarda solo propuesta y huella, y exige el consentimiento');
  if (!/estado = 'aprobado'/.test(ruta.slice(0, ruta.indexOf("c.accion === 'proponer'")))) malos.push('la ruta del miembro tiene que exigir perfil aprobado antes de cualquier acción');
  const pepeFuente = fuente('src/lib/pepe.ts');
  if (/INSERT INTO propuestas \(autor, texto\) VALUES/.test(pepeFuente)) malos.push('PEPE no guarda propuestas con el correo de quien escribe: guía a Creadores');
  if (relacionar('alquiler, impuestos, pensiones, sanidad, colegio y policía').length > 3) malos.push('la guía enseña como mucho tres temas');
  if (tituloTema(null) !== 'Tema nuevo' || tituloTema('vivienda') !== 'Vivienda') malos.push('tituloTema no nombra bien');
  // La huella de un apoyo no lleva el identificador de la persona y cambia con la persona y con la propuesta.
  const secretoPrevio = process.env.AUTH_SECRET;
  delete process.env.AUTH_SECRET;
  let sinSecreto = false;
  try { huellaApoyo(1, 'x'); } catch { sinSecreto = true; }
  if (!sinSecreto) malos.push('sin AUTH_SECRET no se puede calcular una huella de apoyo');
  process.env.AUTH_SECRET = secretoPrevio ?? 'secreto-solo-para-las-evaluaciones-0123456789';
  const h = huellaApoyo(7, '11111111-2222-3333-4444-555555555555');
  if (h !== huellaApoyo(7, '11111111-2222-3333-4444-555555555555') || h === huellaApoyo(8, '11111111-2222-3333-4444-555555555555') || h === huellaApoyo(7, '99999999-2222-3333-4444-555555555555') || /1111|5555/.test(h) || h.length < 24) malos.push('la huella de apoyo no es estable, única y opaca');
  const mapa = { 'Voto y censo': [], Nacionalidad: ['nacionalidad'], 'Homologación de títulos': ['inmigracion'], Vivienda: ['vivienda'], 'Empleo y autónomos': ['empleo', 'autonomos'], 'Familia y educación': ['familia', 'educacion'] };
  if (JSON.stringify(TEMAS_POR_INTERES) !== JSON.stringify(mapa)) malos.push('el mapa de intereses a temas ha cambiado sin cambiar su evaluación');
  {
    const acuerdo = puedoVotar({ nacionalidadEspanola: false, pasaporteUE: false, pais: 'Colombia', residenciaLegal: true, anosResidencia: 6 }).plazo;
    const ue = puedoVotar({ nacionalidadEspanola: false, pasaporteUE: true, pais: '', residenciaLegal: true, anosResidencia: 1 }).plazo;
    const s = (p: string | null, d: string) => { const x = situacionPlazo(p, d); return `${x.estado}:${x.dias}`; };
    if (s(acuerdo, '2026-11-30') !== 'no_abierto:1') malos.push(`plazo de acuerdo antes de abrir: ${s(acuerdo, '2026-11-30')}`);
    if (s(acuerdo, PLAZOS.acuerdoDesde) !== 'abierto:45') malos.push(`plazo de acuerdo el primer día: ${s(acuerdo, PLAZOS.acuerdoDesde)}`);
    if (s(acuerdo, PLAZOS.acuerdoHasta) !== 'abierto:0') malos.push(`plazo de acuerdo el último día: ${s(acuerdo, PLAZOS.acuerdoHasta)}`);
    if (s(acuerdo, '2027-01-16') !== 'cerrado:0') malos.push(`plazo de acuerdo vencido: ${s(acuerdo, '2027-01-16')}`);
    if (s(ue, PLAZOS.ueHasta) !== 'abierto:0' || s(ue, '2026-12-31') !== 'cerrado:0') malos.push('plazo de la UE mal situado');
    if (s(null, '2026-12-16') !== 'sin_plazo:0') malos.push('sin plazo no debe dar días');
    // La fecha que acompaña a cada estado: la de apertura antes de abrir y la de cierre después.
    if (situacionPlazo(acuerdo, '2026-11-30').fecha !== PLAZOS.acuerdoDesde) malos.push('antes de abrir, la fecha es la de apertura');
    if (situacionPlazo(acuerdo, '2026-12-16').fecha !== PLAZOS.acuerdoHasta || situacionPlazo(acuerdo, '2027-02-01').fecha !== PLAZOS.acuerdoHasta) malos.push('abierto o cerrado, la fecha es la de cierre');
    // Datos del INE contrastados el 16 de diciembre de 2026. Cambiarlos exige volver a la fuente y cambiar también esta tabla.
    const ine: Record<string, number> = { Bolivia: 5, 'Cabo Verde': 5, Chile: 5, Colombia: 5, Corea: 5, Ecuador: 5, Islandia: 5, Noruega: 3, 'Nueva Zelanda': 5, Paraguay: 5, Perú: 5, 'Reino Unido': 3, 'Trinidad y Tobago': 5 };
    if (JSON.stringify(Object.entries(PAISES_ACUERDO).sort()) !== JSON.stringify(Object.entries(ine).sort())) malos.push('la tabla de países con acuerdo no coincide con la del INE');
    if (JSON.stringify([PLAZOS.acuerdoDesde, PLAZOS.acuerdoHasta, PLAZOS.ueHasta, ELECCIONES.municipales]) !== JSON.stringify(['2026-12-01', '2027-01-15', '2026-12-30', '2027-05-23'])) malos.push('plazos o fecha de las municipales distintos de los del INE');
    if (FUENTE_VOTO.url !== 'https://www.ine.es/dyngs/CEL/index.htm?cid=383' || FUENTE_CENSO.url !== 'https://sede.ine.gob.es/tramite/censo_electoral/' || FUENTE_MESA.url !== 'https://www.ine.es/dyngs/CEL/index.htm?cid=53') malos.push('alguna fuente oficial del camino ha cambiado de dirección');
    for (const p of Object.keys(ine)) if (!PAISES_VOTO.includes(p)) malos.push(`${p} tiene acuerdo y no está en el desplegable`);
    // La vía de dos años para la nacionalidad es solo para iberoamericanos: no se le dice a quien no lo es.
    const corto = (pais: string) => puedoVotar({ nacionalidadEspanola: false, pasaporteUE: false, pais, residenciaLegal: true, anosResidencia: 2 }).camino;
    for (const p of ['Reino Unido', 'Noruega', 'Islandia', 'Corea', 'Nueva Zelanda', 'Cabo Verde', 'Trinidad y Tobago']) if (/dos años/.test(corto(p))) malos.push(`a ${p} se le promete la nacionalidad con dos años`);
    for (const p of ['Perú', 'Colombia', 'Bolivia']) if (!/dos años/.test(corto(p))) malos.push(`a ${p} no se le dice la vía de la nacionalidad`);
    // PEPE y el camino cuentan lo mismo: todos los países, el plazo de la UE y fechas escritas para personas.
    const rv = resumenVoto();
    for (const p of Object.keys(ine)) if (!rv.includes(p)) malos.push(`el resumen de PEPE no nombra ${p}`);
    const cinco = rv.slice(rv.indexOf('Con cinco años'), rv.indexOf('Con tres:'));
    const tres = rv.slice(rv.indexOf('Con tres:'), rv.indexOf('Tu caso'));
    for (const [p, a] of Object.entries(ine)) if ((a === 3 ? tres : cinco).includes(p) === false || (a === 3 ? cinco : tres).includes(p)) malos.push(`el resumen de PEPE pone a ${p} en el grupo de años equivocado`);
    if (/ya terminó/.test(resumenVoto('2026-12-16')) || (resumenVoto('2026-12-31').match(/ya terminó/g) ?? []).length !== 1 || (resumenVoto('2027-01-16').match(/ya terminó/g) ?? []).length !== 2) malos.push('el resumen de PEPE no dice bien qué plazos han terminado');
    // PEPE responde con ese resumen y no con un texto propio: se mira su código porque responder exige base de datos.
    const pepe = readFileSync(new URL('../src/lib/pepe.ts', import.meta.url), 'utf8');
    if (!pepe.includes('resumenVoto(hoyMadrid())') || /Paraguay|acuerdoDesde|acuerdoHasta/.test(pepe)) malos.push('PEPE vuelve a escribir por su cuenta los datos de voto');
    // Lo que se cuenta cuando el plazo cierra, igual en el camino y en «¿Puedo votar?».
    const rAcuerdo = puedoVotar({ nacionalidadEspanola: false, pasaporteUE: false, pais: 'Colombia', residenciaLegal: true, anosResidencia: 6 });
    const rUe = puedoVotar({ nacionalidadEspanola: false, pasaporteUE: true, pais: '', residenciaLegal: true, anosResidencia: 1 });
    const rNac = puedoVotar({ nacionalidadEspanola: true, pasaporteUE: false, pais: '', residenciaLegal: true, anosResidencia: 0 });
    if (rAcuerdo.via !== 'acuerdo' || rUe.via !== 'ue' || rNac.via !== 'nacional') malos.push('la vía del voto no se identifica bien');
    const abierto = leerVoto(rAcuerdo, '2026-12-16');
    if (abierto.etiqueta !== 'Con un trámite' || !abierto.tramiteAbierto || abierto.aviso || abierto.nota !== 'Quedan 30 días de plazo.') malos.push(`acuerdo con plazo abierto: ${JSON.stringify(abierto)}`);
    const cerA = leerVoto(rAcuerdo, '2027-01-16');
    if (cerA.etiqueta !== 'Plazo cerrado' || cerA.tramiteAbierto || !cerA.aviso || !/desestima/.test(cerA.nota ?? '') || !/15 de enero de 2027/.test(cerA.nota ?? '')) malos.push(`acuerdo con plazo cerrado: ${JSON.stringify(cerA)}`);
    const cerU = leerVoto(rUe, '2026-12-31');
    if (cerU.etiqueta !== 'Plazo cerrado' || cerU.tramiteAbierto || !/sigue vigente/.test(cerU.nota ?? '') || /desestima/.test(cerU.nota ?? '')) malos.push(`UE con plazo cerrado: ${JSON.stringify(cerU)}`);
    if (leerVoto(rUe, '2026-12-30').nota !== 'El plazo termina hoy.') malos.push('el último día de la UE debe decir que termina hoy');
    const nac = leerVoto(rNac, '2027-01-16');
    if (nac.etiqueta !== 'Sí' || nac.nota !== null || nac.aviso) malos.push(`con nacionalidad no hay plazo que avisar: ${JSON.stringify(nac)}`);
    const pasadas = leerVoto(rNac, '2027-05-24');
    if (!pasadas.celebradas || !/ya se celebraron/.test(pasadas.nota ?? '') || leerVoto(rNac, '2027-05-23').celebradas) malos.push('pasado el día de votación hay que decir que ya se celebraron, y no antes');
    if (!rv.includes('30 de diciembre de 2026') || !rv.includes('15 de enero de 2027') || !rv.includes('23 de mayo de 2027') || /\d{4}-\d{2}-\d{2}/.test(rv)) malos.push('el resumen de PEPE no da las fechas completas o las da en ISO');
  }
  const enMenu = GRUPOS.flatMap((g) => g.codigos);
  for (const s of SECCIONES) if (enMenu.filter((c) => c === s.codigo).length !== 1) malos.push(`la sección ${s.codigo} no está exactamente una vez en el menú`);
  informe('programa y menú', TEMAS.length + SECCIONES.length + 4, malos);
}

// 9 · Resumen con modelo: la respuesta del modelo es dato. Solo valen índices de la lista y una frase en texto plano.
{
  const items = [{ titulo: 'Titular uno', url: 'https://www.pp.es/actualidad/articulos/uno/' }, { titulo: 'Titular dos', url: 'https://www.pp.es/actualidad/articulos/dos/' }];
  const malos: string[] = [];
  const bien = leerInforme('Aquí va: [{"i":1,"porque":"El partido anuncia una reforma de vivienda."},{"i":0,"porque":"Se convoca la sesión de investidura."}]', items);
  if (bien.length !== 2 || bien[0].url !== items[1].url || bien[0].titulo !== 'Titular dos') malos.push('no respeta el orden o los datos de la base');
  const sucio = leerInforme('[{"i":0,"porque":"<script>x</script> mira https://malo.example/ya esto es importante","url":"https://malo.example"},{"i":7,"porque":"índice que no existe en la lista"},{"i":0,"porque":"repetido con el mismo índice"}]', items);
  if (sucio.length !== 1 || /<|https?:/.test(sucio[0].porque) || sucio[0].url !== items[0].url) malos.push('deja pasar HTML, enlaces o índices inventados');
  if (leerInforme('no es json', items).length !== 0 || leerInforme('{"i":0}', items).length !== 0) malos.push('acepta una respuesta que no es una lista');
  if (leerInforme(JSON.stringify(Array.from({ length: 9 }, () => ({ i: 0, porque: 'frase suficientemente larga' }))), items).length !== 1) malos.push('no deduplica');
  const prosa = leerInforme('Mis elegidos [ver abajo]: [{"i":0,"porque":"Se convoca la sesión de investidura en el Congreso."}] y nada más [fin].', items);
  if (prosa.length !== 1 || prosa[0].url !== items[0].url) malos.push('un corchete en la prosa anula el resumen');
  const dominio = leerInforme('[{"i":1,"porque":"Mira www.malo.example/oferta para saber más de la reforma."}]', items);
  if (dominio.length !== 1 || /malo\.example/.test(dominio[0].porque)) malos.push('deja pasar un dominio sin https');
  informe('resumen con modelo', 6, malos);
}

// 10 · Modo: lo desconocido es demo; solo el oficial va sin aviso; la comunidad siempre dice que no es un canal oficial.
{
  const malos: string[] = [];
  for (const [v, m] of [[undefined, 'demo'], ['', 'demo'], ['OFICIAL', 'demo'], ['abierto', 'demo'], ['comunidad', 'comunidad'], ['oficial', 'oficial']] as const)
    if (modoDe(v) !== m) malos.push(`AGORA_MODO=${v} debería ser ${m}`);
  if (!/no es un canal oficial del Partido Popular/.test(rotuloDe('comunidad') ?? '')) malos.push('la comunidad pierde su aviso de independencia');
  if (/demo/i.test(rotuloDe('comunidad') ?? '')) malos.push('la comunidad sigue diciendo demo');
  if (!/no oficial/.test(rotuloDe('demo') ?? '')) malos.push('la demo pierde su rótulo');
  if (rotuloDe('oficial') !== null) malos.push('el oficial no debería llevar rótulo');
  informe('modo', 10, malos);
}

if (fallos) { console.error(`\n${fallos} evaluaciones fallan.`); process.exit(1); }
console.log('\nTodas las evaluaciones pasan.');
