# M8 — Progreso y dashboard

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación funcional en módulo M8.

## Propósito y alcance

Home, mapa del módulo, estadísticas simples. "Continuar donde me quedé", barra de progreso por módulo y tema, mapa tipo ruta con estados (bloqueado, en curso, completado), historial de temas pasados.

## Flujo y requisitos funcionales

1. Home: muestra módulos y "Continuar donde me quedé".
2. Mapa del módulo: nodos con estados (bloqueado, en curso, completado).
3. Barra de progreso por módulo y tema.
4. Historial de temas pasados.
5. "Continuar" prioriza el tema en curso y después sugiere el siguiente tema incompleto según el orden del temario; no genera en segundo plano toda una cola.

## Mostrar avance

- Progreso de cada tema específico, tema general y módulo/curso.
- Además de las notas de evaluaciones disponibles.
- El progreso de finalización se calcula sobre los temas específicos confirmados en el temario.

## Fórmula pendiente

- Fórmula de calificación general del módulo/curso; mostrar por separado las notas de los exámenes de temas generales hasta resolverla.

## Criterios de aceptación

- El estado visible siempre coincide con la base de datos.

## Hitos y dependencias

- **Milestone:** M4 — Evaluación y progreso.
- **Depende de:** M1 — Autenticación y onboarding.
- **Depende de:** M2 — Perfil de aprendizaje.
- **Depende de:** M3 — Pasarela de IA y bóveda de keys.
- **Depende de:** M4 — Módulos de estudio y M5 — Creación de temas.
- **Depende de:** M6 — Motor de lecciones (etapas generadas).
- **Depende de:** M7 — Evaluación y refuerzo.
- Ver decisiones abiertas en §13 M8 y §14 de `PROJECT_SPEC.md`.