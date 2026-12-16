// Pruebas de integración y de extremo a extremo contra una app arrancada.
// Uso: BASE=http://localhost:3000 OWNER_EMAIL=… OWNER_PASSWORD=… npm run e2e
// Necesita una base de demo recién sembrada (arranca la app justo antes): las pruebas consumen los datos de semilla.
// Comprueba control de acceso, el circuito editorial con su puerta humana, la
// gestión de miembros, el flujo de eventos SSE, la secuencia de estados de la orbe,
// el programa 2026 y el Observador.
const B = process.env.BASE ?? 'http://localhost:3000';
let cookie = '';
let fallos = 0;
const ok = (cond, nombre, detalle = '') => { if (!cond) fallos += 1; console.log(`${cond ? '✓' : '✗'} ${nombre}${cond ? '' : ` — ${detalle}`}`); };
const cab = (extra = {}) => ({ origin: B, cookie, ...extra });
const op = async (codigo, carga = {}) => { const r = await fetch(`${B}/api/v1/operaciones/${codigo}`, { method: 'POST', headers: cab({ 'content-type': 'application/json' }), body: JSON.stringify(carga) }); return { status: r.status, ...(await r.json()) }; };
const json = async (ruta, init = {}) => { const r = await fetch(B + ruta, { ...init, headers: cab(init.headers) }); return { status: r.status, cuerpo: await r.json().catch(() => null) }; };

// Escucha el flujo SSE durante `ms` y devuelve los eventos recibidos.
async function escucha(ms, desde) {
  const ctl = new AbortController();
  const r = await fetch(`${B}/api/v1/eventos${desde !== undefined ? `?desde=${desde}` : ''}`, { headers: cab(), signal: ctl.signal });
  const eventos = [];
  const lector = r.body.getReader();
  const dec = new TextDecoder();
  let resto = '';
  const fin = setTimeout(() => ctl.abort(), ms);
  try {
    for (;;) {
      const { value, done } = await lector.read();
      if (done) break;
      resto += dec.decode(value, { stream: true });
      const bloques = resto.split('\n\n');
      resto = bloques.pop();
      for (const b of bloques) { const d = b.split('\n').find((l) => l.startsWith('data: ')); if (d) eventos.push(JSON.parse(d.slice(6))); }
    }
  } catch { /* fin por tiempo */ }
  clearTimeout(fin);
  return { status: r.status, tipo: r.headers.get('content-type'), eventos };
}

// 1 · Control de acceso
ok((await json('/api/health')).cuerpo?.ok === true, 'salud');
ok((await json('/api/v1/estado')).status === 401, 'estado exige sesión');
ok((await fetch(`${B}/api/v1/eventos`)).status === 401, 'el flujo de eventos exige sesión');
ok((await op('05.01')).status === 401, 'las operaciones exigen sesión');
{
  const r = await fetch(`${B}/api/auth/entrar`, { method: 'POST', redirect: 'manual', headers: { origin: B, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ email: process.env.OWNER_EMAIL, clave: process.env.OWNER_PASSWORD }) });
  cookie = (r.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ');
  ok(r.status === 303 && cookie.includes('agora_sesion'), 'entrada del owner');
}
ok((await fetch(`${B}/api/v1/operaciones/05.01`, { method: 'POST', headers: { cookie, origin: 'https://otro.example', 'content-type': 'application/json' }, body: '{}' })).status === 403, 'origen ajeno rechazado');

// 2 · Orbe: un mensaje a PEPE produce la secuencia real recibir → consultar → responder
{
  const antes = (await escucha(700)).eventos.length;
  const oyendo = escucha(6500);
  await new Promise((r) => setTimeout(r, 500));
  const r = await json('/api/v1/pepe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mensaje: '¿Qué pasa con la homologación de mi título?' }) });
  const { status, tipo, eventos } = await oyendo;
  const sec = eventos.filter((e) => e.event_type.startsWith('pepe.')).map((e) => e.orb?.status);
  ok(status === 200 && tipo.startsWith('text/event-stream'), 'SSE abierto');
  ok(antes === 0, 'el flujo no repite historia al conectar', `${antes} eventos`);
  ok(r.cuerpo?.texto?.includes('inteligencia artificial'), 'PEPE se identifica como IA');
  ok(JSON.stringify(sec) === JSON.stringify(['receiving', 'consulting_official_source', 'manifesting']), 'secuencia de la orbe', JSON.stringify(sec));
  const e = eventos[0] ?? {};
  ok(['event_id', 'event_type', 'schema_version', 'correlation_id', 'source', 'timestamp', 'authorized_scope', 'payload', 'processing_status'].every((k) => k in e), 'contrato mínimo de eventos');
  ok(new Set(eventos.filter((x) => x.event_type.startsWith('pepe.')).map((x) => x.correlation_id)).size === 1, 'una sola correlación por mensaje');
}

// 3 · Circuito editorial con puerta humana
{
  await op('07.20');
  ok((await op('07.04', { oportunidad_id: 4 })).status === 400, 'no se genera desde una ficha sin verificar');
  const g = await op('07.04', { oportunidad_id: 1 });
  const id = g.resultado?.pieza_id;
  ok(g.status === 200 && g.resultado.estado === 'pendiente_aprobacion', 'guion generado y en espera');
  ok((await op('07.06', { pieza_id: id, cuando: '2027-01-10T19:30' })).status === 400, 'no se programa sin aprobar');
  ok((await op('07.05', { pieza_id: id, decision: 'rechazar' })).status === 400, 'rechazar exige motivo');
  ok((await op('07.05', { pieza_id: id, decision: 'aprobar' })).resultado?.estado === 'aprobada', 'aprobación humana');
  ok((await op('07.06', { pieza_id: id, cuando: '2027-01-10T19:30' })).status === 200, 'programada');
  const pub = await op('07.07', { pieza_id: id });
  ok(pub.resultado?.instagram === 'publicada_simulada' && /borrador/.test(pub.resultado?.difusion ?? ''), 'publicación simulada y difusión en borrador');
  ok((await op('19.05', { correo_id: 1 })).status === 400, 'no se envía un correo sin aprobar');
}

// 4 · Afiliados: alta en espera, aprobación, edición y borrado
{
  const alta = await json('/api/v1/alta', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nombre: 'Ana Prueba Demo', intereses: ['Vivienda'], finalidades: { comunicaciones_politicas: true } }) });
  ok(alta.cuerpo?.ok === true, 'alta');
  ok((await json('/api/v1/alta', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nombre: 'Ana Prueba Demo', finalidades: {} }) })).status === 400, 'sin consentimiento no hay alta');
  const lista = (await op('05.01')).resultado.personas;
  ok(lista.some((p) => p.nombre === 'Ana Prueba Demo'), 'el perfil aparece en el panel');
  const estado = (await json('/api/v1/estado')).cuerpo;
  ok(estado.pendientes.some((p) => p.tipo === 'afiliado' && p.titulo === 'Ana Prueba Demo'), 'el perfil nuevo espera aprobación');
  const html = await (await fetch(`${B}/consola/afiliados`, { headers: cab() })).text();
  const id = html.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g)?.[0];
  ok(!!id, 'la sección Afiliados VIP responde');
  if (id) {
    ok((await op('05.04', { persona_id: id, decision: 'aprobar' })).resultado?.estado === 'aprobado', 'aprobar afiliado');
    // 3.2.0 · El espacio del miembro aprobado es un camino guiado y solo enseña los temas que la persona eligió.
    const esp = await (await fetch(`${B}/mi-espacio`, { headers: cab() })).text();
    ok(esp.includes('Tu camino para poder votar') && /Pregunta (<!-- -->)?1/.test(esp) && esp.includes('¿Tienes la nacionalidad española?'), 'el HTML del espacio del miembro trae el camino en su primera pregunta (el recorrido lo prueba e2e:camino)', `${esp.length} bytes`);
    ok(esp.includes('/programa#vivienda') && !esp.includes('/programa#sanidad'), 'con «Vivienda» marcada, el espacio enlaza ese tema y no los demás');
    ok(!/Tu participación/.test(esp), 'no vuelve la barra «Tu participación»');
    ok((await op('05.05', { persona_id: id, nombre: 'Ana Prueba Editada', telefono: '+34 600 000 000' })).status === 200, 'editar afiliado');
    ok((await op('05.06', { persona_id: id })).resultado?.estado === 'borrado', 'borrar afiliado');
  }
  ok((await json('/api/v1/baja', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ e: 'demo1@agora.invalid', t: 'falsa' }) })).status === 400, 'baja con firma falsa rechazada');
}

// 5 · Pantallas nuevas y herramientas de n8n protegidas
for (const s of ['observatorio', 'workstations', 'cumplimiento', 'estudio-viral']) ok((await fetch(`${B}/consola/${s}`, { headers: cab() })).status === 200, `pantalla ${s}`);
ok((await fetch(`${B}/api/v1/pepe/herramientas/buscar_programa`, { method: 'POST', body: '{}' })).status === 401, 'herramientas de n8n exigen token');

// 6 · Incremento 2: privacidad pública, programa, alta sin firma y Observador
ok((await fetch(`${B}/privacidad`)).status === 200, 'la privacidad se lee sin sesión');
{
  const r = await fetch(`${B}/programa`, { redirect: 'manual' });
  ok(r.status >= 300 && r.status < 400, 'en demo el programa pide sesión');
  const h = await (await fetch(`${B}/programa`, { headers: cab() })).text();
  ok(/Medida (<!-- -->)?141/.test(h) && h.includes('afiliado.pp.es'), 'el programa cita medidas y el canal oficial de afiliación');
  const fichas = (await op('01.05', { pregunta: 'nacionalidad Hispanidad requisitos' })).resultado?.fichas ?? [];
  ok(fichas.some((f) => f.id === 'prog26-nacionalidad' && f.etiqueta === 'Propuesta del programa'), 'PEPE encuentra la ficha del programa como propuesta');
  const ids = async (pregunta) => ((await op('01.05', { pregunta })).resultado?.fichas ?? []).map((f) => f.id);
  ok((await ids('Hola, buenos días')).length === 0, 'un saludo no devuelve una ficha del programa');
  ok((await ids('¿Puedo traer a mi familia a España?'))[0] === 'reagrupacion', 'una pregunta concreta sigue llegando a su ficha específica', (await ids('¿Puedo traer a mi familia a España?')).join(','));
  ok(/Medida (<!-- -->)?43/.test(h) && /Medida (<!-- -->)?46/.test(h) && h.includes('empadronado'), 'inmigración va completa, con sus medidas restrictivas');
  const rafaga = await Promise.all(Array.from({ length: 12 }, () => fetch(`${B}/api/v1/observador`).then((r) => r.json())));
  ok(rafaga.filter((r) => r.omitida === false).length <= 1, 'doce llamadas simultáneas sin sesión no son doce pasadas', JSON.stringify(rafaga.map((r) => r.omitida)));
  const alta = await json('/api/v1/alta', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nombre: 'Prueba Sin Firma', finalidades: { informacion_civica: true }, interesAfiliacion: true, firmaNombre: 'Prueba Sin Firma', aceptaFirma: true }) });
  ok(alta.status === 200 && !('firma' in (alta.cuerpo ?? {})), 'el alta ya no firma interés en afiliarse', JSON.stringify(alta.cuerpo));
  const obs = await op('23.01');
  ok(obs.status === 200 && Array.isArray(obs.resultado?.lecturas) && obs.resultado.lecturas.length === 2, 'el Observador ejecuta sus dos lecturas y dice el resultado', JSON.stringify(obs.resultado));
  const est = (await json('/api/v1/estado')).cuerpo;
  ok(est?.novedades && est.novedades.ultima !== null && typeof est.novedades.ok === 'boolean', 'Visión de Control recibe el estado real del Observador');
  ok(!est?.embudo?.some((x) => /afiliarse/i.test(x.etapa)), 'el embudo no cuenta interés en afiliarse');
  ok((await fetch(`${B}/consola/programa`, { headers: cab() })).status === 200, 'pantalla programa');
}

// La consola no entrega datos sin sesión: ni en el cuerpo de la redirección, ni siguiéndola, ni pidiendo el fragmento RSC.
for (const [nombre, cabeceras, seguir] of [['cuerpo de la redirección', {}, 'manual'], ['navegación completa', {}, 'follow'], ['fragmento RSC', { RSC: '1' }, 'follow']]) {
  for (const ruta of ['/consola', '/consola/afiliados', '/consola/comunidad', '/consola/correo']) {
    const r = await fetch(`${B}${ruta}`, { redirect: seguir, headers: cabeceras });
    const cuerpo = await r.text();
    if (/@agora\.invalid|Ana Prueba|demo\d@|owner@/.test(cuerpo)) { ok(false, `la consola no entrega datos sin sesión (${nombre})`, `${ruta} · ${r.status} · ${cuerpo.length} bytes`); break; }
    if (ruta === '/consola/correo') ok(true, `la consola no entrega datos sin sesión (${nombre})`);
  }
}
ok((await op('05.07')).resultado?.estado === 'retirados', 'el owner retira los perfiles de prueba');
{
  const salud = (await json('/api/health')).cuerpo;
  const paquete = JSON.parse((await import('node:fs')).readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  ok(salud?.version === paquete, '/api/health da la misma versión que package.json', `${JSON.stringify(salud)} · paquete ${paquete}`);
}

console.log(fallos ? `\n${fallos} comprobaciones fallan.` : '\nTodas las comprobaciones pasan.');
process.exit(fallos ? 1 : 0);
