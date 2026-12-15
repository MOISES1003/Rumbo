# M6 — Motor de lecciones

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación funcional en módulo M6.

## Propósito y alcance

Flujo visible por tema específico: 1) Aprender (notes + reading), 2) Practicar (exercises + review), 3) Evaluar (final_quiz). Las cinco etapas internas mantienen esquemas y persistencia propios, pero la interfaz las agrupa en estos tres pasos.

## Flujo y requisitos funcionales

1. **Aprender** (`notes` + `reading`): Generación de apuntes y lectura de profundización.
2. **Practicar** (`exercises` + `review`): Ejercicios de práctica con solución oculta y preguntas de repaso.
3. **Evaluar** (`final_quiz`): Cuestionario final por tema.

Las cinco etapas internas mantienen esquemas y persistencia propios, pero la interfaz las agrupa en estos tres pasos.

## Funcionalidades

- Carga única de la Sesión de estudio: al abrir un tema, una sola petición `POST /api/topics/[topicId]/lessons/generate-all` genera o reutiliza secuencialmente las 5 etapas (`notes`, `reading`, `exercises`, `review`, `final_quiz`) y el cliente las mantiene en memoria. Cambiar entre Apuntes, Lectura, Ejercicios, Repaso y Cuestionario **no** ejecuta ninguna consulta al endpoint. Una etapa ya `ready` se reutiliza sin consumir IA.
- La regeneración explícita de una etapa (p. ej. refuerzo por conceptos fallados) usa `POST /api/topics/[topicId]/lessons/[stage]` con `force` y foco opcional, y actualiza solo esa etapa en la memoria del cliente.
- **Pendiente:** streaming y botón cancelar durante la generación; hasta implementarlos, la carga muestra su estado y progreso por logs en servidor y navegador.
- Material de estudio estructurado por subtemas, con puntos clave, secciones y ejemplos; la IA devuelve datos validados, nunca HTML, componentes ni código de interfaz.
- Lectura de profundización con Markdown, código resaltado y fórmulas.
- Regenerar una etapa con instrucción ("más simple", "más ejemplos").
- Todo lo generado se guarda y versiona. Cada versión registra el `promptVersion` y el modelo concreto que respondió esa etapa (puede diferir entre etapas si actuó un respaldo; `null`/`unknown` si el proveedor no lo reporta).
- Al aprobar una evaluación, mostrar transición al siguiente tema recomendado. Al continuar, la Sesión de estudio del nuevo tema ejecuta la misma carga única `generate-all` (con reutilización de versiones `ready`); no se genera contenido en segundo plano fuera de una sesión abierta.
- Si una etapa de la carga inicial falla, las demás pueden mostrarse y esa etapa se reporta sin contenido; si ninguna carga, se muestra error visible con reintento de la carga única.

## Límites

- `max_tokens` aproximado por etapa — notes 1 500, reading 2 500, exercises 1 500, review 1 000, quiz 1 500.
- Máx. 3 regeneraciones por etapa.

## Criterios de aceptación

- Abrir la Sesión de estudio ejecuta una sola llamada a `generate-all`; navegar entre etapas no ejecuta ninguna consulta al endpoint.
- Volver a abrir el tema (o reintentar la carga) reutiliza las etapas `ready` sin consumir IA.
- Cada etapa se guarda y versiona independientemente, con el modelo concreto que la generó.
- Un fallo parcial deja visibles las etapas cargadas y reporta la faltante; sin etapas cargadas hay error visible y reintento.

## Hitos y dependencias

- **Milestone:** M3 — Motor de lecciones.
- **Depende de:** M1 — Autenticación y onboarding.
- **Depende de:** M2 — Perfil de aprendizaje.
- **Depende de:** M3 — Pasarela de IA y bóveda de keys.
- **Depende de:** M4 — Módulos de estudio y M5 — Creación de temas (tema creado).
- Ver decisiones abiertas en §13 M6 y §14 de `PROJECT_SPEC.md`.