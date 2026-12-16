# Versiones de ÁGORA HISPANA

La versión desplegada se lee en `/api/health` (campo `version`, desde la 3.2.0), en la cabecera de la consola (pantallas de más de 640 px) y al pie del espacio del miembro.
Una versión está publicada cuando su solicitud está fusionada en `main` y Vercel la ha desplegado. La columna «Dónde está» dice lo que se puede comprobar con git.
Las versiones anteriores a la 3.2.0 se numeraron después, sin etiqueta de git: hasta entonces `package.json` decía 0.1.0.

| Versión | Fecha | Qué trae | Dónde está |
| --- | --- | --- | --- |
| 3.3.0 | 16 dic 2026 | Creadores de propuestas: cualquier miembro aprobado da forma a una idea con la guía de PEPE, ve con qué temas del programa encaja y apoya las de otros; gráficos de apoyos por propuesta y por tema. Dirección revisa, publica, clasifica por tema y borra; el título y el texto de un miembro no se cambian. De cada apoyo se guarda una huella, sin persona ni fecha. Ficha electoral del miembro (censo, mesa y colegio que anota él mismo). CRM en Miembros: recuentos por municipio, origen, intereses y consentimientos, buscador y ficha completa de cada miembro con sus propuestas. Boletín semanal en borrador. Propuestas por revisar en la bandeja de la Visión de Control. | `os3-staging` (solicitud 3) |
| 3.2.0 | 16 dic 2026 | Espacio del miembro como camino guiado para poder votar: una pregunta por pantalla, ruta numerada con plazo, días que quedan y enlace oficial en cada paso (inscripción, censo, mesa electoral, día de votación). Propuestas por los temas que la persona eligió. PEPE y «¿Puedo votar?» cuentan lo mismo que el camino, con los trece países con acuerdo, y los tres dicen cuándo un plazo ha cerrado. Número de versión visible. Se retira la barra que subía al dar consentimientos. | `os3-staging` (solicitud 3) |
| 3.1.2 | 9 dic 2026 | Correcciones del modo `comunidad` hasta la verificación apta: línea de identidad visible en móvil, sin actos ficticios, correo real solo con responsable designado. | `os3-staging` (solicitud 3) |
| 3.1.1 | 7 dic 2026 | Seguridad: la consola ya no entrega datos sin sesión. | `main` (solicitud 2) |
| 3.1.0 | 7 dic 2026 | Código del modo `comunidad`: registro abierto con aprobación de Dirección, acceso solo con Google, línea fija de independencia. El modo lo enciende el owner; producción sigue en `demo`. | `main` (solicitud 2) |
| 3.0.2 | 7 dic 2026 | Programa 2026 por temas, Observador de noticias, Visión de Control informativa, menú por módulos, alta sin firma, privacidad. | `main` (solicitud 1) |
| 3.0.1 | 7 dic 2026 | OS 3.0: orbe original, flujo de eventos, Observatorio, Workstations, diseño Liquid Diamond. | `main` (solicitud 1) |
| 0.1.0 | 11 nov 2026 | Primera beta: PEPE, Estudio, alta con Google, aprobación de miembros. | Sustituida |
