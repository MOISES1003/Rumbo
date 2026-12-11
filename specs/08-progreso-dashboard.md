# M8 — Progreso y dashboard

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación en milestone M4.

## Propósito y alcance

Dar al usuario una vista fiable de sus módulos, avance, siguiente acción y temas previos. El estado visible debe reflejar la base de datos.

## Requisitos funcionales

- Home/dashboard con tarjetas de módulos y acción “Continuar donde me quedé”.
- Mostrar barra de progreso por módulo y tema.
- Mapa tipo ruta con estados `locked`, `available`, `in_progress` y `completed`.
- Mostrar historial de temas pasados y resumen de avance.
- El progreso agregado del módulo se calcula desde los temas asociados.
- Mostrar avance de temas específicos, temas generales y módulo/curso, junto con las notas de evaluaciones disponibles.
- Calcular progreso de finalización como temas específicos completados sobre el total de temas específicos confirmados en el temario del módulo.
- "Continuar" reanuda primero el tema en curso; después recomienda el siguiente tema incompleto según el orden del temario. No generar contenido en segundo plano para toda una cola.
- Mostrar por separado las notas de exámenes de temas generales. No mostrar un examen final de curso en el alcance actual; el sistema podrá incorporar ese tipo de evaluación en una fase futura.
- La fórmula de una calificación global de curso queda **pendiente de definición**; no mostrar un agregado que parezca definitivo hasta acordar la fórmula.

## Datos e integración

- Estados de temas según §5 de `PROJECT_SPEC.md`; no crear estados incompatibles en la interfaz.
- El servidor calcula o recupera el estado persistido; el cliente no es fuente de verdad.
- Integrar resultados de M7 para desbloqueo y M4/M5 para la jerarquía.
- Las ramas de temas generales son independientes. El estado `locked` solo se usa si hay una dependencia explícita; no bloquear un tema general porque otro está incompleto.
- Consultas siempre limitadas al usuario autenticado.

## UI/UX

- Una acción principal clara, ubicación y progreso visibles.
- Estados de carga, vacío y error diseñados.
- Diseño mobile-first, navegación accesible y tokens definidos en M12/§8.

## Criterios de aceptación

- La acción “Continuar” dirige al punto de estudio que corresponda al estado persistido.
- Dashboard, barras y mapa coinciden con la base de datos después de cambios e intentos.
- El progreso por módulo coincide con la proporción de temas específicos completados frente a los confirmados.
- Se muestran notas de exámenes por tema general y se mantienen diferenciadas del porcentaje de progreso.
- Los subtemas bloqueados, disponibles, en curso y completados se distinguen accesiblemente.
- No se exponen datos ni métricas privadas de otras cuentas.

## Hitos y dependencias

- **Milestone:** M4 — Evaluación y progreso.
- **Depende de:** M4/M5 para estructura, M6 para lecciones, M7 para aprobación y desbloqueo.
- No se implementa examen final del módulo en el alcance actual; queda como extensión futura. La fórmula de calificación general también queda pendiente y no se debe inferir de las notas parciales.
