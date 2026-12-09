// Humo del modo comunidad, sin base de datos: entradas, rótulo y cierre de la contraseña.
// Uso: AGORA_MODO=comunidad GOOGLE_CLIENT_ID=prueba GOOGLE_CLIENT_SECRET=prueba … npm run start; BASE=… node scripts/e2e-comunidad.mjs
const B = process.env.BASE ?? 'http://localhost:3000';
let fallos = 0;
const ok = (c, n, d = '') => { if (!c) fallos += 1; console.log(`${c ? '✓' : '✗'} ${n}${c ? '' : ` — ${d}`}`); };
const texto = async (ruta) => { const r = await fetch(B + ruta, { redirect: 'manual' }); return { status: r.status, cuerpo: r.status === 200 ? await r.text() : '', destino: r.headers.get('location') ?? '' }; };

ok((await (await fetch(B + '/api/health')).json()).modo === 'comunidad', 'la salud dice modo comunidad');
const entrar = await texto('/entrar');
ok(entrar.status === 200 && !entrar.cuerpo.includes('type="password"'), 'la entrada no tiene contraseña: solo Google');
ok(entrar.cuerpo.includes('no es un canal oficial del Partido Popular') && !/Demo ·/.test(entrar.cuerpo), 'la entrada lleva la línea de independencia y no dice demo');
ok(!entrar.cuerpo.includes('Partido Popular de España'), 'la cabecera no usa el nombre del partido');
const clave = await fetch(B + '/api/auth/entrar', { method: 'POST', redirect: 'manual', headers: { origin: B, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ email: 'a@b.c', clave: 'x' }) });
ok(clave.status === 303 && (clave.headers.get('location') ?? '').includes('solo-google'), 'la contraseña del owner ya no entra');
const alta = await texto('/alta');
ok(alta.status === 200 && alta.cuerpo.includes('Continuar con Google'), 'el alta está abierta a cualquier cuenta de Google', `${alta.status} ${alta.destino}`);
const programa = await texto('/programa');
ok(programa.status === 200 && programa.cuerpo.includes('no es un canal oficial'), 'el programa es público y lleva el aviso');
ok((await texto('/consola')).status === 307, 'la consola sigue pidiendo sesión de Dirección');
ok((await fetch(B + '/api/v1/estado')).status === 401 && (await fetch(B + '/api/v1/operaciones/05.01', { method: 'POST' })).status !== 200, 'la API del equipo sigue cerrada');

// Añadido tras la tercera verificación: la línea de identidad está también en la baja y en el 404.
for (const ruta of ['/baja', '/no-existe-esta-pagina']) {
  const r = await fetch(B + ruta); const c = await r.text();
  ok(c.includes('no es un canal oficial del Partido Popular'), `la línea de independencia está en ${ruta}`);
}

console.log(fallos ? `\n${fallos} comprobaciones fallan.` : '\nTodas las comprobaciones pasan.');
process.exit(fallos ? 1 : 0);
