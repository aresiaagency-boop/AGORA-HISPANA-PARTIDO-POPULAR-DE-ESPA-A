// Recorrido real de «Creadores de propuestas» y del CRM de Dirección, en navegador, con dos sesiones: un miembro y el owner.
// Uso: app en demo RECIÉN arrancada, con ALTA_LISTA_PRUEBA=demo1@agora.invalid y AUTH_SECRET, OWNER_EMAIL y OWNER_PASSWORD exportados.
//      BASE=http://localhost:3000 npm run e2e:creadores      (CAPTURAS=/ruta guarda capturas)
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const B = process.env.BASE ?? 'http://localhost:3000';
const CAP = process.env.CAPTURAS;
let fallos = 0;
const ok = (c, n, d = '') => { if (!c) fallos += 1; console.log(`${c ? '✓' : '✗'} ${n}${c ? '' : ` — ${String(d).slice(0, 300)}`}`); };
const galleta = execSync(`npx tsx -e "import { sellar } from './src/lib/auth'; console.log(sellar({ email: 'demo1@agora.invalid', nombre: 'Persona', rol: 'persona', via: 'google' }, 3600))"`, { encoding: 'utf8' }).trim().split('\n').pop();
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const plano = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ');

// Sesión del owner (contraseña: solo existe en demo) para moderar.
const cOwner = await b.newContext({ viewport: { width: 1440, height: 900 } });
const po = await cOwner.newPage();
await po.goto(B + '/entrar');
await po.fill('input[name=email]', process.env.OWNER_EMAIL); await po.fill('input[name=clave]', process.env.OWNER_PASSWORD);
await Promise.all([po.waitForURL('**/consola'), po.click('button:has-text("Entrar")')]);
const op = async (codigo, data = {}) => { const r = await cOwner.request.post(`${B}/api/v1/operaciones/${codigo}`, { data, headers: { origin: B } }); return { status: r.status(), cuerpo: await r.json().catch(() => null) }; };

// Sesión de un miembro aprobado.
const cM = await b.newContext({ viewport: { width: 390, height: 844 } });
await cM.addCookies([{ name: 'agora_sesion', value: galleta, url: B, httpOnly: true }]);
const p = await cM.newPage();
const errores = [];
p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text().slice(0, 160)); });
await p.goto(B + '/creadores'); await p.waitForTimeout(900);

let t = await plano(p.locator('main'));
ok(t.includes('Creadores de propuestas') && /4 propuestas publicadas/.test(t) && /17 apoyos/.test(t) && /3 de 12/.test(t), 'la cabecera cuenta lo que hay en la base: 4 publicadas, 17 apoyos, 3 temas', t.slice(0, 400));
const primera = await plano(p.locator('#ranking .propuesta').first());
ok(primera.includes('Más citas de extranjería en Palma') && primera.includes('7 apoyos'), 'el ranking va de más a menos apoyada', primera);
ok(await p.locator('#temas .barra-fila').count() === 12, 'los doce temas del programa salen siempre, con o sin propuestas');
const anchos = await p.locator('#temas .barra-fila').evaluateAll((fs) => Object.fromEntries(fs.map((f) => [f.querySelector('.nombre').textContent, [f.querySelector('.valor').textContent, Math.round(f.querySelector('.pista i').getBoundingClientRect().width)]])));
ok(anchos['Inmigración y extranjería'][0] === '10' && anchos['Vivienda'][0] === '5' && anchos['Pensiones'][0] === '0' && anchos['Pensiones'][1] === 0 && anchos['Inmigración y extranjería'][1] > anchos['Vivienda'][1], 'las barras por tema salen de los apoyos reales; un tema sin propuestas queda a cero', JSON.stringify(anchos));

// Guía de PEPE: mientras se escribe no sale nada del dispositivo.
const salidas = [];
// Solo se admiten las precargas de páginas conocidas, sin más parámetro que `_rsc`. Lo demás cuenta como salida.
const vigila = (r) => { const u = new URL(r.url()); const conocida = /^\/(_next\/.*|programa|mi-espacio|creadores|privacidad|alta|entrar|servicios|puedo-votar)?$/.test(u.pathname) && [...u.searchParams.keys()].every((k) => k === '_rsc'); if (r.method() !== 'GET' || u.origin !== new URL(B).origin || !conocida) salidas.push(`${r.method()} ${u.pathname}${u.search}`); };
p.on('request', vigila);
const idea = p.locator('.creador textarea').first();
await idea.fill('El alquiler en mi barrio se lleva medio sueldo'); await p.waitForTimeout(300);
t = await plano(p.locator('.creador'));
ok(t.includes('Guía de PEPE') && t.includes('Vivienda') && /Medida \d+/.test(t) && t.includes('Ver el tema entero'), 'PEPE relaciona la frase con Vivienda y enseña medidas del programa con su número', t.slice(0, 500));
await idea.fill('Que renovar los papeles de extranjería no tarde meses'); await p.waitForTimeout(300);
t = await plano(p.locator('.creador'));
ok(t.includes('Inmigración y extranjería') && t.includes('Este tema se lee entero') && !/Medida \d+/.test(t), 'inmigración no se trocea: la guía manda al tema entero', t.slice(0, 500));
await idea.fill('zzzz qqqq xxxx yyyy wwww'); await p.waitForTimeout(300);
ok((await plano(p.locator('.creador'))).includes('tema nuevo'), 'lo que no encaja en el programa es un tema nuevo, y sigue adelante');
await idea.fill('El alquiler en mi barrio se lleva medio sueldo'); await p.waitForTimeout(300);
ok(salidas.length === 0, 'mientras se escribe la idea no sale ninguna petición con ella', salidas.join(' · '));
p.off('request', vigila);
if (CAP) await p.screenshot({ path: `${CAP}/creadores-guia-movil.png` });

await p.getByRole('button', { name: 'Darle forma' }).click(); await p.waitForTimeout(300);
ok(await p.locator('.creador select').first().inputValue() === 'vivienda', 'el tema llega elegido según la idea, y se puede cambiar');
const enviar = p.getByRole('button', { name: 'Enviar a Dirección' });
ok(await enviar.isDisabled(), 'sin marcar el consentimiento no se puede enviar');
// El texto del consentimiento se tiene que poder leer: dentro del panel, junto a su casilla, a 390 y a 320.
for (const ancho of [390, 320]) {
  await p.setViewportSize({ width: ancho, height: 800 }); await p.waitForTimeout(1000); // deja asentarse la onda del último toque
  const m = await p.evaluate(() => { const l = document.querySelector('.creador label.marca-casilla'); const c = l.querySelector('input').getBoundingClientRect(); const t = l.querySelector('span').getBoundingClientRect(); const pn = document.querySelector('#crear').getBoundingClientRect(); return { casilla: Math.round(c.width), texto: Math.round(t.width), dentro: t.left >= pn.left && t.right <= pn.right + 1, doc: document.documentElement.scrollWidth, palabras: l.querySelector('span').textContent.length }; });
  ok(m.casilla <= 30 && m.texto >= 180 && m.dentro && m.doc <= ancho && m.palabras > 100, `a ${ancho} px el consentimiento se lee entero junto a su casilla, con el formulario abierto`, JSON.stringify(m));
}
await p.setViewportSize({ width: 390, height: 844 });
if (CAP) await p.screenshot({ path: `${CAP}/creadores-formulario-movil.png`, fullPage: true });
await p.locator('.creador input').first().fill('Alquiler asequible para quien trabaja en el barrio');
await p.locator('.creador input[type=checkbox]').check();
const [resp] = await Promise.all([p.waitForResponse((r) => r.url().includes('/api/v1/mi-espacio')), enviar.click()]);
const pid = (await resp.json()).propuesta_id;
await p.waitForTimeout(900);
ok((await plano(p.locator('.creador'))).includes('Recibida') && Number.isInteger(pid), 'la propuesta queda recibida, a la espera de Dirección');
t = await plano(p.locator('#mias'));
ok(t.includes('Alquiler asequible para quien trabaja en el barrio') && t.includes('En revisión'), 'aparece en «Tus propuestas» como en revisión', t);
ok(!(await plano(p.locator('#ranking'))).includes('Alquiler asequible para quien trabaja'), 'no sale en el ranking hasta que Dirección la publica');

// Dirección la ve en su bandeja, con autor, y la publica.
await po.goto(B + '/consola/voz'); await po.waitForTimeout(700);
t = await plano(po.locator('main'));
ok(/por revisar/i.test(t) && t.includes('Alquiler asequible para quien trabaja en el barrio') && t.includes('demo1@agora.invalid') && /apoyos por tema/i.test(t), 'Dirección ve la propuesta con su autor, y las estadísticas por tema', t.slice(0, 300));
if (CAP) await po.screenshot({ path: `${CAP}/direccion-creadores.png`, fullPage: true });
ok((await op('13.02', { propuesta_id: pid, decision: 'publicar' })).cuerpo?.resultado?.estado === 'publicada', 'Dirección publica y queda registrado');

await p.reload(); await p.waitForTimeout(800);
const mia = p.locator('#ranking .propuesta', { hasText: 'Alquiler asequible para quien trabaja en el barrio' });
ok(await mia.count() === 1 && (await plano(mia)).includes('0 apoyos') && (await plano(mia)).includes('es tuya') && !(await plano(mia)).includes('demo1'), 'publicada, sale en el ranking sin el nombre de su autor');
await mia.getByRole('button', { name: 'Apoyar' }).click(); await p.waitForTimeout(900);
ok((await plano(p.locator('#ranking .propuesta', { hasText: 'Alquiler asequible para quien trabaja en el barrio' }))).includes('1 apoyo'), 'apoyar suma uno');
const citas = () => p.locator('#ranking .propuesta', { hasText: 'Más citas de extranjería en Palma' });
await citas().getByRole('button', { name: 'Apoyar' }).click(); await p.waitForTimeout(900);
ok((await plano(citas())).includes('8 apoyos') && (await plano(citas())).includes('Apoyada'), 'apoyar la propuesta de otro miembro la sube a 8');
await citas().getByRole('button', { name: /quitar mi apoyo/ }).click(); await p.waitForTimeout(900);
ok((await plano(citas())).includes('7 apoyos'), 'el apoyo se puede retirar');
await citas().getByRole('button', { name: 'Apoyar' }).click(); await p.waitForTimeout(900);
if (CAP) { await p.screenshot({ path: `${CAP}/creadores-ranking-movil.png` }); await p.locator('#temas').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${CAP}/creadores-temas-movil.png` }); }
for (const ancho of [390, 320]) {
  await p.setViewportSize({ width: ancho, height: 700 }); await p.waitForTimeout(500);
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= ancho, `sin desborde horizontal a ${ancho} px`);
}
await p.setViewportSize({ width: 390, height: 844 });

// Ficha electoral en el espacio del miembro y reflejo en el CRM de Dirección.
await p.goto(B + '/mi-espacio'); await p.waitForTimeout(800);
await p.locator('#ficha input').fill('Sección 004, mesa U, CEIP Es Pont');
await p.locator('#ficha').getByRole('button', { name: 'Guardar' }).click(); await p.waitForTimeout(900);
ok((await plano(p.locator('#ficha'))).includes('Guardado') && (await plano(p.locator('#creadores'))).includes('Más citas de extranjería en Palma'), 'el miembro anota su mesa y colegio, y ve la entrada a Creadores con lo más apoyado');
if (CAP) { await p.locator('#ficha').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${CAP}/ficha-electoral-movil.png` }); }
await po.goto(B + '/consola/afiliados'); await po.waitForTimeout(800);
t = await plano(po.locator('main'));
ok(/crm de la comunidad/i.test(t) && /por municipio/i.test(t) && /por país de origen/i.test(t) && /intereses marcados/i.test(t) && /consentimientos vigentes/i.test(t), 'Miembros abre con el CRM de Dirección', t.slice(0, 300));
ok(t.includes('Sección 004, mesa U, CEIP Es Pont') && t.includes('Alquiler asequible para quien trabaja en el barrio') && /participacion/.test(t), 'la ficha del miembro refleja su colegio, sus propuestas y su consentimiento de participación');
ok(!/apoya a|apoyó|ha apoyado/i.test(t), 'el CRM no dice qué apoya cada persona');
await po.fill('input[placeholder="Escribe para filtrar"]', 'demo1'); await po.waitForTimeout(300);
ok((await plano(po.locator('main'))).includes('1 de '), 'el buscador filtra la lista de miembros');
if (CAP) await po.screenshot({ path: `${CAP}/direccion-crm.png`, fullPage: true });
await po.goto(B + '/consola'); await po.waitForTimeout(1500);
ok(/propuestas/i.test(await plano(po.locator('main'))), 'la Visión de Control lleva las propuestas en la bandeja de decisiones');

// La baja borra sus apoyos y retira sus propuestas.
ok((await op('05.03', { email: 'demo1@agora.invalid' })).status === 200, 'Dirección ejecuta la baja del miembro');
await po.goto(B + '/consola/voz'); await po.waitForTimeout(700);
t = await plano(po.locator('main'));
const ficha = await plano(po.locator('.tarjeta', { hasText: 'Más citas de extranjería en Palma' }).first());
ok(ficha.includes('7 apoyos') && !t.includes('demo1@agora.invalid') && !t.includes('Alquiler asequible para quien trabaja en el barrio'), 'con la baja desaparecen sus apoyos, su nombre y sus propuestas con su texto', ficha);
const r = await p.request.post(`${B}/api/v1/mi-espacio`, { data: { accion: 'apoyar', propuesta_id: 1 }, headers: { origin: B } });
ok(r.status() === 403 || r.status() === 401, 'quien está de baja ya no puede proponer ni apoyar', r.status());
ok(errores.length === 0, 'sin errores en la consola del navegador', errores.join(' | '));
await b.close();
console.log(fallos ? `\n${fallos} comprobaciones fallan.` : '\nTodas las comprobaciones de Creadores pasan.');
process.exit(fallos ? 1 : 0);
