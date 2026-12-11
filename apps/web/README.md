# Aplicación web de Rumbo

## Desarrollo local

Desde la raíz del repositorio:

1. Copia `.env.example` a `apps/web/.env.local`.
2. Configura `DATABASE_URL` con la URL agrupada de Neon para la aplicación y `DATABASE_URL_UNPOOLED` con la URL directa para Prisma CLI. Completa también `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAIL` y `ENCRYPTION_KEY`.
3. En Google Cloud, registra `http://localhost:3000/api/auth/callback/google` como URI de redirección autorizada.
4. Genera el cliente con `pnpm db:generate`.
5. Crea y revisa la migración con `pnpm db:migrate:create --name init`.
6. Aplica migraciones solo a una rama/base de desarrollo con `pnpm db:migrate`; si Prisma solicita reiniciar la base, detente y revisa el estado antes de continuar.
7. Ejecuta `pnpm db:seed` solo en desarrollo para cargar ajustes iniciales y el usuario/perfil demo. El seed no crea keys ni credenciales.
8. Inicia la app con `pnpm dev`.

`pnpm db:migrate:deploy` está reservado para despliegues controlados. No uses `migrate reset` con datos que deban conservarse. La configuración de Prisma busca variables en `apps/web/.env.local` y en los `.env.local`/`.env` de la raíz.

Para obtener `ENCRYPTION_KEY`, genera 32 bytes aleatorios y codifícalos en Base64:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

No compartas ni subas archivos `.env*` con valores reales.
