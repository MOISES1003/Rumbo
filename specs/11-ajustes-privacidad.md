# M11 — Ajustes y privacidad

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación funcional en módulo M11.

## Propósito y alcance

Editar perfil, gestionar keys, idioma, tema claro/oscuro, exportar mis datos, eliminar cuenta. Aviso visible sobre planes gratuitos de proveedores.

## Aviso visible

Los planes gratuitos de algunos proveedores pueden usar el contenido enviado para mejorar sus productos; no ingreses datos personales sensibles.

## Funcionalidades

1. **Editar perfil:** actualizar objetivo, contexto, nivel, idioma, estilo, preferencias.
2. **Gestionar keys:** ver/actualizar keys de IA, rotar key, borrar key.
3. **Idioma:** alternar entre tema claro y oscuro.
4. **Exportar mis datos:** exportar todo el datos de estudio en un archivo ZIP formateado.
5. **Eliminar cuenta:** borrar todos los datos de estudio del usuario (mismo proceso que en admin, autenticado con la propia cuenta).

## Seguridad

- Las keys de usuario se cifran con AES-256-GCM (`ENCRYPTION_KEY` en variables de entorno).
- El cliente solo ve `last4` de las keys.
- Exportar y eliminar datos desde ajustes con verificación en servidor.
- No se comparten keys ni contenido de estudio con terceros.

## Criterios de aceptación

- El usuario puede exportar sus datos completos.
- El usuario puede eliminar su cuenta (mismo proceso que admin, pero desde su cuenta).
- Las keys nunca se devuelven completas al cliente.

## Hitos y dependencias

- **Depende de:** M1 — Autenticación y onboarding.
- **Depende de:** M2 — Perfil de aprendizaje.
- **Depende de:** M3 — Pasarela de IA y bóveda de keys.
- **Depende de:** M4 — Módulos de estudio y M5 — Creación de temas.
- **Depende de:** M6 — Motor de lecciones.
- **Depende de:** M7 — Evaluación y refuerzo.
- **Depende de:** M8 — Progreso y dashboard.
- **Depende de:** M10 — Servidor MCP propio (opcional, para exposición de dominio).

**Nota:** La eliminación de cuenta la inicia el propio usuario desde sus ajustes, nunca un administrador.

## Hitos y dependencias

- **Milestone:** M11 — Ajustes y privacidad.
- **Depende de:** M1 — Autenticación y onboarding.
- **Depende de:** M2 — Perfil de aprendizaje.
- **Depende de:** M3 — Pasarela de IA y bóveda de keys.
- **Depende de:** M4 — Módulos de estudio y M5 — Creación de temas.
- **Depende de:** M6 — Motor de lecciones.
- **Depende de:** M7 — Evaluación y refuerzo.
- **Depende de:** M8 — Progreso y dashboard.
- Ver decisiones abiertas en §13 M11 y §14 de `PROJECT_SPEC.md`.