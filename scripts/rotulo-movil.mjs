import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const B = 'http://localhost:3000';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let mal = 0;
for (const ancho of [390, 360, 655, 700]) {
  const p = await b.newPage({ viewport: { width: ancho, height: 780 } });
  const medir = async (ruta) => {
    await p.goto(B + ruta); await p.waitForTimeout(700);
    const m = await p.evaluate(() => { const e = document.querySelector('.rotulo'); if (!e) return null; const r = e.getBoundingClientRect(); return { arriba: Math.round(r.top), abajo: Math.round(r.bottom), izq: Math.round(r.left), der: Math.round(r.right), ancho: document.documentElement.scrollWidth, texto: e.scrollWidth <= e.clientWidth + 1 }; });
    const bien = m && m.arriba >= 0 && m.abajo <= 780 && m.izq >= 0 && m.der <= ancho && m.ancho <= ancho && m.texto;
    if (!bien) mal++;
    console.log(`${bien ? '✓' : '✗'} ${ancho}px ${ruta}: ${JSON.stringify(m)}`);
  };
  for (const r of ['/entrar', '/privacidad', '/baja']) await medir(r);
  await p.goto(B + '/entrar');
  await p.fill('input[name=email]', process.env.OWNER_EMAIL); await p.fill('input[name=clave]', process.env.OWNER_PASSWORD);
  await Promise.all([p.waitForURL('**/consola'), p.click('button:has-text("Entrar")')]);
  for (const r of ['/consola', '/programa', '/servicios']) await medir(r);
  await p.close();
}
await b.close();
console.log(mal ? `${mal} mediciones fallan` : 'Rótulo visible y entero en todas las mediciones');
