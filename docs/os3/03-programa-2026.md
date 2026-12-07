# Incremento 2 · Programa 2026, Observador y nuevo orden del menú

Fecha: 7 de diciembre de 2026. Rama: `os3-staging`.

## Qué cambió en pp.es

La web del partido ya no organiza propuestas por temas. Su documento de referencia es el programa electoral
«Reconstrucción Nacional. El programa del cambio necesario para España», publicado en
https://programaelectoralpp.com/ (PDF: `/programa-electoral.pdf`). La afiliación se hace en https://afiliado.pp.es/afiliate.

## Programa por temas (`src/lib/programa.ts`)

- 12 temas y 54 medidas, cada una resumida con palabras propias y citada por su número.
- Las páginas del PDF no se citan: la extracción automática solo las daba aproximadas en la segunda mitad.
- Método: una lectura del PDF oficial y una segunda pasada que contrastó las afirmaciones contra el texto. Esa pasada dio por buenas frases
  ciertas pero incompletas; el Verifier detectó que inmigración omitía las medidas 36–39 y 43–46 y varias condiciones. Corregido con una tercera
  lectura que pidió todas las cláusulas de las medidas 35–46 y 140–143. El resto de temas son una selección, no el bloque entero.
  Las dos se hicieron sobre la copia del 6 de diciembre de 2026. **Falta la revisión de una persona** antes del modo oficial.
- Todo se etiqueta «Propuesta del programa». Cada tema enlaza la fuente institucional donde se comprueba qué rige hoy.
- Inmigración y nacionalidad van completas: visado por puntos y homologación más rápida, pero también fin de las
  regularizaciones masivas, arraigo excepcional y requisitos de nacionalidad más exigentes. Mostrar solo lo favorable
  a quien le afecta lo contrario incumpliría la regla de verdad.
- La migración `004` crea las fichas `prog26-*` (sin perfiles) para que PEPE las encuentre con `buscar_programa`.
- Pendiente: las fichas de la semilla anteriores al programa («regularizaciones» y otras) no se han vuelto a contrastar.

## Observador · AG-02 (`src/lib/observador.ts`)

| Fuente | Tipo | Qué lee |
| --- | --- | --- |
| `https://www.pp.es/actualidad/` | oficial | Titulares con enlace a `/actualidad/articulos/…` |
| Google News RSS, búsqueda «Partido Popular» España | medios | Titular, enlace y fecha. Señal, no hecho verificado |

- Lista cerrada: no sigue enlaces ni acepta direcciones. Si la fuente redirige fuera de su dominio, se descarta.
- Sin modelo. Clasifica por tema con palabras clave. Guarda en `novedades` (URL única) y cada pasada en `lecturas_fuente`.
- Se lanza con el cron de Vercel (06:17 UTC, una vez al día en el plan Hobby), al abrir Visión de Control si la última
  lectura tiene más de una hora, y con la operación `23.01`. El servidor impone 20 minutos entre lecturas.
- Una lectura oficial correcta emite `fuentes.verificar`: la orbe pasa a «consultando fuente oficial» y sube la cobertura (CF).
- **No construido:** redes sociales (hacen falta las API o credenciales de cada red), las otras nueve fuentes,
  versiones y huella por documento, resumen con modelo. pp.es no publica fecha junto al titular: se guarda la de detección.
- **Sin comprobar desde el entorno de trabajo:** el espacio de desarrollo no tiene salida a esas webs. La lectura real se ve en Vercel.

## Alta y afiliación

- Se retira la firma de «interés en afiliarse». El paso 4 del alta enlaza el canal oficial y no guarda nada.
- Las firmas anteriores siguen en la tabla `firmas`; no se borran sin orden del OWNER.
- `ALTA_LISTA_PRUEBA` (hasta 25 correos, separados por comas) deja probar el alta en demo a cuentas invitadas.
- El registro abierto a cualquiera sigue siendo cosa del modo oficial.

## Menú

Siete grupos, los módulos de OS 3.0: Núcleo · Observatorio del Partido Popular · Información ciudadana · Comunidad ·
Calendario y territorio · Comunicación multicanal · Gobernanza. «Afiliados VIP» pasa a «Miembros» y «Estudio Viral» a «Estudio editorial».
Las rutas no cambian.

## Google y Gmail (hecho en la consola de Google Cloud el 7 de diciembre)

- API de Gmail habilitada: era la causa del «Gmail respondió 403».
- Permisos declarados: `openid`, `email`, `profile` y `gmail.send`. El código ya no pide `gmail.compose`.
- Nombre de la app en la pantalla de Google: ÁGORA HISPANA. Página principal: la de producción.
- URI de redirección de staging añadida; en vista previa el origen es el de la rama.
- **Pendiente:** publicar la app de OAuth. Google exige una URL de privacidad válida (`/privacidad`, que llega a
  producción con este incremento). Mientras siga en «Prueba» solo entran los usuarios de prueba y el permiso de Gmail caduca a los 7 días.

## Visión de Control informativa (mismo día, segunda entrega)

Dirección pidió quitar del panel las conexiones (Gmail, vidIQ, redes) y los indicadores técnicos. Ahora muestra:
noticias del partido (pp.es), titulares de medios, diez temas alrededor de la orbe con su número de noticias de siete días
(tocar un tema filtra las listas), «Lo más importante hoy», la bandeja de decisiones, el embudo de la comunidad, la cuenta
atrás de plazos, el programa por temas y PEPE. Las conexiones siguen en Configuración y los indicadores en Observatorio.

«Lo más importante hoy» lo redacta un modelo de gama alta a través de `src/lib/modelo.ts` (Model Gateway mínimo):
`ANTHROPIC_API_KEY` (por defecto `claude-opus-5-5`) u `OPENAI_API_KEY` (por defecto `gpt-4.1`); `MODELO_ALTO` cambia el modelo.
El modelo solo elige titulares de la lista y añade una frase; título y enlace salen de la base. Un resumen cada seis horas como mucho.
Sin clave, el panel dice «Sin modelo conectado» y enseña los titulares. **No comprobado con un modelo real:** no hay clave en el entorno.

## Correcciones tras la verificación (mismo día)

| Fallo del Verifier | Arreglo |
| --- | --- |
| Inmigración recortada y condiciones omitidas | Medidas 35–46 y 140–143 completas, con sus condiciones |
| Veinte llamadas simultáneas eran veinte pasadas del Observador | Cerrojo por instancia y turno reservado en la base antes de leer |
| Las fichas del programa ganaban a las específicas y contestaban a un saludo | Coincidencia por palabra, dos aciertos mínimos para `prog26-*` y peso doble del título |
| La latencia de PEPE contaba al Observador | Filtro por `AG-01` en panel y Observatorio |
| `/privacidad` prometía editar datos y negaba guardar el interés en afiliarse | Texto ajustado a lo que hace el código |
| Enlaces de RSS de cualquier dominio, redirecciones seguidas, entidades sin decodificar | Solo `news.google.com`, sin seguir redirecciones, entidades decodificadas |

Queda sin resolver: `/privacidad` sin responsable designado ni contacto; la columna «Interés en afiliarse» sigue en la consola con los datos antiguos.
