// Recorrido real del camino para poder votar, en navegador. Complementa a e2e.mjs, que solo lee el HTML del servidor.
// Uso: app en demo con ALTA_LISTA_PRUEBA=demo1@agora.invalid y el mismo AUTH_SECRET exportado aquí.
//      BASE=http://localhost:3000 npm run e2e:camino
// El reloj del navegador se fija para que «quedan N días» no dependa del día en que se ejecute.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const B = process.env.BASE ?? 'http://localhost:3000';
let fallos = 0;
const ok = (c, n, d = '') => { if (!c) fallos += 1; console.log(`${c ? '✓' : '✗'} ${n}${c ? '' : ` — ${String(d).slice(0, 260)}`}`); };
const galleta = execSync(`npx tsx -e "import { sellar } from './src/lib/auth'; console.log(sellar({ email: 'demo1@agora.invalid', nombre: 'Persona', rol: 'persona', via: 'google' }, 3600))"`, { encoding: 'utf8' }).trim().split('\n').pop();
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });

const salidas = [];
async function abrir(hoy, ancho = 390, alto = 844) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto } });
  await ctx.addCookies([{ name: 'agora_sesion', value: galleta, url: B }]);
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date(hoy));
  p.on('request', (r) => { if (r.method() !== 'GET' || /Colombia|Reino|anos=|pais=/i.test(decodeURIComponent(r.url()))) salidas.push(`${r.method()} ${r.url()}`); });
  await p.goto(B + '/mi-espacio'); await p.waitForTimeout(900);
  const c = p.locator('.camino');
  const pausa = () => p.waitForTimeout(480); // el camino ignora un segundo toque durante 400 ms
  const u = {
    p, c, ctx, pausa,
    si: async () => { await c.getByRole('button', { name: 'Sí', exact: true }).click(); await pausa(); },
    no: async () => { await c.getByRole('button', { name: 'No', exact: true }).click(); await pausa(); },
    pais: async (n) => { await c.locator('select').selectOption(n); await c.getByRole('button', { name: 'Continuar' }).click(); await pausa(); },
    anos: async (n) => { await c.locator('input[type=text]').fill(String(n)); await c.locator('input[type=text]').press('Enter'); await pausa(); },
    texto: async () => (await c.innerText()).replace(/\s+/g, ' '),
    nuevo: async () => { await c.getByRole('button', { name: 'Empezar de nuevo' }).click(); await pausa(); },
  };
  return u;
}

{
  const { p, c, si, no, pais, anos, texto, nuevo, pausa, ctx } = await abrir('2026-12-16T10:00:00Z');
  let t = await texto();
  ok(/Pregunta 1/.test(t) && t.includes('¿Tienes la nacionalidad española?'), 'empieza en la primera pregunta', t);

  await si(); t = await texto();
  ok(t.includes('Tu resultado') && /Municipales Sí/.test(t) && t.includes('Llevas 0 de 3 pasos') && !t.includes('Pedir la inscripción'), 'española: vota en todo y su ruta son censo, mesa y día de votación', t);
  ok(await p.evaluate(() => document.activeElement?.textContent === 'Tu resultado'), 'al cambiar de pantalla el foco va al título nuevo');

  await nuevo(); await no(); await si(); t = await texto();
  ok(t.includes('Tu resultado') && t.includes('Con un trámite') && t.includes('Llevas 0 de 5 pasos'), 'UE: dos preguntas y resultado, sin preguntar residencia ni años', t);
  ok(t.includes('30 de diciembre de 2026') && t.includes('Quedan 14 días de plazo') && t.includes('sigue vigente'), 'UE: plazo escrito, días que quedan y aviso de que la declaración sigue vigente', t);

  await nuevo(); await no(); await no(); await pais('Colombia'); await si(); await anos(5); t = await texto();
  ok(t.includes('Con un trámite') && t.includes('Del 1 de diciembre de 2026 al 15 de enero de 2027') && t.includes('Quedan 30 días de plazo') && !/\d{4}-\d{2}-\d{2}/.test(t), 'Colombia con 5 años: trámite, plazo legible y días que quedan', t);
  ok(await c.locator('a[href="https://www.ine.es/dyngs/CEL/index.htm?cid=383"]').count() >= 1 && await c.locator('a[href="https://sede.ine.gob.es/tramite/censo_electoral/"]').count() === 1 && await c.locator('a[href="https://www.ine.es/dyngs/CEL/index.htm?cid=53"]').count() === 1, 'cada paso con trámite lleva a su portal oficial');
  ok((await c.locator('a').evaluateAll((as) => as.filter((a) => a.href.startsWith('http') && !/ine\.es|ine\.gob\.es|localhost/.test(a.href)).length)) === 0, 'el camino no enlaza a nada que no sea el INE');

  await c.locator('label.paso input').first().check(); t = await texto();
  ok(t.includes('Llevas 1 de 5 pasos'), 'marcar un paso mueve el contador', t);
  const guardado = await p.evaluate(() => ({ local: Object.keys(localStorage), sesion: Object.keys(sessionStorage), url: location.search }));
  ok(guardado.local.length === 0 && guardado.sesion.length === 0 && guardado.url === '', 'ni respuestas ni casillas quedan en el dispositivo', JSON.stringify(guardado));
  await nuevo();
  await no(); await no(); await pais('Colombia'); await si(); await anos(5); t = await texto();
  ok(t.includes('Llevas 0 de 5 pasos'), '«Empezar de nuevo» borra las casillas', t);

  await nuevo(); await no(); await no(); await pais('Reino Unido'); await si();
  const campo = c.locator('input[type=text]');
  const boton = c.getByRole('button', { name: 'Ver mi camino' });
  ok(await boton.isDisabled(), 'sin años escritos no se puede seguir');
  await campo.pressSequentially('4,9');
  ok(await boton.isDisabled() && (await texto()).includes('sin comas ni letras'), '«4,9» no se convierte en 49: se avisa y no deja seguir', await campo.inputValue());
  await anos(2); t = await texto();
  ok(t.includes('Todavía no') && !/dos años/.test(t) && t.includes('cumplir los 3 años'), 'Reino Unido con 2 años: no se le promete la nacionalidad con dos años', t);

  await nuevo(); await no(); await no(); await pais('Perú'); await si(); await anos(2); t = await texto();
  ok(t.includes('Todavía no') && t.includes('Con dos años de residencia legal puedes pedir la nacionalidad'), 'Perú con 2 años: se le dice la vía de la nacionalidad', t);

  await nuevo(); await no(); await no(); await pais('Otro'); await no(); t = await texto();
  ok(t.includes('Tu país no tiene acuerdo de voto municipal'), '«Otro país» no se escribe como nombre de país', t);

  await nuevo();
  await c.getByRole('button', { name: 'No', exact: true }).dblclick(); await pausa(); t = await texto();
  ok(t.includes('Unión Europea') && /Pregunta 2/.test(t), 'un doble toque no contesta dos preguntas', t);
  await c.getByRole('button', { name: '← Pregunta anterior' }).click(); await pausa(); t = await texto();
  ok(t.includes('¿Tienes la nacionalidad española?'), '«Pregunta anterior» vuelve atrás', t);
  await ctx.close();
}
{
  const { c, no, pais, si, anos, texto, ctx } = await abrir('2027-01-20T10:00:00Z');
  await no(); await no(); await pais('Colombia'); await si(); await anos(9);
  const t = await texto();
  ok(t.includes('Plazo cerrado') && t.includes('terminó el 15 de enero de 2027') && t.includes('Si lo pediste a tiempo') && t.includes('Llevas 0 de 3 pasos') && !t.includes('Paso 1 Pedir la inscripción'), 'con el plazo cerrado no se ofrece el trámite como si siguiera abierto', t);
  ok(await c.locator('label.paso').count() === 3, 'con el plazo cerrado quedan censo, mesa y día de votación');
  await ctx.close();
}
{
  const { p, no, pais, si, anos, ctx } = await abrir('2026-12-16T10:00:00Z', 320, 568);
  await no(); await no(); await pais('Colombia'); await si(); await anos(6);
  await p.waitForTimeout(600);
  const m = await p.evaluate(() => ({ doc: document.documentElement.scrollWidth, fuera: [...document.querySelectorAll('.camino *')].filter((e) => { const r = e.getBoundingClientRect(); const c = e.parentElement.getBoundingClientRect(); return r.width > 0 && r.right > c.right + 1; }).map((e) => `${e.tagName}:${e.textContent.slice(0, 18)}`).slice(0, 4) }));
  ok(m.doc <= 320 && m.fuera.length === 0, 'a 320 px nada se sale de su caja', JSON.stringify(m));
  await ctx.close();
}
ok(salidas.length === 0, 'ninguna petición lleva respuestas ni hay envíos durante el camino', salidas.join(' · '));
await b.close();
console.log(fallos ? `\n${fallos} comprobaciones fallan.` : '\nTodas las comprobaciones del camino pasan.');
process.exit(fallos ? 1 : 0);
