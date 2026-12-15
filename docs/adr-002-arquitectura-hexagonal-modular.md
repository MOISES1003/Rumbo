# ADR 002 — Arquitectura hexagonal ligera dentro de un monolito modular

- **Fecha:** 2026-12-14
- **Estado:** aceptado

## Contexto

Rumbo creció con dos verdades en tensión: la documentación (`AGENTS.md`, `PROJECT_SPEC.md`
§4/§11) ya definía una arquitectura hexagonal ligera con `core` puro, pero el código se
había desviado — repositorios Prisma dentro de `apps/web/lib` (y accesos directos a `db`
desde páginas y rutas), prompts de IA como strings en la web, el servidor MCP hablando
directo con Prisma e identificando al usuario como "el primero de la BD", páginas cliente
con `fetch` manual repetido, paquetes declarados vacíos (`packages/ui`) y versiones reales
distintas de las fijadas en los documentos.

## Decisión

1. **Estilo arquitectónico:** monolito modular (monorepo pnpm) con arquitectura hexagonal
   (puertos y adaptadores) ligera, tal como ya fijaba `PROJECT_SPEC.md` §4:
   - `packages/core` es el dominio: servicios de aplicación (fábricas `createXService(deps)`),
     esquemas Zod, tipos `z.infer` y puertos (interfaces `XRepository`, `LLMProvider`).
     No importa Next.js, Prisma ni MCP.
   - Adaptadores de salida (driven): Prisma en `packages/db` (implementa puertos de core),
     Gemini y prompts versionados en `packages/ai/prompts/<caso>/v<N>.ts` como builders puros.
   - Adaptadores de entrada (driving): route handlers / Server Components en `apps/web` y
     tools en `apps/mcp-server`, siempre a través de los servicios de `core`.
   - Composition root por aplicación: la web cablea todo en `apps/web/lib/container.ts`;
     sesión de servidor unificada en `apps/web/lib/session.ts`.
2. **Errores esperados:** un único `Result<T, AppError>` en `packages/core/src/result.ts`
   (AGENTS.md §6). `LessonResult` conserva `generated` por la semántica de reutilización M6.
3. **Frontend por feature** (estilo de trabajo del autor, formalizado): rutas delgadas que
   componen; lógica de datos en `apps/web/features/<modulo>/{api,hooks,components}` con
   TanStack Query como única caché de estado servidor; formularios con RHF + el schema Zod
   de core (importado vía `@rumbo/core/client`, seguro para el navegador); componentes
   presentacionales por props y contenedores delgados con estado de UI local.
4. **Logs:** el contenido devuelto por la IA solo se registra como diagnóstico en desarrollo;
   en producción solo metadatos (etapa, modelo, estado, tiempos, códigos), según
   `PROJECT_SPEC.md` §7 — pendiente que ese spec ya registraba y que esta migración salda.
5. **Veracidad documental:** las versiones fijadas se corrigen a la realidad instalada
   (Prisma 5.15, Next 14, Tailwind sin config todavía). Subir Prisma a 7 / Next a mayor,
   adoptar Tailwind/shadcn de verdad e implementar `packages/ui` son planes separados.

## Consecuencias

- Cambiar Prisma o el proveedor de IA no toca `core` ni las rutas: solo adaptadores.
- Cada módulo se migra uno a la vez (regla §13 del spec general) con la receta:
  spec → schema → puerto → servicio core (+test) → adaptador → prompt si aplica →
  route handler → api cliente → hook → componentes → página que compone.
- Sin cambios de contrato HTTP ni de base de datos durante la alineación.
- Fuera de alcance: migraciones, modelo de autenticación, cifrado de keys y upgrades
  mayores de dependencias (requieren decisión propia, ver AGENTS.md §11).
