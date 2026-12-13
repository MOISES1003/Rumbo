# M10 — Servidor MCP propio

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación funcional en módulo M10.

## Propósito y alcance

Un servidor MCP que expone el dominio de estudio, de modo que tu IA de terminal pueda consultar y operar sobre tus módulos. Usa el SDK oficial de TypeScript (`@modelcontextprotocol/sdk`) con esquemas Zod.

## Transportes

`stdio` en local (primero); HTTP remoto como ejercicio posterior (con autenticación).

## Herramientas (tools)

| Tool | Tipo | Qué hace |
|------|------|----------|
| `list_modules` | lectura | Lista los módulos del usuario con progreso |
| `get_module` | lectura | Detalle y temas de un módulo |
| `get_topic_tree` | lectura | Árbol de temas/subtemas con estado |
| `get_lesson` | lectura | Contenido de una etapa guardada |
| `get_progress_summary` | lectura | Resumen de avance y conceptos débiles |
| `create_study_module` | escritura | Crea un módulo |
| `add_topic_from_outline` | escritura | Agrega un tema desde un esquema dado |
| `record_quiz_result` | escritura | Registra un resultado (para pruebas) |
| `export_topic_notes` | lectura | Devuelve los apuntes en Markdown |

## Recursos (resources)

- `rumbo://modules/{id}/syllabus` — temario en Markdown.
- `rumbo://modules/{id}/notes` — apuntes acumulados.
- `rumbo://profile` — perfil de aprendizaje.

## Prompts

- `study_session` — "Guíame una sesión de estudio del módulo X usando mi perfil".
- `weekly_review` — "Resume lo que avancé y dónde fallé".

## Reglas del servidor

- Lectura por defecto; escritura solo con autenticación explícita.
- Nada de keys, ni siquiera enmascaradas, salen por MCP.
- Descripciones de cada tool que digan **cuándo** usarla.
- Errores con mensajes que el modelo pueda entender y corregir.
- Probar con **MCP Inspector** antes de conectarlo a la terminal.

## Ejercicios de aprendizaje sugeridos

1. Tool de solo lectura (`list_modules`) y probarla con el Inspector.
2. Agregar un recurso y comparar cuándo conviene recurso vs. tool.
3. Agregar un prompt reutilizable.
4. Añadir una tool de escritura con validación y confirmación.
5. Pasar de stdio a HTTP con autenticación.

## Hitos y dependencias

- **Milestone:** M5 — Servidor MCP (v1).
- **Depende de:** M1 — Autenticación y onboarding.
- **Depende de:** M2 — Perfil de aprendizaje.
- **Depende de:** M3 — Pasarela de IA y bóveda de keys.
- **Depende de:** M4 — Módulos de estudio y M5 — Creación de temas.
- **Depende de:** M6 — Motor de lecciones.
- **Depende de:** M7 — Evaluación y refuerzo.
- **Depende de:** M8 — Progreso y dashboard.
- Ver decisiones abiertas en §13 M10 y §13 de `PROJECT_SPEC.md`.