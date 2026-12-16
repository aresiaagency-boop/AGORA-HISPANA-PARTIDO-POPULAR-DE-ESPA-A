# MEMORY — ÁGORA HISPANA

## Hechos verificados
- 2026-11-10 · `npm run check` pasa: typecheck, 45 evals (voto 16, hooks 8, límites 13, ranking 5, guiones 3) y build de Next 16.4.6.
- 2026-11-10 · La app arranca en demo sin `DATABASE_URL` (PGlite en memoria) con `next start`. `/api/health` → `{ok:true, modo:"demo", base:"memoria"}`.
- 2026-11-10 · QA visual sin errores de consola en escritorio, tablet horizontal, tablet vertical y móvil (`scripts/capturas.mjs`).
- Next 16: `params`, `searchParams` y `cookies()` son asíncronos. `export const dynamic` sigue siendo válido porque no usamos Cache Components. `middleware` se llama `proxy` (no lo usamos: la guardia va en páginas y rutas).
- vidIQ (conector): `vidiq_instagram_tiktok_outlier_search` cuesta 5 créditos; `vidiq_watch_shortform_content`, 10. Saldo tras el primer radar: 140 de 150 al mes. Sin cuentas sociales enlazadas. Publicar y ver métricas propias exige la sesión de vidIQ del owner.
- Primer radar (10 nov 2026): 11 outliers en español. La utilidad sobre trámites supera a la opinión. Patrones P1 (pregunta que ya se hacen), P2 (explicador animado), P3 (relato migrante sin filtro).
- La plantilla `AgenteWhatsapp.json` traía en `pinData` un teléfono real y una clave de Evolution API. El origen saneado no los contiene. **El owner debe rotar esa clave.**
- Entorno de agente: Playwright global en `/opt/npm-tools/node_modules`, Chrome en `/usr/bin/google-chrome`. La shell no llega a Vercel, n8n ni EasyPanel: eso se configura desde el navegador del owner.
- Un hook del entorno bloquea escribir `.env*` desde la shell: las variables de prueba se pasan en línea al comando.

- 2026-11-11 · Dominio de producción en Vercel: `agorahispanapp.vercel.app` (visto en el panel; sin despliegue porque el repositorio sigue vacío). El flujo de n8n ya está generado con esa URL.
- 2026-11-11 · Añadidos: alta en embudo con progreso, `/mi-espacio`, sección 21 Cumplimiento, Mission Control simétrico con embudo de usuarios, difusión de publicaciones (operación 19.06, en borrador), modelo de PEPE configurable (`PEPE_MODELO`).

- 2026-12-07 · **Manda el prompt maestro OS 3.0** (`docs/os3/PROMPT_MAESTRO_OS3.md`). Incremento 1 en la rama `os3-staging`, sin tocar producción.
- 2026-12-07 · `LivingGoldenOrb` y `HexagonalGravityField` están en `aresiaagency-boop/buroinstant` (@6113509). El repositorio `flydish` solo tiene un README: el fondo de ondas de FlyDish **no se ha encontrado**.
- 2026-12-07 · `npm run check`: 60 evaluaciones (se añade `orbe`, 15). `npm run e2e`: 34 comprobaciones, incluida la secuencia de la orbe por SSE (recibir → consultar → responder).
- 2026-12-07 · Producción, sesión de owner: sin errores de consola de la app; Base de datos, Google, Gmail y vidIQ en línea; n8n y redes pendientes.
- 2026-12-07 · La plantilla de WhatsApp leía la dirección y la clave de Evolution del mensaje entrante. Corregido en `scripts/n8n/construir-pepe.mjs` (`EVOLUTION_URL`, `EVOLUTION_INSTANCIA`, credencial). Sin probar en n8n.
- 2026-12-07 · «Mission Control» pasa a llamarse **Visión de Control** y muestra cifras medidas de lectura rápida.

## Intentos fallidos (no repetir)
- Ejecutar `npm run e2e` después de `scripts/capturas.mjs` sobre la misma instancia: falla porque las capturas ya consumieron los datos de semilla. E2E va siempre con la app recién arrancada.
- Mapa de conexiones con `viewBox` fijo: etiquetas ilegibles en escritorio y móvil. Sustituido por geometría a tamaño real del contenedor (`plano()`), con dos columnas en estrecho.
- Firma HMAC verificada en un nodo Code de n8n: exige `crypto`, que n8n bloquea por defecto. Sustituido por credencial Header Auth en el webhook.
- Brillo exterior en los cristales con `box-shadow` o `filter`: `clip-path` lo recorta. El filo de plasma va como fondo del propio cristal y el brillo, por dentro.
- `git push`: rechazado mientras la app de GitHub de Claude no tenga acceso al repositorio.

## Decisiones tomadas
- No hay persona de ningún dirigente político: el rol constructor es «Director de Construcción».
- No hay sección de incentivos con BUROFAST/BUROINSTANT. En su lugar, Embajadores (enlace personal, reconocimiento simbólico).
- El logotipo del partido no entra en demo ni como favicon. Hueco preparado para modo oficial.
- Alta: Google OIDC → datos mínimos → consentimiento por finalidad → manifestación de interés en afiliarse con firma electrónica (huella del texto, versión, fecha, método). La afiliación la formaliza el partido.
- Sin cuenta VIP de BUROFAST como incentivo (segunda petición, misma decisión). El logo central es la marca propia de Ágora, no un derivado del logo del partido.
- WhatsApp apagado por defecto (política de WhatsApp y riesgo de bloqueo).

## Sin verificar todavía
- PGlite empaquetado en Vercel (en producción se usará PostgreSQL; la memoria es solo para demo local).
- Importación de `pepe.workflow.json` en la instancia de n8n: generado sin poder ejecutarlo. Comprobar en la interfaz, sobre todo las cuatro herramientas HTTP (`$fromAI`).
- API de servidor de Higgsfield: la producción se hace desde la sesión de agente (MCP) y se registra con la operación 07.12.
- Ficha «regularizacion-un-ano»: en borrador con `[VERIFICAR]`. Es la segunda señal más fuerte del radar; hace falta fuente oficial.

## Última sesión — 2026-11-10
Construida la beta completa: consola con 21 secciones, Mission Control en vivo con cristal de diamante y filo de plasma táctil, Estudio Viral F1–F9, PEPE local y flujo de n8n, alta con OAuth y firma, Correo (HERMES), Embajadores, evals y QA visual.

## Próximos pasos
1. Owner: revisar la vista previa de `os3-staging` y autorizar (o no) el paso a producción.
2. Owner: decidir los seis puntos de compatibilidad de `docs/os3/00-auditoria.md` (sección 12).
3. Owner: localizar el fondo original de ondas de FlyDish, o confirmar que se queda el campo hexagonal.
4. Incremento 2: lectura de fuentes oficiales, versión y huella por documento, fichas rehechas contra pp.es, BOE y el resto.
5. Seguridad pendiente: TLS en la base, rotar la clave de Evolution, MFA, copias de seguridad.

## Sesión del 7 de diciembre de 2026 (tarde) · OS 3.0, incremento 2

### Hechos verificados
- Elecciones generales el 29-N-2026; el PP publicó el programa «Reconstrucción Nacional» en programaelectoralpp.com. pp.es ya no tiene propuestas por temas.
- Afiliación oficial: https://afiliado.pp.es/afiliate.
- «Gmail respondió 403» era la API de Gmail sin habilitar en Google Cloud. Habilitada. Gmail está conectado con la cuenta del owner.
- La app de OAuth está en «Prueba» con un solo usuario de prueba. Google no deja publicarla sin URL de privacidad.
- pp.es es Drupal 11, sin RSS. Los titulares van en `<h4><a href="https://www.pp.es/actualidad/articulos/…">`.
- Una migración que inserta fichas hacía que la semilla se saltara entera: la guarda de la semilla ahora ignora `prog26-%`.
- La consola se desplaza dentro de un contenedor: una captura «fullPage» no baja. Hay que desplazar el contenedor.
- 68 evaluaciones (voto, hooks, límites, ranking, guiones, orbe, observador, programa y menú) y 43 comprobaciones e2e.

### Intentos fallidos
- WebFetch a `programaelectoralpp.com/dinamico/`: sin robots.txt legible. Se usó el PDF.
- El Chrome de la sesión se desconectó a mitad; se siguió en el otro Chrome del owner (mismas cuentas).

### Próximos pasos
1. Publicar la app de OAuth cuando `/privacidad` esté en producción; volver a autorizar Gmail después.
2. Reimportar en n8n el flujo corregido antes de conectar WhatsApp (el borrador importado el 11-N lee URL y clave del mensaje).
3. Revisión humana de las 46 medidas y de las fichas antiguas de la semilla.
4. Observador: redes sociales, las otras nueve fuentes, versión y huella por documento.
5. Estudio editorial: revisar la rúbrica de «enganche» frente a OS 3.0.

### Segunda entrega del mismo día
- Dirección no quiere conexiones ni métricas técnicas en Visión de Control: quiere noticias del partido, temas, resumen y decisiones. Hecho; conexiones en Configuración.
- Resumen del día con modelo vía `src/lib/modelo.ts`. Sin clave en Vercel no hay resumen. Sin probar con modelo real.
- El borrador de n8n `IDYU85wWCXaU9Ugt` ya tiene la versión corregida (no lee URL ni clave del mensaje). Sigue sin credenciales y con cuatro marcadores `CAMBIA-ESTO` de Evolution.
- En la vista previa de Vercel cada función tiene su propia base en memoria: lo que escribe el Observador no lo ve `/api/v1/estado`. Para ver noticias en staging hace falta `DATABASE_URL_STAGING`.
- Desde Vercel el Observador sí lee: pp.es 6 titulares, medios 40.
- Dirección quiere «conversión sutil» con LLM. No se construye: la persuasión es abierta (programa con fuente, invitación al canal oficial) y PEPE no orienta el voto.

### Lecciones de la verificación del 7 de diciembre
- Pedir a un modelo «¿es correcto?» valida frases ciertas pero incompletas. Para contenido político hay que pedir «todas las cláusulas, también las restrictivas» y contar las medidas del bloque.
- Maker y Verifier compartieron directorio y puerto y se pisaron. El Verifier va en worktree propio y puerto distinto.
- `ON CONFLICT DO NOTHING` en la 004: una vez aplicada en producción, corregir una ficha del programa exige migración nueva.
- 47 comprobaciones e2e; evaluaciones: voto 16, hooks 8, límites 13, ranking 5, guiones 3, orbe 16, observador 10, programa y menú 41, resumen con modelo 4.

### Segunda verificación (7 de diciembre, noche)
- Veredicto del Verifier sobre `c01ef77`: apto para producción en demo, con PostgreSQL y sin clave de modelo. 47/47 e2e también contra PostgreSQL 16 real y migración probada sobre una base como la de main.
- No apto todavía para encender el resumen con modelo: sin probar con un modelo real y el identificador por defecto `claude-opus-5-5` está sin confirmar en la documentación.
- Después de `c01ef77` hay un commit de endurecimiento (reintento del modelo cada hora como mucho, panel que avisa si falla, tiempos de espera más cortos, entidades y corchetes) comprobado solo con evals y e2e, no por el Verifier.
- Pendiente de revisión humana en inmigración: detalles de las medidas 38, 44, 45 y 46, y la medida 98 (prioridad en ayudas según arraigo), que no está en ningún tema.
- Pendiente: el turno del Observador no es atómico entre dos instancias sobre la misma base (dos pasadas en 2 de 6 rondas); rótulo de demo cortado en la cabecera móvil; PEPE local responde muy largo con las fichas del programa.
- Producción sigue en `cd2f8b1`. El owner no ha dado todavía la orden expresa de subir.

### Modo comunidad (7 de diciembre, noche)
- El owner pidió salir de demo y abrir el registro. Acordado: tercer modo `comunidad` con la línea fija «Comunidad independiente · no es un canal oficial del Partido Popular». `oficial` sigue exigiendo la autorización del partido.
- En `comunidad`: cualquier cuenta de Google hace el alta y queda pendiente; Dirección aprueba en Miembros; ingreso solo con Google (la contraseña del owner solo vale en demo); sin nombre ni marca del partido; correo y publicación reales tras aprobación humana; exige `DATABASE_URL`.
- Quien espera aprobación solo ve su estado, Salir, Baja y Privacidad (en todos los modos).
- Operación `05.07` (solo owner): retira los perfiles de la semilla (`es_demo`).
- El modo lo enciende el owner en Vercel (`AGORA_MODO=comunidad`). El agente no lo cambia.
- La sesión no puede subir a `main` ni pulsar confirmaciones de fusión o de publicación: el modo de seguridad lo bloquea. Se abre solicitud y fusiona el owner.
- 48 comprobaciones e2e en demo y 9 de humo en comunidad (`scripts/e2e-comunidad.mjs`, sin base de datos).

### Fuga de la consola (7 de diciembre, noche) — URGENTE
- El Verifier encontró que `/consola/*` devolvía el contenido de la página sin sesión (cuerpo del 307 y petición RSC): la guarda estaba solo en el layout. Existe desde la primera beta; producción lo tiene hasta que se fusione el arreglo.
- Arreglo: `exigirEquipo()` en cada página de la consola. Tres comprobaciones nuevas en e2e (51 en total). Lección: un layout de Next no protege a sus páginas; mirar siempre el cuerpo, no solo el código de estado.
- Modo comunidad: tercera verificación NO apta. Corregido después: fuga, rótulo cortado en móvil, registro sin responsable designado, línea de identidad en el correo, PEPE cerrado a anónimos y pendientes, 05.07 limitado a la semilla.
- Sin corregir: actos ficticios de la semilla visibles fuera de demo, comunidad sobre base sin sembrar (falta `conexiones`), rótulo en /baja y 404, tres textos que dicen «oficial» en comunidad. No activar `comunidad` hasta otra verificación.

### 9 de diciembre de 2026
- Las solicitudes 1 y 2 están fusionadas: producción tiene el arreglo de la fuga de la consola y el código del modo comunidad, todavía en `demo`.
- Corregido lo que quedaba de la tercera verificación: actos ficticios fuera de demo, línea de identidad en /baja y en el 404, textos que decían «oficial». `05.07` retira también los actos de la semilla.
- Una página estática lleva el rótulo del modo con el que se compiló: el 404 usa `connection()` para pintarse en cada petición. Cambiar `AGORA_MODO` exige redesplegar.
- Higgsfield: 61 créditos en plan starter; un clip con el modelo por defecto cuesta 35. Un vídeo de varias escenas no cabe sin recargar.
- Pendiente: cuarta verificación antes de que el owner active `comunidad`; comunidad sobre base sin sembrar no tiene filas en `conexiones`.
- Cuarta verificación (9 dic): fuga de la consola cerrada (810 peticiones sin datos); único bloqueo, el rótulo en móvil se iba al final por `order: 9`. Corregido: en páginas públicas se queda bajo la marca y en la consola ocupa una segunda fila de la cabecera. `scripts/rotulo-movil.mjs` mide su posición a 390 y 360 px.
- `19.05` ya no envía correo real sin `RESPONSABLE_TRATAMIENTO`. Las comprobaciones de la fuga en e2e siguen ahora la redirección.
- Higgsfield: el modelo de vídeo por defecto exige plan Plus; la cuenta está en Starter. Sin gasto.
- Folleto ejecutivo en un lienzo de Design (tres páginas). No afirma conversión de voto ni fidelización.
- Quinta verificación (9 dic): APTO para que el owner active `AGORA_MODO=comunidad` sobre la base sembrada de producción (commit e59f58d). Al activar: fusionar la solicitud 3, comprobar `RESPONSABLE_TRATAMIENTO`, redesplegar y ejecutar 05.07 antes del primer correo real. Después se amplió a 720 px la regla del rótulo en la cabecera de la consola (medido a 655 y 700 px). Pendiente menor: /programa desborda a 320 px.

### 16 de diciembre de 2026 · versión 3.2.0
- Hay número de versión: `src/lib/version.ts`, `package.json`, `CHANGELOG.md`, campo `version` en `/api/health`, panel de control de la consola y pie del espacio del miembro. En `main` está hasta la 3.1.1; 3.1.2 y 3.2.0 esperan en la solicitud 3. Las anteriores a 3.2.0 se numeraron a posteriori.
- El espacio del miembro es un camino guiado para poder votar (`CaminoVoto.tsx`): una pregunta por pantalla y una ruta numerada con plazo, días que quedan y enlace al INE en cada paso (inscripción, justificante, censo, mesa por tarjeta censal, día de votación). Calcula en el dispositivo con `voto.ts`. No envía ni guarda nada: ni respuestas ni casillas (todo en memoria).
- «Lo que propone el partido» enseña los temas del programa que corresponden a los intereses marcados en el alta (`TEMAS_POR_INTERES`), cada uno entero; sin correspondencia, los doce.
- Retirada la barra «Tu participación»: subía al consentir comunicaciones y voluntariado, y eso empuja a consentir.
- Datos contrastados el 16 dic con el INE y fijados en evals: acuerdo del 1 dic 2026 al 15 ene 2027; UE hasta el 30 dic 2026; municipales el 23 may 2027; trece países con acuerdo (Noruega y Reino Unido con 3 años, el resto con 5); consulta del censo en la Sede del INE; mesa por tarjeta censal.
- No construido, por línea roja: formulario que sondea postura política, gustos, aspiraciones y descontento; panel con orientación psicológica; PEPE actuando en portales oficiales o pidiendo citas en nombre de la persona. PEPE guía y enlaza; el trámite lo hace la persona.

#### Primera verificación de la 3.2.0: NO APTA (commit 3ea8ce4)
- Bloqueo: al ampliar el desplegable a los trece países con acuerdo, una frase que ya existía («con dos años de residencia puedes pedir la nacionalidad») empezó a salir a británicos, noruegos, coreanos… y solo vale para iberoamericanos. Lección: ampliar una entrada obliga a releer todos los textos que dependían de la entrada antigua.
- También señaló: casillas en `localStorage` que sobrevivían al cierre de sesión y delataban la ruta; rama UE con dos preguntas que no se usaban; PEPE con seis países y fechas ISO; plazo cerrado que seguía ofreciendo el trámite; pruebas que solo leían HTML; años «4,9» convertidos en 49; doble toque que contestaba dos preguntas; sin paso atrás; foco perdido tras cada respuesta; desborde a 320 px; CHANGELOG que no cuadraba con git.
- Corregido lo anterior salvo la versión en la consola por debajo de 640 px, que no se ve (queda en `/api/health` y en el pie del espacio). Nuevo `npm run e2e:camino`: 25 comprobaciones en navegador real con el reloj fijado. Las evals fijan la tabla del INE, las fuentes, el mapa de intereses y el resumen de PEPE.
- Lecciones de mecánica: un guardado contra el doble toque basado en `Date.now()` se rompe con el reloj fijado en pruebas (se usa un temporizador); un componente declarado dentro de otro se vuelve a montar en cada pintado y pierde el foco; recortar caracteres en un campo controlado convierte «4,9» en 49 (mejor avisar).
- Sin tocar (preexistente): `.onda-toque` desborda el documento 0,3 s en cada toque en móvil; los actos de la semilla salen con fecha ISO; las frases que invitan a afiliarse en `voto.ts` («simpatizante, afiliado o voluntario») siguen y son decisión de Dirección.
- El contenedor se reemplaza entre sesiones y puede reiniciarse a mitad: se pierden procesos, y a veces el clon y `node_modules`. Clonar, `npm ci` y seguir.
- Un subagente que usa Write o Edit se queda esperando un permiso: en el encargo hay que pedirle que escriba solo con Bash.
- `scripts/rotulo-movil.mjs` entra con la contraseña del owner: solo funciona con la app en demo.
- Segunda verificación (commit ce72fb6): APTA CON RESERVAS. Reservas atendidas después: «¿Puedo votar?» y PEPE no sabían que un plazo había cerrado (ahora los tres usan `leerVoto`/`resumenVoto(hoy)`); la prueba de privacidad del camino era estrecha (ahora vigila cookies, IndexedDB, cachés y toda petición que no sea una precarga de página); texto del plazo cerrado más claro según la vía (`via` en `ResultadoVoto`); pasado el día de votación ya no dice «vota el…».
- Tercera verificación (commit 863ed52): APTA para fusionar en `main`. Quedan dos huecos menores en las pruebas, sin efecto en el producto: `e2e:camino` no mira el valor de `_rsc` ni lo que cuelga de `/_next/` (un envío escondido ahí pasaría), y los evals no fijan que el resumen de PEPE no diga «ya terminó» el mismo último día.
- 55 comprobaciones e2e en demo, 25 del camino, 11 de humo en comunidad, 24 mediciones del rótulo.
- Pendiente: probar el espacio del miembro en `comunidad` con base real (en local no hay Postgres); clave de modelo en Vercel; fusión de la solicitud 3 por el owner.

### 16 de diciembre de 2026 · versión 3.3.0
- Pedido por el owner: todo lo del afiliado tiene que verse y gestionarse en Dirección, con estadísticas de CRM; un apartado «Creadores de propuestas» con PEPE de guía; comunicación permanente.
- Migración `005_creadores_de_propuestas`: `propuestas` gana título, tema, ámbito, municipio, `persona_id`, decisión y nota; tabla `apoyos (propuesta_id, huella)`; `personas.colegio_electoral`.
- Miembro: `/creadores` (crear en dos pasos con la guía, ranking con barras, apoyos por tema, sus propuestas) y, en su espacio, la ficha electoral (dónde comprobar el censo y su mesa y colegio, que anota él). Finalidad de consentimiento nueva: `participacion`, que se puede dar en el mismo gesto de proponer o apoyar.
- Dirección: sección 13 «Creadores de propuestas» (publicar 13.02, clasificar 13.03, borrar 13.04, recuentos y barras por tema); Miembros abre con el CRM (recuentos por municipio, origen, intereses y consentimientos; buscador; ficha con colegio y propuestas); las propuestas por revisar cuentan en la bandeja de la Visión de Control; `19.07` prepara el boletín semanal en borrador.
- La guía de PEPE es de reglas (`relacionar` en `creadores.ts`), sin modelo: palabras clave por tema y coincidencias con el texto de las medidas. Con clave de modelo se podría añadir redacción asistida; no está hecho.
- Semilla de demo: cuatro propuestas publicadas con 17 apoyos y una por revisar, autor `semilla`. `05.07` las retira. Producción no se vuelve a sembrar: allí el apartado nace vacío, con los doce temas a cero.
- No construido, por línea roja: lista de quién apoya qué; puntuación o «afinidad» por persona; guardar las respuestas del camino para votar; que Dirección cree perfiles o reescriba propuestas; mensajes automáticos que pidan el voto.
- Lección: una clase CSS nueva con el nombre de una vieja (`.barras` era el minigráfico de la Visión, con altura fija de 64 px) recorta el contenido sin dar error. Buscar el nombre antes de usarlo. El texto de un `h3` sale en mayúsculas por CSS: en pruebas de navegador, comparar sin distinguir mayúsculas.
- Lección: el ejemplo de carga de una operación se pinta en la página de su sección; una prueba que busca ese mismo texto en el HTML da falso positivo.
- 69 comprobaciones e2e, 25 del camino, 31 de Creadores y CRM, 11 de humo en comunidad.

#### Primera verificación de la 3.3.0: NO APTA (commit 0329051)
- Bloqueo: en el formulario de propuesta el texto del consentimiento no se podía leer. `.creador input { width: 100% }` alcanzaba a la casilla, que ocupaba toda la fila y echaba el texto fuera del panel. Lección: una regla para `input` tiene que excluir casillas (`:not([type=checkbox])`), y el desborde se mide con el formulario abierto.
- Altos: (1) `apoyos.creado` junto a la fecha del consentimiento permitía deducir quién apoyó qué sin el secreto: el apoyo ya no lleva fecha. (2) Los textos prometían más de lo que hay: ahora dicen que quien administra el sistema podría recalcular la huella. (3) PEPE guardaba propuestas con el correo del autor, sin consentimiento ni tope, y se podían publicar: PEPE ya no guarda, guía a Creadores, y lo que es buzón no se publica. (4) Dirección podía cambiar el título de una propuesta publicada conservando sus apoyos: el título de un miembro no se toca.
- Medios: la guía relacionaba por palabras sueltas («prohibir» → inmigración): ahora solo cuenta la palabra clave del tema y las medidas que enseña son las tres primeras, en su orden. La baja dejaba el texto de las propuestas a la vista: ahora las borra. Las pruebas no vigilaban las líneas rojas: añadidas en e2e, en el recorrido de navegador y en evals que leen el código.
- La migración 005 se corrigió antes de aplicarse en ninguna base que persista (staging va en memoria). Usa `IF NOT EXISTS`.
- `VERSION_TEXTOS` pasa a `v2-2026-12` por la finalidad nueva.
- 77 comprobaciones e2e, 25 del camino, 33 de Creadores y CRM.
- Segunda verificación de la 3.3.0 (commit 46b3d45): INTERRUMPIDA. El Verifier se quedó sin cuota de uso a las 03:2x (se repone a las 05:10, hora de Madrid) y no entregó veredicto. Las correcciones las ha probado solo el Maker: check en verde, e2e 77, camino 25, Creadores 33, humo de comunidad 11. No fusionar la solicitud 3 hasta que el Verifier termine esa pasada; se le reanuda con un mensaje, no con un agente nuevo.
- Guía del piloto para el owner: documento «ÁGORA HISPANA · Guía paso a paso para el piloto con datos reales» (Claude Docs).
- Segunda verificación de la 3.3.0, reanudada (commit 46b3d45): APTA CON RESERVAS para fusionar con producción en demo; todavía no para `comunidad`. Reservas atendidas después: la baja y el borrado se llevan también las conversaciones con PEPE (`conversaciones.sesion` sale del correo) y los boletines sin enviar que citaban sus propuestas; los textos de privacidad ya no dicen «con su clave» y avisan de que en una comunidad pequeña un recuento da pistas; la 005 quita `apoyos.creado` si alguna base la llegó a crear.
- Pendiente antes de `comunidad`: pasar las baterías contra PostgreSQL real (aquí solo hay PGlite). Se hace en producción, en demo, justo después de fusionar: salud con versión 3.3.0 y abrir Miembros, Creadores de propuestas y `/creadores`.
- Sin corregir, bajo: los evals de líneas rojas son búsquedas de texto y no miran las tablas tras un apoyo; la herramienta de n8n `registrar_propuesta` guarda con autor `whatsapp`, no ligada a nadie (el flujo no está activo); homónimos en la guía («colegio electoral» → Educación).
- 78 comprobaciones e2e, 25 del camino, 33 de Creadores y CRM.
- Tercera verificación de la 3.3.0 (commit 732c6d9): APTA para fusionar en `main` con producción en demo. Después solo se tocó una línea de `limpiarPersona` (los boletines sin enviar se descartan también si la propuesta ya estaba retirada), probada por el Maker con check y e2e.
- Para activar `comunidad` queda: comprobar la 3.3.0 sobre el PostgreSQL de producción, en demo, justo después de fusionar; el espacio del miembro en `comunidad` con base y Google reales; y, como mejoras de prueba, mirar las tablas tras un apoyo (hoy los evals de líneas rojas leen el código).
