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

- Generación perezosa por etapa, con streaming y botón cancelar.
- Material de estudio estructurado por subtemas, con puntos clave, secciones y ejemplos; la IA devuelve datos validados, nunca HTML, componentes ni código de interfaz.
- Lectura de profundización con Markdown, código resaltado y fórmulas.
- Regenerar una etapa con instrucción ("más simple", "más ejemplos").
- Todo lo generado se guarda y versiona.
- Al aprobar una evaluación, mostrar transición al siguiente tema recomendado. Solo generar la primera etapa del siguiente tema cuando el usuario continúe; el resto se genera cuando vaya a verlo.

## Límites

- `max_tokens` aproximado por etapa — notes 1 500, reading 2 500, exercises 1 500, review 1 000, quiz 1 500.
- Máx. 3 regeneraciones por etapa.

## Criterios de aceptación

- Abrir un subtema genera solo la primera etapa; volver a abrirlo no consume IA.
- Cada etapa se guarda y versiona independientemente.

## Hitos y dependencias

- **Milestone:** M3 — Motor de lecciones.
- **Depende de:** M1 — Autenticación y onboarding.
- **Depende de:** M2 — Perfil de aprendizaje.
- **Depende de:** M3 — Pasarela de IA y bóveda de keys.
- **Depende de:** M4 — Módulos de estudio y M5 — Creación de temas (tema creado).
- Ver decisiones abiertas en §13 M6 y §14 de `PROJECT_SPEC.md`.