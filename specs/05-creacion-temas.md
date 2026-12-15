# M5 — Creación de temas

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación funcional en módulo M5.

## Propósito y alcance

El usuario crea temas dentro de un módulo usando uno de los 3 modos:
- Modo A — Temario completo con IA: usuario escribe el tema y nivel; IA propone ruta de subtemas (requiere key activa; sin fallbacks silenciosos si la IA falla).
- Modo B — Aprendizaje rápido: 1 a 3 lecciones con lo esencial (requiere key activa).
- Modo C — Cargar mi temario: pegar texto o subir PDF/DOCX/TXT/MD (permite carga manual propia disponible siempre).

Dentro de un módulo se pueden mezclar los 3 modos. Los subtemas se crean como "pendientes" y su contenido se genera al abrir su Sesión de estudio (carga única del tema, M6).

## Flujo y requisitos funcionales

1. El usuario entra al asistente de nuevo tema dentro de un módulo.
2. Elige uno de los 3 modos.
3. Si elige Modo A: escribe el tema y nivel; IA propone subtemas; usuario revisa, reordena, elimina o agrega antes de confirmar.
4. Si elige Modo B: 1 a 3 lecciones con lo esencial.
5. Si elige Modo C: pegar texto o subir archivo → extracción en servidor → IA lo estructura → pantalla de revisión obligatoria → confirmar.
6. Nada se guarda como definitivo sin confirmación del usuario.

## Límites

- Archivo máx. 5 MB.
- Texto extraído máx. 60 000 caracteres, procesado en bloques de ~8 000.
- Subtemas generados por tema entre 3 y 12.

## Criterios de aceptación

- Subir un PDF de temario produce una estructura editable.
- Nada se guarda como definitivo sin confirmación del usuario.
- Dentro de un módulo se pueden mezclar los 3 modos.

## Hitos y dependencias

- **Milestone:** M2 — Módulos y creación de temas.
- **Depende de:** M1 — Autenticación y onboarding.
- **Depende de:** M2 — Perfil de aprendizaje.
- **Depende de:** M3 — Pasarela de IA y bóveda de keys (keys configuradas).
- **Depende de:** M4 — Módulos de estudio (módulo creado).
- Ver decisiones abiertas en §13 M5 y §14 de `PROJECT_SPEC.md`.