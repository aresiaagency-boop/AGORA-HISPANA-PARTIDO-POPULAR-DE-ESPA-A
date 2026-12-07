# Operación — OS 3.0

## Ramas
| Rama | Para qué | Despliegue |
| --- | --- | --- |
| `main` | Producción | `agorahispanapp.vercel.app` |
| `os3-staging` | Staging de OS 3.0 | Vista previa de Vercel, sin la base de producción |
| ramas de trabajo | Un cambio cada una | Vista previa |

Nada entra en `main` sin `npm run check` y `npm run e2e` en verde y sin que el owner lo autorice. La protección de la rama `main` la activa el owner en GitHub → Settings → Branches.

## Comprobar un cambio
```bash
npm run check          # tipos, 60 evaluaciones y compilación
# con la app recién arrancada:
npm run e2e            # 34 comprobaciones de extremo a extremo
node scripts/capturas.mjs   # capturas en escritorio, tablet y móvil
```

## Publicar OS 3.0 (solo con autorización del owner)
1. Revisar la vista previa de `os3-staging`.
2. Decidir los seis puntos de compatibilidad de `00-auditoria.md`.
3. `git checkout main && git merge os3-staging && git push`.
4. Abrir `/api/health` y Visión de Control. La migración `003` se aplica sola.

## Rollback
Vercel → Deployments → despliegue anterior → *Promote to Production*. La base no necesita cambios: `003` solo añade tablas.

## Manual rápido
- **Visión de Control:** cifras medidas y conexiones. «Sin datos» significa que nadie lo mide todavía.
- **Bandeja de decisiones:** afiliados, piezas y correos que esperan a una persona.
- **Observatorio:** fuentes, indicadores y registro de eventos.
- **Workstations:** qué hace hoy cada agente.
- **La orbe:** muestra la última operación real. Pulsarla lleva a PEPE.

## Matriz semanal (sección XXI)
Lunes fuentes · martes verificación · miércoles explicaciones · jueves calendario · viernes actividad parlamentaria · sábado preguntas frecuentes y moderación · domingo calidad, coste, latencia y seguridad. *Definida; no automatizada: depende de AG-02.*

## Informe de incidencias de este incremento
| Incidencia | Estado |
| --- | --- |
| El prompt maestro llegó cortado en el adjunto | Resuelto: el owner lo pegó entero |
| El repositorio `flydish` no contiene el fondo de ondas | Abierto: dependencia pendiente |
| La plantilla de WhatsApp tomaba dirección y clave del mensaje entrante | Corregido en el generador; sin probar en n8n |
| Las pruebas E2E fallan si la base ya se usó | Documentado: necesitan una base recién sembrada |

## Plan de incrementos
1. **Hecho en staging:** auditoría, Liquid Diamond OS, orbe y fondo, eventos y SSE, Visión de Control, Observatorio, Workstations, pruebas.
2. Observatorio documental: lectura de fuentes con lista cerrada de dominios, versión y huella por documento, fichas rehechas contra fuentes oficiales.
3. Model Gateway y registro de coste por operación.
4. Integrador de WhatsApp: deduplicación, tope de espera, conservación, clasificación en nueve tipos.
5. Comunidad: publicaciones, comentarios y moderación.
6. Calendario con fechas confirmadas y previstas; compromisos públicos.
7. Seguridad: TLS en la base, MFA, copias de seguridad, limitador en Redis, retención.
