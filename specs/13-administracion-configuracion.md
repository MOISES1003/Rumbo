# M13 — Administración y configuración global

**Estado:** base de rol y configuración en milestone M1; panel completo en M6.

## Principio y rol

Existe un administrador único, que también usa la aplicación como estudiante con su misma cuenta. El rol solo habilita `/admin`; no amplía acceso a datos ajenos ni cambia el filtro por `userId`.

- `ADMIN_EMAIL` se define en entorno, nunca en código/repositorio.
- Asignar `admin` solo si el correo de Google está verificado y coincide.
- Garantizar un solo admin con índice único parcial en base de datos.
- No hay interfaz ni endpoint para conceder el rol; toda autorización se verifica en servidor.

## Configuración global

Valores en `app_settings`, validados con Zod y rangos definidos. Defaults en código permiten funcionar con tabla vacía. La lectura pasa siempre por un servicio único de `packages/core` con caché corta; cada modificación registra auditoría.

Configuraciones y valores iniciales/rangos de §15.3:

- Nota mínima: 70 % (50–100).
- Preguntas por examen: mínimo/default/máximo 8/10/12 (rango configurable 5–20).
- Regeneraciones por etapa: 3 (0–10).
- Generaciones por usuario/hora: 30 (5–200).
- Módulos activos: 20 (1–100); keys: 3 (1–5).
- Archivo de temario: 5 MB (1–10); subtemas mínimo/máximo 3/12 (1–30).
- Modos de tema y proveedores habilitados: al menos uno.
- Modo mantenimiento: apagado; aviso global opcional hasta 280 caracteres.
- Aplicar límites al administrador: activado por defecto (§15.10).

Los límites duros, como timeout de IA, permanecen en código. Un cuestionario guarda su `pass_score` al crearse; los cambios no son retroactivos.

La cantidad de ejercicios de práctica (opciones iniciales 5/10/20) es una preferencia individual que cada usuario elige en su perfil. No se administra desde `/admin` ni se almacena como ajuste global. La cantidad de preguntas de examen y la nota mínima sí siguen siendo configuración global del administrador.

## Panel y privacidad

`/admin` incluye configuración/restauración de defaults, listado limitado de cuentas, suspensión/reactivación, métricas agregadas, auditoría y estado/aviso del sistema.

El administrador no puede ver keys, contenido de estudio ni perfiles de otros; tampoco suplantar usuarios, cambiar de admin desde interfaz, borrar directamente sus cuentas ni suspenderse a sí mismo. Admin usa su propia cuenta, onboarding, key, módulos y progreso como cualquier estudiante.

MCP no expone herramientas administrativas. Rutas/acciones admin responden 403 a no-admin; un usuario suspendido no inicia sesión ni genera contenido, pero conserva datos.

## Datos y criterios de aceptación

- `users.role` (`user`/`admin`) y `users.status` (`active`/`suspended`).
- `app_settings`: clave única, valor JSONB, `updated_by`, fecha.
- `admin_audit_log`: admin, acción, objetivo, valores anterior/nuevo y fecha.
- `ADMIN_EMAIL` solo accede a `/admin`; cualquier otra cuenta recibe 403.
- La base de datos impide dos admins; configuración fuera de rango se rechaza.
- Cambio de nota mínima afecta solo cuestionarios nuevos y queda auditado.
- Usuario suspendido no puede generar; admin no puede acceder a datos de estudio ajenos ni suspenderse a sí mismo.
- Tests verifican 403 para cada acción administrativa ante usuario normal.

## Hitos y dependencias

- **M1:** rol único y `app_settings` con defaults, incluyendo nota mínima.
- **M6:** panel administrativo completo, métricas, auditoría y hardening.
- **Depende de:** M0, M1 para autenticación, M7 para aplicación de límites y M8 para métricas agregadas.
- La protección 2FA de Google se recomienda y documenta; no se especifica una implementación de autenticación adicional.
