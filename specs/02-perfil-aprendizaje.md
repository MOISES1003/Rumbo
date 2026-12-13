# M2 — Perfil de aprendizaje ("contrato")

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación funcional en módulo M2.

## Propósito y alcance

Almacenar el "contrato" de aprendizaje del usuario que la IA siempre respeta en los prompts. Incluye campos objetivo general, contexto/orientación laboral, nivel actual, idioma, estilo de explicación, preferencias de ejercicios y reglas personales libres.

El perfil es editable en cualquier momento y se prepara como contexto para su inyección automática cuando se implemente el motor de generación de M3.

## Flujo y requisitos funcionales

1. Después del login/onboarding, el usuario accede a su perfil de aprendizaje.
2. El perfil incluye campos: objetivo general, contexto/orientación laboral, nivel actual, idioma, estilo de explicación (conciso/detallado, con muchos ejemplos, tono), preferencias de ejercicios (5, 10 o 20), reglas personales libres.
3. El perfil es editable en cualquier momento desde la configuración.
4. Cuando se genera una lección, el prompt incluye el perfil sin que el usuario lo repita (verificable con test del constructor de prompts).
5. Los niveles de contexto: perfil global → contexto del módulo → instrucciones del tema (cada nivel complementa o sobrescribe al anterior).

## Datos e integración

- `learner_profiles`: user_id, goal, work_context, level, language, style (jsonb), custom_rules (text[]), practice_exercise_count.
- Relación: perfil 1:1 con usuario.
- Prisma ORM 7 define el esquema persistente y sus migraciones.
- El perfil se inyecta automáticamente en el orden: reglas base → perfil del usuario → contexto del módulo → instrucciones del tema.

## Validación y seguridad

- Cada usuario solo puede editar su propio perfil.
- Validación Zod en el borde (formularios).
- El perfil se filtra siempre por `userId` en todas las consultas.
- No se permite acceder al perfil de otro usuario.

## Criterios de aceptación

- Perfil editable en cualquier momento desde la configuración.
- Al generar una lección, el prompt incluye el perfil del usuario (verificable con test).
- El perfil se calcula en el orden: reglas base → perfil usuario → contexto módulo → instrucciones tema.
- Un usuario normal no puede ver el perfil de otro usuario.

## Hitos y dependencias

- **Milestone:** M2 — Perfil de aprendizaje.
- **Depende de:** M1 — Autenticación y onboarding (usuario debe estar logueado).
- Ver decisiones abiertas en §3 M2, §6 y §13 del spec general.