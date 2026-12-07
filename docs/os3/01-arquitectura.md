# Arquitectura — OS 3.0

## Nivel conceptual
**Qué es.** Un sistema de asistencia y mensajería pública (SAAMP) que reúne información verificable y la sirve por canales identificados. No perfila, no registra intención de voto y no personaliza por origen.

**Objetivos.** 1) Toda afirmación tiene fuente y fecha. 2) Todo lo que sale pasa por una persona. 3) Todo lo que ocurre queda registrado. 4) Lo que no se mide no se muestra como dato.

**Módulos.** A Observatorio · B Personas digitales (PDA-01 a 03) · C Workstations (AG-01 a 10) · D Integrador de WhatsApp · Observatorio del partido · Centro de información ciudadana · Comunidad · Calendario.

**Política editorial.** Detectar → verificar → contrastar → documentar → aprobar → publicar. Las propuestas no se presentan como derechos. Los errores se corrigen en público.

**Gobernanza.** El owner decide el modo (demo u oficial), aprueba las publicaciones y responde de los datos. Los agentes preparan; no deciden.

## Diagrama GIEM
```mermaid
flowchart TB
  subgraph C1[Capa 1 · Frontend · Vercel]
    UI[Next.js: Visión de Control, secciones, espacio del usuario]
  end
  subgraph C3[Capa 3 · Orquestador · n8n]
    PEPE[PEPE / AG-01]
    WA[Rama WhatsApp · desactivada]
  end
  subgraph C5[Capa 5 · PostgreSQL]
    DB[(21 tablas · event_log)]
  end
  subgraph C6[Capa 6 · Redis]
    R[(búfer de WhatsApp)]
  end
  subgraph C7[Capa 7 · Motores de IA]
    M[OpenAI en n8n · Model Gateway pendiente]
  end
  UI -- REST + sesión --> API[API /api/v1]
  API --> DB
  API -- SSE autenticado --> UI
  API -- webhook con credencial --> PEPE
  PEPE -- herramientas HTTP con token --> API
  PEPE --> M
  WA --> R --> PEPE
  EXT[vidIQ · Higgsfield · Gmail] --- API
```
Capas 2 (GitHub) y 4 (EasyPanel y Docker) son el soporte: ver `02-operacion.md`.

## Flujo de un evento
`operación → auditar() → registro_auditoria + event_log → /api/v1/eventos (SSE) → orb.emit("manifest") → orbe`

## Contrato de eventos (v1.0)
```json
{
  "event_id": "uuid", "event_type": "objeto.accion", "schema_version": "1.0",
  "correlation_id": "uuid", "source": "equipo | pepe | sistema",
  "timestamp": "ISO 8601 UTC", "authorized_scope": "equipo",
  "payload": {}, "processing_status": "procesado",
  "orb": { "action": "objeto.accion", "intensity": "subtle | medium | high", "status": "estado", "message": "texto" }
}
```
`orb` es `null` si el evento no es una operación que la orbe deba mostrar. La tabla de traducción está en `src/lib/orb-events.ts` y tiene 15 evaluaciones.

## Estados de la orbe y su origen real
| Estado | Lo dispara |
| --- | --- |
| `receiving` | Llega un mensaje a PEPE, un alta o una propuesta |
| `thinking` | Petición a PEPE en vuelo; ranking recalculado |
| `consulting_official_source` | PEPE consulta fichas o las reglas del INE |
| `validating` | Pieza programada |
| `manifesting` | PEPE responde; se publica; se envía un correo |
| `success` | Aprobación, baja, edición, conexión |
| `warning` | Rechazo, bloqueo por límites, envíos fallidos |
| `blocked` | Algo espera la decisión de una persona |
| `idle` | Nada en curso |
| `listening` | **Sin origen todavía**: reservado a la transcripción de audio de WhatsApp |

## Inventario de API
| Ruta | Método | Acceso | Qué hace |
| --- | --- | --- | --- |
| `/api/health` | GET | público | Estado y tipo de base |
| `/api/v1/estado` | GET | equipo | Cifras del panel |
| `/api/v1/eventos` | GET (SSE) | equipo | Flujo de eventos |
| `/api/v1/operaciones/[codigo]` | POST | equipo | 24 operaciones |
| `/api/v1/pepe` | POST | sesión | Mensaje a PEPE |
| `/api/v1/pepe/herramientas/[nombre]` | POST | token de n8n | 5 herramientas |
| `/api/v1/alta` | POST | sesión | Alta con consentimiento |
| `/api/v1/baja` | POST | enlace firmado | Baja |

## Modelo de datos: lo que pide OS 3.0 y lo que hay
| Entidad del prompt | Tabla actual | Estado |
| --- | --- | --- |
| users, consents | `personas`, `consentimientos` | Hecho |
| roles, permissions | En código (`owner`, `equipo`, `persona`) | Parcial |
| public_sources | `public_sources` | Hecho (10 fuentes) |
| documents, policy_proposals | `fichas` | Parcial: faltan versión, huella y autor |
| source_versions, document_embeddings, legislative_updates, public_commitments | — | Pendiente |
| public_events, electoral_calendar | `actos` y `src/lib/voto.ts` | Parcial |
| community_posts, comments, moderation_cases | — | Pendiente |
| citizen_requests, tasks | `propuestas` | Parcial |
| whatsapp_ingestions | `conversaciones` | Parcial |
| agents | `src/lib/agentes.ts` (versionado en código) | Hecho |
| agent_executions, event_log | `agent_executions`, `event_log` | Hecho |
| editorial_reviews, public_content | `aprobaciones`, `piezas`, `publicaciones` | Hecho |
| audit_logs | `registro_auditoria` | Hecho |
| system_metrics, model_usage | — | Pendiente (coste por operación) |

No se han renombrado las tablas existentes: funcionan y renombrarlas rompería producción sin ganar nada.

## Design System — Liquid Diamond OS
- **Color:** obsidiana `#050508` · oro real `#D4AF37` · oro blanco `#F5E3A4` · lapislázuli `#26619C` · plasma azul `#0066FF`. Verde, naranja y rojo solo para estado.
- **Superficie:** cristal tallado con filo de plasma oro-lapislázuli que circula y se enciende donde se toca; barras con desenfoque de fondo.
- **Núcleo:** `LivingGoldenOrb` original. **Fondo:** campo hexagonal.
- **Tipografía:** de sistema (familia Apple donde existe), numerales monoespaciados, titulares que se encienden al entrar.
- **Toque:** objetivos de 46 px, onda dorada y lapislázuli al pulsar.
- **Accesibilidad:** foco visible, `aria-live` en la orbe y en los avisos, sin información solo por color, `prefers-reduced-motion` respetado. *Contraste no auditado con herramienta: pendiente para declarar WCAG 2.2 AA.*
- La animación no contiene lógica: lee eventos y nada más.
