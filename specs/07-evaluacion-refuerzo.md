# M7 — Evaluación y refuerzo

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación funcional en módulo M7.

## Propósito y alcance

Ejercicios de práctica con solución oculta, preguntas de repaso, examen final de cada tema general. Preguntas de opción múltiple, verdadero/falso y respuesta corta. Explicación de cada respuesta. Nota mínima definida por el administrador (70 % por defecto; ver §15).

## Flujo y requisitos funcionales

1. Ejercicios de práctica con solución oculta y explicación de cada respuesta.
2. Preguntas de repaso sobre los conceptos clave.
3. Examen final de cada tema general.
4. Intento de práctica y examen (historial de intentos).
5. Aprobación de un tema específico lo marca completado y ofrece el siguiente tema recomendado, sin bloquear la posibilidad de iniciar otras ramas.
6. Si falla, la app genera refuerzo enfocado en los errores.

## Funcionalidades

- Preguntas de opción múltiple, verdadero/falso y respuesta corta.
- Explicación de cada respuesta.
- Nota mínima definida por el administrador (70 % por defecto; configurable por admin en §15).
- Refuerzo automático sobre los conceptos fallados.
- Historial de intentos.

## Límites

- 8–12 preguntas por examen por defecto (10 por defecto).
- El administrador puede configurar los límites dentro del rango global de 5–20.
- La cantidad de ejercicios de práctica la elige cada usuario en su perfil (opciones iniciales: 5, 10 o 20); el administrador no elija esa preferencia.

## Criterios de aceptación

- Aprobar marca el tema específico como completado y recomienda el siguiente.
- Reprobar ofrece refuerzo, sin bloquear otras ramas generales.
- La cantidad de ejercicios de práctica la elige el usuario en su perfil, no el administrador.

## Hitos y dependencias

- **Milestone:** M4 — Evaluación y progreso.
- **Depende de:** M1 — Autenticación y onboarding.
- **Depende de:** M2 — Perfil de aprendizaje.
- **Depende de:** M3 — Pasarela de IA y bóveda de keys.
- **Depende de:** M4 — Módulos de estudio y M5 — Creación de temas.
- **Depende de:** M6 — Motor de lecciones (etapas generadas).
- Ver decisiones abiertas en §13 M7 y §14 de `PROJECT_SPEC.md`.