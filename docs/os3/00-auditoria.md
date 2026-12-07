# Auditoría previa — OS 3.0 (sección IV)

Fecha: 7 de diciembre de 2026. Cada punto dice cómo se comprobó. Lo que no se pudo comprobar hoy lo dice.

## 1. Repositorio y despliegue
- GitHub: `aresiaagency-boop/AGORA-HISPANA-PARTIDO-POPULAR-DE-ESPA-A`, **público**. Rama `main` en `cd2f8b1` (11 nov), sin cambios durante la pausa. *Comprobado con `git fetch`.*
- Vercel: proyecto `agorahispanapp`, plan Hobby, despliega al subir a `main`. Dominio `agorahispanapp.vercel.app`. *Visto en el panel el 11 nov; hoy responde.*

## 2. Estructura, framework y versiones
Next.js 16.4.6 (App Router, Turbopack) · React 19.3.1 · TypeScript estricto · Node 22 · `pg` · PGlite 0.5.16 solo para demo sin base. Sin dependencias de interfaz. *Leído de `package.json`; `npm run check` en verde.*

## 3. Rutas, middleware, autenticación y permisos
- No hay `middleware` ni `proxy`: la guardia está en cada página y ruta (`src/lib/guardias.ts`).
- Sesión: cookie firmada con HMAC (`AUTH_SECRET`, sin valor por defecto). Entrada con Google OIDC (PKCE, state, nonce) o con la cuenta del owner.
- Roles: `owner`, `equipo` (`EQUIPO_EMAILS`), `persona`. En demo, lo público solo lo ve el equipo.
- Las rutas que cambian algo exigen el mismo origen. Las herramientas de n8n exigen token.
- *Comprobado con `npm run e2e` (34 comprobaciones).*

Rutas: `/` · `/entrar` · `/alta` · `/mi-espacio` · `/puedo-votar` · `/servicios` · `/baja` · `/consola` y 24 secciones · `/api/auth/{entrar,salir,google,google/callback}` · `/api/v1/{estado,eventos,operaciones/[codigo],pepe,pepe/herramientas/[nombre],alta,baja}` · `/api/health`.

## 4. Consola del navegador y red (producción)
`/consola` con sesión de owner, 7 dic: **ningún error de la aplicación**; 29 peticiones, todas 200. Los únicos mensajes de consola son de una extensión de cartera del navegador, ajena a la app.

Estado visto en producción: Base de datos, Acceso Google, Gmail y vidIQ en línea · Higgsfield por sesión de agente · n8n, Instagram, Facebook y TikTok pendientes · WhatsApp apagado · 5 perfiles, 2 decisiones pendientes.

## 5. Agentes existentes
PEPE (orquestador: modo local en la app; flujo de n8n generado) · HERMES (correo) · motores deterministas del Estudio Viral (ranking, rúbrica, límites, guiones) · motor «¿Puedo votar?». El mapa completo y su estado real está en `src/lib/agentes.ts` y en la sección Workstations.

## 6. Integrador de WhatsApp (sección XII)
Referencia: `infrastructure/n8n/origen/AgenteWhatsapp.json` (plantilla del owner, saneada). Flujo generado: `infrastructure/n8n/pepe.workflow.json`, con la rama de WhatsApp **desactivada**.

| Punto a auditar | Resultado |
| --- | --- |
| Nodos obsoletos | Retirados `calendarId` y `locationId` |
| Referencias a credenciales | Retiradas todas; se asignan en n8n |
| Datos fijados (`pinData`) | Traía un teléfono y una clave reales. Eliminados. **La clave debe rotarse** |
| **URLs y claves dinámicas** | **Fallo grave en la plantilla**: la dirección del servidor y la clave de Evolution se leían del propio mensaje entrante. Quien llamase al webhook podía dirigir a n8n a cualquier dirección con esa clave. **Corregido** en el generador: dirección e instancia fijas, clave en credencial. *Sin probar dentro de n8n* |
| Identificadores de instancia | Fijos al generar (`EVOLUTION_INSTANCIA`) |
| Normalización de teléfonos | Retirado el ajuste argentino; queda el número tal cual llega |
| Zonas horarias | La plantilla sumaba 3 horas a mano. Pendiente: UTC al guardar, Europe/Madrid al mostrar |
| Bucles de espera y carreras | El búfer de Redis espera y reintenta sin tope ni bloqueo. **Pendiente** |
| Procesamiento duplicado | No hay deduplicación por id de mensaje. **Pendiente** |
| Conservación de mensajes | Sin política definida. **Pendiente** |
| Conector autorizado | El owner usa Evolution API (no oficial). La sección XII pide conectores compatibles con las condiciones del proveedor: **decisión del owner** |

## 7. PostgreSQL
21 tablas, migraciones versionadas en `src/lib/esquema.ts` que se aplican solas: `personas consentimientos firmas fichas senales patrones oportunidades piezas aprobaciones publicaciones metricas medios correos conexiones conversaciones propuestas actos registro_auditoria` y, nuevas en este incremento, `event_log agent_executions public_sources`. Producción usa el PostgreSQL de EasyPanel con el puerto expuesto y sin TLS (`DATABASE_SSL=off`): **riesgo** (ver 11).

## 8. Workflows de n8n
Vistos el 11 nov: «PEPE» (plantilla original, publicado) y «PEPE · Ágora Hispana» (importado en borrador, sin credenciales). *No revisados hoy.* Mission Control marca n8n como pendiente: `PEPE_N8N_URL` sigue sin definir.

## 9. Docker y EasyPanel
Proyecto `agorahispanapp`, vistos el 11 nov: `evolution-api-redis`, `n8n`, `n8n-db`, `n8n-runner`, `postgres`, `redis`. *No inspeccionados hoy: redes, volúmenes y copias de seguridad sin verificar.*

## 10. Componentes visuales reutilizables
| Componente | Dónde está | Resultado |
| --- | --- | --- |
| `LivingGoldenOrb` | `aresiaagency-boop/buroinstant` @ `6113509`, `src/components/LivingGoldenOrb.tsx` | **Encontrado y reutilizado tal cual**, con sus estilos literales (`src/app/orbe.css`). Tres cambios mínimos: ruta de importación, campo `status` del evento y nombre de la app en la etiqueta accesible |
| Ondas gravitacionales de FlyDish | `aresiaagency-boop/flydish` | **No encontrado**: el repositorio solo contiene un `README.md`. **Dependencia pendiente** |
| `HexagonalGravityField` | `buroinstant`, `src/components/HexagonalGravityField.tsx` | Componente de AresiaAgency disponible. Se usa como fondo con la paleta adaptada. **No es el de FlyDish y no se presenta como tal** |

## 11. Riesgos y dependencias
| Riesgo | Gravedad | Qué hacer |
| --- | --- | --- |
| Base de datos expuesta a internet sin TLS | Alta | Activar TLS o restringir por IP; rol propio de la app |
| Clave de Evolution que estuvo en un archivo compartido | Alta | Rotarla |
| Repositorio público | Media | Decidir si pasa a privado (no contiene claves) |
| Sin copias de seguridad verificadas ni plan de recuperación | Alta | Configurar y probar una restauración |
| Sin MFA para administradores | Media | Activarla en Vercel, GitHub, Google y EasyPanel |
| Sin responsable de datos ni evaluación de impacto | Alta | Antes de tratar datos reales |
| Límite de 60 s por función en Vercel | Baja | El flujo SSE reconecta solo; comprobado en local, no en Vercel |
| Limitador de peticiones en memoria | Media | Pasarlo a Redis |
| PGlite en vistas previas de Vercel | Media | Sin comprobar; definir `DATABASE_URL_STAGING` |

Dependencias no disponibles: fondo original de FlyDish · credenciales de n8n · cuentas sociales enlazadas · autorización del partido · Redis y pgvector desde la app.

## 12. Compatibilidad de lo existente con OS 3.0 (decisiones del owner)
Lo siguiente funciona hoy pero choca con el nuevo prompt. **No se ha cambiado**: se necesita decisión.

1. **Estudio Viral.** Puntúa «enganche y retención» y dirige cada oportunidad a un «perfil». La sección X prohíbe optimizar para cambiar la intención de voto y la XIV personalizar por origen. Propuesta: pasa a «Estudio editorial», se retira el perfil y la demanda queda como investigación de formatos.
2. **Firma de «interés en afiliarse».** La sección XV prohíbe registrar compromisos individuales de apoyo y la XIII pide enlaces oficiales de afiliación. Propuesta: sustituir la firma por el enlace al canal oficial del partido.
3. **País de origen en el perfil.** No se usa para segmentar, pero se guarda. Propuesta: retirarlo o dejarlo solo para estadística agregada.
4. **«Afiliado VIP».** El prompt habla de «comunidad digital de participación voluntaria». Propuesta: «Comunidad».
5. **Fuentes de las fichas.** Varias citan prensa. La sección XIII pide URL canónica de la fuente oficial. Hay que rehacerlas contra pp.es, BOE y el resto de fuentes registradas.
6. **Directorio `/servicios`.** Fuera del alcance de OS 3.0. Mantener o retirar.

## 13. Rollback
- Producción no se ha tocado: todo está en la rama `os3-staging`.
- La migración `003` solo añade tablas. El código anterior las ignora, así que volver atrás no exige tocar la base.
- Para deshacer tras publicar: Vercel → Deployments → despliegue anterior → *Promote to Production* (un clic), o `git revert` del merge en `main`.
- Las vistas previas no usan la base de producción (`src/lib/db.ts`).
