# M3 — Pasarela de IA y bóveda de keys

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación funcional en módulo M3.

## Propósito y alcance

Gestión de keys por proveedor, adaptadores, failover, registro de uso. El usuario aporta su propia key gratuita de IA (BYOK). El proyecto no paga IA. Cifrado AES-256-GCM; la UI solo muestra proveedor + últimos 4 caracteres. Eliminar key (borrado definitivo).

## Flujo y requisitos funcionales

1. Después del onboarding (M1 + M2), el usuario configura sus keys de IA.
2. Validar la key con una llamada mínima al guardarla.
3. Cifrado AES-256-GCM; la UI solo muestra proveedor + últimos 4 caracteres.
4. Eliminar key (borrado definitivo).
5. Failover entre las keys del propio usuario, incluso de proveedores diferentes habilitados, si una devuelve 429 o un error recuperable. No usar credenciales de plataforma ni de otro usuario.
6. Mensajes de error claros ("tu cuota diaria de Gemini se agotó, prueba mañana o agrega otra key").

## Límites

- 3 keys por usuario por defecto (configurable entre 1 y 5 desde ajustes globales).
- Timeout de 45 s por llamada.
- 2 reintentos con espera creciente.

## Criterios de aceptación

- Con dos keys y la primera simulando 429, la generación se completa con la segunda.
- Los mensajes de error son claros y sugeribles.
- El usuario puede eliminar una key en cualquier momento (hard delete).

## Hitos y dependencias

- **Milestone:** M3 — Pasarela de IA y bóveda de keys.
- **Depende de:** M1 — Autenticación y onboarding (usuario logueado).
- **Depende de:** M2 — Perfil de aprendizaje (el perfil se inyecta en los prompts).
- Ver decisiones abiertas en §14 de `PROJECT_SPEC.md`; confirmar la documentación y el estado vigente de Better Auth al implementar.