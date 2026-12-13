# M1 — Autenticación y onboarding

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación funcional en módulo M1.

## Propósito y alcance

Permitir el acceso mediante email y contraseña (principal) y Google OAuth (secundario). Guiar a cada usuario nuevo hasta un perfil de aprendizaje y una key de IA válida. El usuario también puede elegir "explorar sin IA"; esa opción permite ver la interfaz, no generar contenido.

Incluye OAuth de Google, sesión, flujo inicial de 3 pasos (login → perfil → key), cierre de sesión, eliminación de cuenta y datos, además del control de cuentas suspendidas. Incluye contraseñas propias para el login principal.

## Flujo y requisitos funcionales

1. El usuario inicia sesión con email y contraseña (login principal).
2. Un usuario nuevo completa el perfil y configura una key válida, o selecciona "explorar sin IA".
3. El onboarding no se considera completo hasta satisfacer una de esas alternativas.
4. Al completar, llega al dashboard; un usuario existente entra directamente.
5. El usuario puede cerrar sesión y solicitar eliminación de su cuenta y datos.

La cuenta se crea con rol `user`, salvo que el correo verificado coincida con `ADMIN_EMAIL`; la asignación del rol se rige por M13 y §15 del spec general.

## Datos e integración

- `users`: identidad gestionada por Better Auth, rol y estado de cuenta.
- La relación de sesión/autenticación debe asociarse a la cuenta propia; el detalle del esquema de Better Auth queda sujeto a la implementación.
- Prisma ORM 7 define el esquema persistente y sus migraciones; Better Auth usa su adapter Prisma y Neon su driver adapter oficial.
- El seed inicial instala los valores de `app_settings` y un usuario/perfil demo sin keys, tokens ni credenciales. Solo puede ejecutarse en desarrollo.
- El onboarding coordina M2 (perfil) y M3 (key), sin duplicar la lógica de esos módulos.

## Seguridad y validación

- Login principal: email y contraseña (Better Auth gestionado en servidor).
- Google OAuth: opción secundaria; verificar en servidor la identidad y el estado de la cuenta.
- Una cuenta suspendida no puede iniciar sesión ni generar contenido.
- El borrado debe limitarse a los datos del usuario que lo solicita y respetar las reglas de privacidad y cascada del spec general.
- Proteger rutas y acciones en servidor; no tratar la navegación de cliente como autorización.

## Criterios de aceptación

- Usuario nuevo: completa onboarding con perfil y key guardados, o explora sin IA según la opción seleccionada.
- Usuario existente: inicia sesión y accede directamente a la aplicación.
- No se permite continuar al dashboard como usuario listo para IA sin perfil y key válidos.
- Cierre de sesión y eliminación de cuenta/datos están disponibles para la propia cuenta.

## Hitos y dependencias

- **Milestone:** M1 — Acceso y perfil.
- **Depende de:** M0 — Fundaciones; integra M2 y M3.
- Ver decisiones abiertas de autenticación en §14 de `PROJECT_SPEC.md`; confirmar la documentación y el estado vigente de Better Auth al implementar.