# M4 — Módulos de estudio

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación funcional en módulo M4.

## Propósito y alcance

CRUD de módulos/cursos, tarjetas en dashboard, progreso agregado. Un módulo es un curso o ruta de aprendizaje que el usuario sigue. Los módulos son independientes y no bloquean entre sí.

## Flujo y requisitos funcionales

1. El usuario puede crear, editar, archivar y eliminar sus módulos.
2. Cada módulo tiene: título, descripción, objetivo, ícono/color, posición.
3. Los módulos se muestran en el dashboard como tarjetas con progreso.
4. Un módulo puede tener múltiples temas (M5).
5. Los temas dentro de un módulo son ramas independientes; completar una no bloquea las demás.

## Jerarquía de aprendizaje

módulo (curso) → tema general → tema específico/unidad de estudio. Ejemplo: Software → Arquitectura → Clean Architecture. Los temas generales son ramas independientes; iniciar o completar una rama no bloquea las demás.

## Límites

- Máx. 20 módulos activos por usuario.

## Criterios de aceptación

- Crear, editar, archivar y eliminar un módulo.
- El progreso se calcula desde sus temas.
- Las ramas generales son independientes; completar una no bloquea otras.

## Hitos y dependencias

- **Milestone:** M4 — Módulos y creación de temas.
- **Depende de:** M1 — Autenticación y onboarding (usuario logueado).
- **Depende de:** M2 — Perfil de aprendizaje (el perfil se inyecta).
- **Depende de:** M3 — Pasarela de IA y bóveda de keys (las keys están configuradas).
- Ver decisiones abiertas en §13 M4 y §14 de `PROJECT_SPEC.md`.