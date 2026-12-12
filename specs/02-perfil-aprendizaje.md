# M2 — Perfil de aprendizaje ("contrato")

**Estado:** definido por `specs/PROJECT_SPEC.md`; incorporación inicial en milestone M1.

## Propósito y alcance

Capturar preferencias persistentes de aprendizaje para que las generaciones se adapten al usuario sin que deba repetirlas. Incluye formulario guiado, campo libre, edición y vista previa del perfil interpretado por la IA.

## Requisitos funcionales

- Campos: objetivo general, contexto/orientación laboral, nivel actual, idioma, estilo de explicación (concisión/detalle, ejemplos y tono), preferencias de ejercicios y reglas personales.
- Preferencia personal de práctica: cantidad de ejercicios por tema específico, con opciones iniciales de 5, 10 o 20.
- Permitir editar el perfil en cualquier momento.
- Preparar el perfil como contexto global; su integración automática en generaciones se completa junto con el motor de lecciones de M3.
- El contexto se combina en el orden global (perfil) → módulo → tema; cada nivel puede complementar o sobrescribir al anterior.
- Salida por defecto en el idioma del perfil.

## Datos y límites

- Persistir en `learner_profiles`: `user_id`, `goal`, `work_context`, `level`, `language`, `style` (JSONB), `custom_rules` (texto) y `practice_exercise_count`.
- Objetivo general (`goal`): máximo 1.500 caracteres.
- Reglas personales: máximo 10.
- `practice_exercise_count` es una preferencia del usuario, no una configuración de `app_settings` ni del administrador. Validar que el valor seleccionado pertenezca a las opciones disponibles.
- Los valores indicados son límites del spec general; si se vuelven configurables, leerlos mediante la configuración global de `core`.

## Seguridad y validación

- Validar entradas con Zod en el borde y asociar cada perfil al usuario autenticado.
- Tratar el perfil como contexto de usuario, no como permiso para saltarse las reglas base del prompt.
- El administrador no puede leer perfiles de otras cuentas; el rol de admin no cambia el filtro por `userId`.

## Criterios de aceptación

- El usuario puede guardar y editar su perfil dentro de los límites definidos.
- El usuario puede cambiar su cantidad de ejercicios de práctica y esa preferencia se aplica al generar ejercicios para cada tema específico.
- La vista previa muestra el contenido que se incorporará al contexto.
- Un test verifica que el contexto se componga en orden perfil → módulo → tema. Las generaciones de M3/M6 deben incluir este contexto automáticamente.

## Hitos y dependencias

- **Milestone:** M1 — Acceso y perfil.
- **Depende de:** M0; el onboarding de M1 coordina su creación.
- **Consumidores:** M3/M6 y cualquier generación posterior que construya prompts.
