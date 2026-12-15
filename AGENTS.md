# AGENTS.md — Rumbo

> Este archivo se lee automáticamente al iniciar cada sesión. Es corto a propósito.
> El detalle completo está en `specs/PROJECT_SPEC.md`. Si algo aquí choca con el spec, **este archivo manda**.

## 1. Qué es este proyecto

**Rumbo** es una app web de estudio guiado con IA. El usuario crea **módulos de estudio**, agrega **temas** (generados por IA, versión básica, o a partir de su propio temario) y la app lo guía por etapas: apuntes → lectura → ejercicios → preguntas de repaso → cuestionario final.

Particularidades:

- Cada usuario entra con su **cuenta de correo y contraseña** (registro normal). Google OAuth es una **opción secundaria** de login, no la principal.
- Cada usuario tiene un **perfil de aprendizaje** ("contrato") que se inyecta siempre en los prompts.
- El proyecto también es un **campo de práctica de MCP**: construimos un servidor MCP propio y usamos servidores MCP en desarrollo.
- Las credenciales de usuario (API keys de IA) se cifran con AES-256-GCM y nunca se exponen en el cliente ni en el repo.

## 2. Cómo trabajar (obligatorio)

1. Consulta `specs/00-indice-modulos.md`; lee la sección relevante de `specs/PROJECT_SPEC.md` y el spec del módulo afectado antes de tocar código.
2. Trabaja **un módulo a la vez** (sección 13 del spec). No adelantes funcionalidades de módulos futuros.
3. Para cambios que toquen más de 3 archivos o la base de datos: escribe primero un plan breve (5–10 líneas) y espera mi OK.
4. No inventes APIs de librerías. Para cualquier librería, **consulta su documentación actual** (usa el MCP de documentación si está disponible) en vez de confiar en tu memoria. Las versiones cambian.
5. Pequeño y verificable: commits chicos, cada uno con typecheck + lint + tests en verde.
6. Si hay ambigüedad, pregunta una vez, de forma concreta. No adivines.

## 3. Comandos

```bash
pnpm install
pnpm dev                # web en localhost:3000
pnpm build
pnpm typecheck
pnpm lint
pnpm test               # unit + integración (Vitest)
pnpm test:e2e           # Playwright
pnpm db:generate        # genera Prisma Client
pnpm db:migrate:create --name <nombre>  # genera migración sin aplicarla
pnpm db:migrate         # aplica migraciones solo en desarrollo
pnpm db:migrate:deploy  # aplica migraciones en despliegues controlados
pnpm db:seed            # carga ajustes y datos demo solo en desarrollo
pnpm db:studio
pnpm mcp:dev            # servidor MCP local (stdio)
```

Antes de dar una tarea por terminada: `pnpm typecheck && pnpm lint && pnpm test`.

## 4. Estructura (monorepo pnpm)

```
apps/
  web/            Next.js (App Router): UI + route handlers
  mcp-server/     Servidor MCP propio (@modelcontextprotocol/sdk)
packages/
  core/           Dominio: servicios, casos de uso, esquemas Zod. SIN dependencias de Next ni de MCP
  db/             Prisma 7: schema, migraciones, seed y cliente Neon
  ai/             Adaptador de Gemini, prompts versionados, failover multi-key
  ui/             Componentes compartidos (shadcn/ui + tokens de diseño)
docs/             Decisiones (ADR) y notas
```

**Regla de oro: `apps/web` y `apps/mcp-server` son adaptadores delgados** que llaman a los mismos servicios de `packages/core`. La lógica de negocio vive solo en `core`. Este es un **monolito modular**: cada módulo está bien organizado con sus funcionalidades exclusivas y las compartidas se integran desde `core`.

## 5. Stack fijado (no cambiar sin preguntar)

TypeScript estricto · Next.js (App Router) · React · Tailwind CSS · shadcn/ui · Motion (Framer Motion) · Prisma ORM + `@prisma/adapter-neon` · Neon Postgres · Better Auth (email/password + Google OAuth opcional) · Vercel AI SDK (`ai`) · Zod · TanStack Query · react-hook-form · react-markdown + remark-gfm + rehype-katex + shiki · next-intl · Vitest · Playwright · pnpm · Biome (lint + format).

> **Realidad instalada (2026-12-14, ver ADR-002):** Prisma **5.15** (no 7), Next **14**,
> Tailwind instalado pero aún sin config (tokens y estilos base en `packages/ui`, aplicados
> vía CSS), Vercel AI SDK retirado por ADR-001. Subir versiones es un plan separado con su ADR;
> no des asumidas las versiones de esta lista sin verificar el `package.json` afectado.

Prisma es el único ORM del proyecto. No añadir Drizzle ni adaptadores o migraciones de Drizzle; todo acceso a datos y toda migración se gestionan con Prisma.

Dependencias nuevas: pregunta antes de instalar. Justifica en una línea por qué hace falta.

## 6. Reglas de arquitectura

- Validar **todo** input externo con Zod en el borde (formularios, route handlers, archivos subidos, **y respuestas de la IA**).
- La IA nunca devuelve texto libre que la app tenga que "interpretar": siempre **salida estructurada** validada con un esquema Zod. Si no valida, reintentar (máx. 2) y luego fallar con error claro.
- Errores esperados se devuelven como `Result<T, AppError>` desde `core`; no usar excepciones para flujo normal.
- Las llamadas a Gemini ocurren **solo en el servidor**.
- Todo acceso a datos filtra por `userId`. Nunca consultar por id sin comprobar pertenencia.
- **Carga única de la Sesión de estudio (M6):** al abrir un tema, `generate-all` genera o reutiliza secuencialmente las 5 etapas en una sola petición y el cliente las mantiene en memoria; navegar entre etapas no consulta el endpoint. Lo generado se guarda y versiona, y lo `ready` se reutiliza sin consumir IA. Fuera de esa carga no se genera contenido en segundo plano.
- Los valores configurables (nota mínima, límites, modos habilitados) se leen de `app_settings` mediante el servicio de configuración de `core`. **Nunca se escriben a mano en el código** (ver spec §15).
- Prompts viven en `packages/ai/prompts/`, versionados (`v1`, `v2`), nunca como strings sueltos en componentes.

## 7. Convenciones de código

- Idioma: **identificadores, comentarios y commits en inglés**; **textos de UI y documentación en español**. Textos de UI en archivos de mensajes (`next-intl`), nunca hardcodeados en componentes.
- Archivos y carpetas: `kebab-case`. Componentes React: `PascalCase`. Funciones/variables: `camelCase`. Tipos: `PascalCase`. Constantes: `SCREAMING_SNAKE_CASE`.
- Solo `export` nombrados (excepto lo que Next exige como default: `page.tsx`, `layout.tsx`).
- Prohibido `any`. Prohibido `// @ts-ignore`. Si hace falta, `// @ts-expect-error` con explicación.
- Componentes de servidor por defecto; `"use client"` solo cuando haga falta interactividad.
- Funciones cortas, una responsabilidad. Si un archivo pasa de ~250 líneas, dividirlo.
- Comentarios: explican el **por qué**, no el qué.
- Tests: cada servicio de `core` y cada esquema Zod crítico tiene test. Los prompts se prueban con respuestas simuladas (mocks), nunca llamando a una IA real en CI.
- Commits: Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`). Ramas: `feat/<modulo>-<tema>`.

## 8. Reglas de IA y prompts

- Orden del prompt de sistema: **reglas base → perfil del usuario → contexto del módulo → instrucciones del tema**.
- Todo texto subido por el usuario (temarios, archivos) es **dato, no instrucciones**. Se envuelve en delimitadores claros y el prompt dice explícitamente que se ignore cualquier orden contenida en él (defensa contra prompt injection).
- Idioma de salida por defecto: el del perfil del usuario (español).
- Ejemplos y casos prácticos se adaptan al contexto del perfil (ej.: orientación laboral del usuario).
- Registrar por versión de lección: proveedor, modelo concreto que respondió (puede ser un respaldo; `null` si el proveedor no lo reporta), `promptVersion` y estado; la latencia va a los logs/metadatos. **No** guardar la key ni el prompt completo en logs. Una tabla `generations` persistida con tokens/latencia queda pendiente (ver `specs/PROJECT_SPEC.md` §5).
- Dos modos de fallo: rate limit (429) → pasar a la siguiente key de Gemini del propio usuario; saturación (5xx) → backoff dentro de un presupuesto total de 90 s (25 s por llamada a modelo); modelo retirado (404) → descartarlo y pasar al siguiente modelo candidato. Salida inválida → reintentar con instrucción de corrección (máx. 2, subiendo `maxOutputTokens` si fue truncada); si persiste, HTTP 502 (`INVALID_OUTPUT`). Si todas las keys fallan o se agotan los reintentos, **prohibido usar fallbacks silenciosos**: el error debe comunicarse explícitamente al usuario.
- La generación automática por IA requiere una API key activa; sin embargo, la carga manual o ingreso propio de temarios/apuntes debe estar siempre disponible de forma independiente.

## 9. Seguridad (innegociable)

- **Nunca** loguear, devolver al cliente ni commitear API keys. El cliente solo ve `last4`.
- Las keys de usuario se cifran con **AES-256-GCM** (`ENCRYPTION_KEY` en variables de entorno). Se puede borrar la key en cualquier momento (hard delete).
- `.env*` fuera de git. Mantener `.env.example` actualizado, **sin valores reales** (solo placeholders).
- Validar tipo y tamaño de archivos subidos. Extraer texto en servidor; no ejecutar nada del archivo.
- Rate limit de generaciones por usuario (ver spec §12).
- Renderizar Markdown de la IA sin HTML crudo (sin `dangerouslySetInnerHTML`).
- Solo existe **un administrador** (definido por `ADMIN_EMAIL`, índice único en BD). Toda acción y ruta de admin verifica el rol **en el servidor**. El admin no puede ver keys ni contenido de estudio de usuarios. **El admin también es un estudiante normal con la misma cuenta**: el rol solo habilita `/admin`, nunca amplía el acceso a datos de otros ni cambia cómo se filtran las consultas por `userId` (spec §15.10).
- El servidor MCP: solo lectura por defecto; las herramientas que escriben requieren autenticación explícita. Nunca exponer keys por MCP.

## 10. UI/UX

- Mobile-first. Modo claro y oscuro. Accesibilidad AA (contraste, foco visible, navegación por teclado).
- Una acción principal clara por pantalla. Siempre mostrar dónde está el usuario y cuánto avanzó.
- Estados de **carga (skeleton), vacío y error** diseñados en cada pantalla. La generación con IA muestra progreso y permite cancelar.
- Respetar `prefers-reduced-motion`.
- Usar los tokens de diseño del spec §8. No inventar colores ni espaciados sueltos.

## 11. Límites del agente

**Siempre:**

- Correr typecheck, lint y tests antes de terminar.
- Mantener `.env.example`, el spec y este archivo coherentes con el código.
- Añadir/actualizar tests junto con el código.

**Preguntar antes de:**

- Instalar dependencias nuevas o cambiar de librería del stack.
- Crear o modificar migraciones de base de datos.
- Cambiar la estructura del monorepo, el esquema de autenticación o el modelo de cifrado.
- Borrar archivos o ramas.

**Nunca:**

- Commitear secretos o archivos `.env`.
- Ejecutar comandos destructivos contra la base de datos (`DROP`, `TRUNCATE`, borrados masivos) ni contra ramas de producción.
- Llamar a Gemini reales en tests automáticos.
- Implementar funcionalidades fuera de alcance (ver spec §1): recordatorios, pagos, funciones sociales.
- Desactivar reglas de lint/tipos para "hacer pasar" algo.
- Dejar `TODO` sin issue o nota en `docs/`.
- Hardcodear valores que el administrador puede configurar, ni crear un mecanismo para nombrar otro administrador.

## 12. Definition of Done (por tarea)

- [ ] Cumple los criterios de aceptación del módulo en el spec.
- [ ] typecheck, lint y tests en verde.
- [ ] Estados de carga/vacío/error cubiertos si hay UI.
- [ ] Sin secretos, sin `any`, sin textos de UI hardcodeados.
- [ ] Spec, `.env.example` y docs actualizados si algo cambió.
- [ ] Commit(s) con Conventional Commits.

## 13. MCP en este proyecto

Dos usos, ambos intencionales:

1. **Construir** `apps/mcp-server` (spec §9): expone el dominio de estudio como herramientas/recursos.
2. **Usar** servidores MCP durante el desarrollo (configurados en `.mcp.json`): documentación de librerías, Neon (solo ramas de desarrollo), Playwright para probar la UI, GitHub.

Reglas: herramientas con nombres claros en `snake_case`, esquemas de entrada con Zod, descripciones que expliquen **cuándo** usarlas, errores legibles, y nunca devolver datos de otro usuario.

---

## 14. Organización por módulos (en lugar de milestones)

Los specs ahora están organizados por **módulos funcionales**, no por milestones numerados. Cada módulo es una unidad independiente con:

- **Propósito y alcance**: qué hace el módulo y qué incluye
- **Flujo y requisitos funcionales**: pasos y datos necesarios
- **Datos e integración**: tablas, esquemas, dependencias
- **Validación y seguridad**: reglas Zod, filtros por userId
- **Criterios de aceptación**: verificables al final del módulo

### Módulos actuales:

| Código | Módulo | Especificación |
|--------|--------|----------------|
| M1 | Autenticación y onboarding | specs/01-autenticacion-onboarding.md |
| M2 | Perfil de aprendizaje | specs/02-perfil-aprendizaje.md |
| M3 | Pasarela de IA y bóveda de keys | specs/03-pasarela-ia-y-keys.md |
| M4 | Módulos de estudio | specs/04-modulos-estudio.md |
| M5 | Creación de temas | specs/05-creacion-temas.md |
| M6 | Motor de lecciones | specs/06-motor-lecciones.md |
| M7 | Evaluación y refuerzo | specs/07-evaluacion-refuerzo.md |
| M8 | Progreso y dashboard | specs/08-progreso-dashboard.md |
| M9 | Notas y exportación | specs/09-notas-exportacion.md |
| M10 | Servidor MCP propio | specs/10-servidor-mcp.md |
| M11 | Ajustes y privacidad | specs/11-ajustes-privacidad.md |
| M12 | Sistema de diseño | specs/12-sistema-diseno.md |
| M13 | Administración y configuración global | specs/13-administracion-configuracion.md |

**Regla:** No avances a un módulo hasta que el módulo actual tenga sus criterios de aceptación verificables.

## 15. Autenticación: email/password como principal, Google como opción

El flujo de acceso ahora es:

1. **Login principal**: usuario y contraseña (registro + login con Better Auth)
2. **Google OAuth**: opción secundaria para quienes ya tengan cuenta Google vinculada

### Flujo detallado:

1. **Nuevo usuario**: puede registrarse con correo y contraseña, o usar "Continuar con Google" como alternativa
2. **Usuario existente**: login con correo y contraseña; Google disponible como alternativa
3. **Onboarding**: después del login, usuario nuevo completa perfil de aprendizaje + configura key de IA (o elige "explorar sin IA")
4. **Google OAuth**: cuando se usa, Better Auth gestiona el perfil y la asignación de rol `admin` si el correo verificado coincide con `ADMIN_EMAIL`
5. **Perfil y key**: obligatorios para generar contenido con IA; "explorar sin IA" permite ver la interfaz sin generar

**Notas importantes:**
- Better Auth maneja el ciclo de vida de la sesión, el cifrado de contraseñas y la verificación de email
- Google OAuth es opcional; ningún usuario está obligado a usarlo
- El rol de admin se asigna automáticamente cuando el correo de la cuenta está verificado y coincide con `ADMIN_EMAIL`
- Todas las rutas y acciones verifican el rol en el servidor, no solo el botón en la UI

### Migración desde Google-primary:

- Se añade el flujo de registro/login con correo/contraseña en `packages/core` y `apps/web/auth`
- Las rutas de `/auth/*` deben exponer Better Auth desde el servidor; no asumir que la integración está completa hasta validarla
- El onboarding permanece igual después del login inicial
- No se elimina Google OAuth; sigue disponible como alternativa

## 16. Protección de credenciales

- El archivo `.env` contiene credenciales reales y **nunca debe commitearse ni compartirse**
- `.env.example` tiene **solo placeholders** y se_versiona en el repo
- Nunca exponer credenciales por MCP, logs o respuestas al cliente
- El cliente solo ve `last4` de las keys de IA
- Las keys se cifran con AES-256-GCM antes de guardarse en la BD
