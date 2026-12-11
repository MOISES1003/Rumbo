# M11 — Ajustes y privacidad

**Estado:** capacidades iniciales en milestone M1; políticas transversales en §7 de `PROJECT_SPEC.md`.

## Propósito y alcance

Dar al usuario controles posteriores al onboarding para gestionar su perfil, keys, idioma, apariencia, privacidad, exportación de datos y eliminación de cuenta.

## Requisitos funcionales

- Editar el perfil de aprendizaje (M2).
- Gestionar keys de IA (M3), mostrando proveedor y últimos cuatro caracteres.
- Cambiar idioma y tema claro/oscuro.
- Exportar los datos propios y eliminar la cuenta.
- Mostrar aviso: algunos proveedores gratuitos pueden usar contenido enviado para mejorar sus productos; no ingresar datos personales sensibles.

Los ajustes delegan la lógica de perfil y credenciales a M2/M3; no duplican sus servicios ni exponen secretos.

## Privacidad y seguridad

- Las consultas de datos se limitan por `userId`.
- Exportación solo incluye información propia; el esquema/paquete exacto de exportación debe concordar con la política de privacidad.
- La eliminación se inicia desde la cuenta propia y elimina sus datos según las cascadas definidas.
- No mostrar credenciales completas ni incluirlas en exportación/logs.
- Respetar accesibilidad AA, modos claro/oscuro y preferencias persistidas.

## Criterios de aceptación

- El usuario puede actualizar perfil, keys, idioma y apariencia desde ajustes.
- El usuario puede solicitar exportación y eliminación de sus propios datos.
- La key nunca vuelve al cliente después de guardada.
- El aviso de privacidad de proveedores se muestra en el contexto pertinente.

## Hitos y dependencias

- **Milestone:** capacidades base en M1; completar según M6 y M7.
- **Depende de:** M1 para identidad; integra M2 y M3.
- Diferenciar exportación de datos de cuenta (este módulo) y exportación de apuntes (M9).
