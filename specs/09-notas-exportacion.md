# M9 — Notas y exportación

**Estado:** funcionalidad posterior; se mantiene fuera de los milestones iniciales.

## Propósito y alcance

Permitir exportar los apuntes de un tema a Markdown o PDF y guardar notas personales sobre cada lección.

## Requisitos funcionales

- Exportar apuntes de un tema a Markdown y PDF.
- Crear y consultar notas personales vinculadas a la lección del usuario.
- Mantener el contenido dentro de la cuenta propietaria; una exportación solo incluye contenido autorizado de esa cuenta.

## Datos y decisiones pendientes

El spec general no define modelo de datos para notas personales, formato exacto del PDF, alcance de exportación (una etapa o tema completo), ni política de almacenamiento/borrado. Definirlos antes de implementar, siguiendo el modelo de usuario y privacidad de §7.

## Seguridad y presentación

- No incluir contenido de otra cuenta en exportaciones.
- Renderizar Markdown generado por IA sin HTML crudo.
- Proveer estados de error y confirmación; no devolver una descarga parcial como exportación exitosa.

## Criterios de aceptación

- Usuario puede obtener exportación Markdown y PDF de los apuntes autorizados.
- Notas personales quedan asociadas únicamente a la lección propia y pueden recuperarse en la experiencia de estudio.
- El alcance de exportación y borrado queda documentado antes de aceptar el milestone.

## Hitos y dependencias

- **Milestone:** extras de M7 del roadmap general.
- **Depende de:** M6 para contenido de lección y M11 para las reglas de privacidad/exportación de datos.
- No adelantar al MVP ni asumir que exportar datos de cuenta es lo mismo que exportar apuntes.
