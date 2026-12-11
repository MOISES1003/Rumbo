# M4 — Módulos de estudio

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación en milestone M2.

## Propósito y alcance

Organizar el aprendizaje de cada usuario en módulos/cursos con objetivo propio, temas asociados y progreso agregado. La jerarquía pedagógica es **módulo/curso → tema general → tema específico (unidad de estudio)**. Ejemplo: Software → Arquitectura → Clean Architecture. Cada módulo admite temas creados con cualquiera de los tres modos de M5.

## Requisitos funcionales

- CRUD de módulos: título, descripción, objetivo, ícono y color.
- Mostrar tarjetas de módulos en el dashboard, con progreso agregado.
- Permitir archivar y reordenar módulos.
- Máximo por defecto: 20 módulos activos por usuario; el valor se lee de configuración global y no se fija en los componentes.
- El progreso agregado se calcula a partir de los temas del módulo.
- Los temas generales son ramas independientes: iniciar o completar uno no bloquea el inicio de otro.
- El usuario puede iniciar explícitamente un tema específico adelantado, aunque existan temas anteriores incompletos.
- La eliminación de un módulo elimina sus datos dependientes conforme a las reglas de cascada del spec general.

## Datos y autorización

- Persistencia en `study_modules`: `user_id`, título, descripción, objetivo, color, ícono, `archived_at` y posición.
- Cada operación de lectura o escritura verifica propiedad y filtra por `userId`.
- M5 administra temas; M8 presenta el progreso derivado. No duplicar su lógica aquí.

## Criterios de aceptación

- El propietario puede crear, editar, archivar y eliminar un módulo.
- Se respeta el máximo de módulos activos configurado.
- El progreso del módulo coincide con el estado de sus temas.
- Un tema general puede estudiarse independientemente de las demás ramas del curso; iniciar un tema adelantado conserva el orden recomendado del temario sin convertirlo en un bloqueo.
- Un usuario no puede leer ni modificar el módulo de otra cuenta.

## Hitos y dependencias

- **Milestone:** M2 — Módulos y creación de temas.
- **Depende de:** M0/M1 para usuario autenticado y M13 para límites configurables.
- **Integración:** M5 crea temas dentro del módulo; M8 presenta tarjetas y progreso.
