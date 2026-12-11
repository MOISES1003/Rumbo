# M10 — Servidor MCP propio

**Estado:** v1 en milestone M5; capacidades avanzadas en M7.

## Propósito y alcance

Exponer el dominio de estudio a clientes MCP usando herramientas, recursos y prompts; web y MCP deben invocar los mismos servicios de `packages/core`.

## Transporte y alcance por fase

- **M5 / v1:** transporte `stdio` local, tres herramientas de lectura y un recurso, probados con MCP Inspector y conectados a la terminal.
- **M7 / avanzado:** herramientas de escritura, prompts reutilizables, transporte HTTP con autenticación y exportación Markdown/PDF.
- El roadmap no especifica cuáles tres tools ni cuál resource forman el conjunto mínimo de v1; decidirlo antes de implementarlo, seleccionando del catálogo de §9.

## Catálogo descrito en el spec general

Herramientas de lectura: `list_modules`, `get_module`, `get_topic_tree`, `get_lesson`, `get_progress_summary`, `export_topic_notes`.

Herramientas de escritura posteriores: `create_study_module`, `add_topic_from_outline`, `record_quiz_result`.

Recursos: `rumbo://modules/{id}/syllabus`, `rumbo://modules/{id}/notes`, `rumbo://profile`.

Prompts posteriores: `study_session` y `weekly_review`.

## Reglas de seguridad e integración

- Mismo dominio/servicios de `packages/core`; no duplicar lógica de negocio en el adaptador MCP.
- Lectura por defecto; escritura requiere autenticación explícita y queda para la fase correspondiente.
- Todas las operaciones se limitan a los datos del usuario autenticado; validar entradas con Zod.
- Nunca exponer keys, incluso enmascaradas; no incluir herramientas administrativas.
- Tools con nombres `snake_case`, descripciones que indiquen cuándo usarlas y errores corregibles.
- Verificar confianza y permisos de servidores MCP usados durante desarrollo; Neon solo en ramas de desarrollo.

## Criterios de aceptación

- v1: Inspector descubre y ejecuta tres tools de lectura y un resource sobre la cuenta propia.
- La terminal puede listar módulos del usuario mediante MCP.
- Pruebas demuestran que un usuario no accede a datos de otro y que ninguna respuesta contiene credenciales.
- Herramientas de escritura no están disponibles sin autenticación explícita.

## Hitos y dependencias

- **M5:** versión inicial de solo lectura.
- **M7:** escritura, prompts, HTTP autenticado y extras.
- **Depende de:** M4–M8 según servicio expuesto; el adaptador no altera los controles de autorización de `core`.
