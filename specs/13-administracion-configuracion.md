# M13 — Administración y configuración global

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación funcional en módulo M13.

## Propósito y alcance

Panel `/admin`, un solo administrador (definido por `ADMIN_EMAIL`). Configuración con valores por defecto y registro de auditoría. El admin también es estudiante con su misma cuenta.

## 13.1 Principio

Existe **un solo administrador** en todo el sistema. Es quien define las reglas globales de la plataforma (por ejemplo, la nota mínima para aprobar). Los usuarios normales no pueden cambiar estos valores. **La persona administradora también usa la plataforma como estudiante con su misma cuenta** (ver §13.10).

## 13.2 Cómo se define al administrador

- El correo del administrador se declara en la variable de entorno `ADMIN_EMAIL` (nunca en el código ni en el repo).
- Cuando alguien inicia sesión con Google y su correo **verificado** coincide con `ADMIN_EMAIL`, se le asigna `users.role = 'admin'`. Todos los demás tienen `role = 'user'`.
- **Solo puede haber uno:** se garantiza con un índice único parcial en la base de datos (un único registro con `role = 'admin'`).
- No existe pantalla ni endpoint para "hacer admin" a otra persona. Cambiar de administrador implica cambiar `ADMIN_EMAIL` y desplegar de nuevo.
- Toda comprobación de rol se hace **en el servidor**, en cada acción y cada ruta de `/admin`. Ocultar un botón en la interfaz no cuenta como protección.

## 13.3 Configuraciones que controla el administrador

| Configuración | Valor por defecto | Rango permitido |
|---------------|-------------------|-----------------|
| Nota mínima para aprobar (%) | 70 | 50 – 100 |
| Preguntas por examen (mín. / por defecto / máx.) | 8 / 10 / 12 | 5 – 20 |
| Regeneraciones por etapa | 3 | 0 – 10 |
| Generaciones por usuario por hora | 30 | 5 – 200 |
| Módulos activos por usuario | 20 | 1 – 100 |
| Keys de Gemini por usuario | 3 | 1 – 5 |
| Tamaño máximo de archivo de temario (MB) | 5 | 1 – 10 |
| Subtemas por tema generado (mín. / máx.) | 3 / 12 | 1 – 30 |
| Modos de creación de tema habilitados (A, B, C) | todos | al menos uno |
| Modelo de Gemini por defecto y respaldos | `gemini-3.8-flash`, sin respaldos | modelos `available` del catálogo |
| Modo mantenimiento (bloquea nuevas generaciones y muestra aviso) | apagado | sí / no |
| Aviso global en la app (texto corto opcional) | vacío | máx. 280 caracteres |

Los valores de la tabla son los de arranque; el administrador puede modificarlos desde `/admin/settings`. La cantidad de ejercicios de práctica (5/10/20 inicialmente) es una preferencia personal del usuario y no aparece en esta tabla.

Las configuraciones se leen a través de un servicio único en `packages/core` (con caché corta). **Prohibido escribir estos valores a mano en el código** (ver `AGENTS.md`).

## 13.4 Lo que el administrador NO puede hacer (privacidad)

- Ver, copiar o recuperar las **API keys** de los usuarios, ni siquiera enmascaradas más allá de los últimos 4 caracteres que ve el propio usuario.
- Leer el **contenido de estudio** de los usuarios (apuntes, respuestas, perfil). Solo ve datos agregados y de cuenta.
- Suplantar a un usuario ("entrar como").
- Cambiar de administrador desde la interfaz.
- Borrar datos de un usuario directamente (la eliminación de cuenta la inicia el propio usuario desde sus ajustes).

## 13.5 Criterios de aceptación

- Con `ADMIN_EMAIL` configurado, ese correo accede a `/admin` y cualquier otro recibe `403`.
- Es imposible tener dos administradores (probado a nivel de base de datos).
- El administrador cambia la nota mínima de 70 a 80: un cuestionario nuevo exige 80; uno ya creado conserva su 70.
- Un valor fuera de rango (por ejemplo, 30 %) se rechaza.
- Cada cambio de configuración aparece en el registro de auditoría.
- Un usuario suspendido no puede generar contenido.

## 13.6 El administrador también es estudiante

- La cuenta de administrador **no es un tipo de cuenta aparte**: es una cuenta normal con un permiso adicional. Entra con Google como cualquier persona, pasa por el mismo onboarding (perfil de aprendizaje + su propia API key) y tiene sus propios módulos, temas, progreso e historial.
- **Navegación:** al iniciar sesión, el administrador llega al dashboard de estudio como cualquier usuario. En la barra de navegación aparece un enlace extra, **"Administración"**, visible solo para él, que lleva a `/admin`. Puede alternar entre "Estudiar" y "Administrar" sin cerrar sesión.
- **Separación de datos:** el rol de administrador solo habilita las rutas y acciones de `/admin`. **No amplía el acceso a datos de otras personas.** Sus datos de estudio se consultan igual que los de cualquiera (siempre filtrados por `user_id`).
- **Mismas reglas que un usuario:** por defecto, el administrador está sujeto a los mismos límites y a la misma nota mínima que el resto. Así vive la app como la vive un usuario real. Existe una configuración opcional, "aplicar límites al administrador" (activada por defecto), por si necesitas desactivarla temporalmente para pruebas.
- **Protecciones:** el administrador no puede suspenderse a sí mismo ni quitarse el rol desde la interfaz.
- **Eliminar cuenta:** borra sus datos de estudio igual que para cualquier usuario. Mientras `ADMIN_EMAIL` no cambie, el rol se vuelve a asignar al volver a iniciar sesión.
- **Probar como otro usuario:** como el administrador no puede ver la app con los ojos de otra persona ni "entrar como nadie", para probar la experiencia de un usuario normal se usa una **segunda cuenta de Google de prueba**.

Criterios de aceptación adicionales:

- El administrador completa el onboarding, crea un módulo y estudia una lección con su propia key, igual que un usuario normal.
- El enlace "Administración" solo aparece para el administrador.
- Desde su cuenta, el administrador no puede ver módulos, perfiles ni lecciones de otros usuarios.
- El administrador no puede suspenderse a sí mismo.

## 13.7 Modelo de datos adicional

- `users.role` (`user` | `admin`) y `users.status` (`active` | `suspended`).
- `app_settings`: `key` (único), `value` (jsonb), `updated_by`, `updated_at`.
- `admin_audit_log`: `admin_id`, `action`, `target`, `old_value`, `new_value`, `created_at`.
- `ai_models`: catálogo de modelos de Gemini (`provider` fijo `"google"`, `modelId`, `displayName`, `status`, `source`, `supportsStructured`, `lastSeenAt`, `verifiedAt`, `deprecatedAt`, `lastErrorCode`, `metadata`; único por `provider + modelId`).

## 13.8 Seguridad específica

- Cuenta de administrador protegida con verificación en dos pasos de Google (recomendado y documentado en el README).
- Las rutas `/admin/*` y sus acciones devuelven `403` a cualquiera que no sea admin; sin mensajes que revelen que la ruta existe.
- Un usuario suspendido no puede iniciar sesión ni generar contenido, pero conserva sus datos.
- **El servidor MCP (v1) no expone ninguna herramienta de administración.** Si en el futuro se agregan, requerirán autenticación propia y quedarán fuera del acceso por defecto.
- Tests obligatorios: un usuario normal intenta cada acción de admin y debe recibir `403`.

## 13.9 Criterios de aceptación adicionales

- El administrador completa el onboarding, crea un módulo y estudia una lección con su propia key, igual que un usuario normal.
- El enlace "Administración" solo aparece para el administrador.
- Desde su cuenta, el administrador no puede ver módulos, perfiles ni lecciones de otros usuarios.
- El administrador no puede suspenderse a sí mismo.

## 13.10 Catálogo de modelos de Gemini

El panel `/admin/settings` incluye la sección **"Modelos de Gemini"**. El administrador:

- Pulsa **"Actualizar modelos"** para consultar `GET /v1beta/models` con **su propia key** de Gemini (la primera activa). El resultado hace upsert en `ai_models` como `source = "admin_key"` y marca como `deprecated` los modelos que ya no aparecen, solo si la consulta fue exitosa.
- La sincronización también se ejecuta automáticamente al entrar al panel si la última sync tiene más de 24 h y el admin tiene una key activa.
- Elige el **modelo por defecto** y hasta **2 respaldos** (selects simples). Solo se pueden guardar modelos `available`; no se permiten duplicados.
- Las preferencias se guardan en `app_settings` (`ai_model_preferences`) y cada cambio queda en `admin_audit_log` (`UPDATE_AI_MODEL_PREFERENCES`). La sync se audita como `SYNC_AI_MODELS`.
- Sin key propia, el catálogo se completa con una **lista base en código** (`gemini-3.8-flash`, badge "sin verificar") y con los modelos que devuelven las keys de los usuarios al validarse (`source = "user_key"`). El admin puede elegir modelos sin tener key.
- Si una generación devuelve 404 para un modelo, se marca `unreachable` con `lastErrorCode = "MODEL_NOT_FOUND"` para que el admin lo revise. Un fallo puntual no marca el modelo como deprecado global.

Criterios de aceptación:

- El admin sincroniza y ve el catálogo real; los modelos retirados aparecen como `deprecated`.
- No puede guardar un modelo que no esté `available` ni repetir modelos.
- La generación usa el modelo por defecto configurado y cae a los respaldos en orden.
- Un 404 en runtime queda registrado y visible en el panel.
- Ninguna key se expone en la UI, respuestas o logs.

## 13.11 Dependencias

- **Depende de:** M1 — Autenticación y onboarding.
- **Depende de:** M2 — Perfil de aprendizaje.
- **Depende de:** M3 — Pasarela de IA y bóveda de keys.
- **Depende de:** M4 — Módulos de estudio y M5 — Creación de temas.
- **Depende de:** M6 — Motor de lecciones.
- **Depende de:** M7 — Evaluación y refuerzo.
- **Depende de:** M8 — Progreso y dashboard.
- **Depende de:** M10 — Servidor MCP propio (opcional).
- **Depende de:** M11 — Ajustes y privacidad.
- **Es el módulo final** del roadmap numérico, pero lógicamente último al implementar todas las funcionalidades previas.
- Ver decisiones abiertas en §13 M13 y §14 de `PROJECT_SPEC.md`.