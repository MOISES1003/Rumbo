# Rumbo — Referencia de API (API Reference)

Este documento centraliza la documentación de todos los endpoints de la API web (`apps/web/app/api/`) de **Rumbo**, incluyendo las rutas, descripciones y los nombres de las funciones exportadas en cada manejador (route handler).

## Reglas Generales de la API

- **Autenticación:** Todos los endpoints (excepto Better Auth) requieren una sesión activa validada mediante Better Auth en las cabeceras (`cookies`).
- **Control de Acceso:** Las consultas filtran automáticamente por el `userId` de la sesión activa. Ningún usuario puede acceder a recursos de otro.
- **Formato de Respuestas:**
  - Éxito: Objeto JSON con el recurso o resultado (`200 OK`, `201 Created`).
  - Error: Objeto JSON con `{ error: "CODIGO_ERROR" }` o mensajes descriptivos de validación Zod (`400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `500 Internal Server Error`).

---

## Índice de Endpoints

1. [Autenticación (`/api/auth/*`)](#1-autenticación-apiauth)
2. [Perfil de Aprendizaje (`/api/profile`)](#2-perfil-de-aprendizaje-apiprofile)
3. [Credenciales de IA / Bóveda (`/api/credentials/*`)](#3-credenciales-de-ia--bóveda-apicredentials)
4. [Módulos de Estudio (`/api/study-modules/*`)](#4-módulos-de-estudio-apistudy-modules)
5. [Borradores de Temas (`/api/topic-drafts/*`)](#5-borradores-de-temas-apitopic-drafts)
6. [Motor de Lecciones (`/api/topics/...`)](#6-motor-de-lecciones-apitopicstopicidlessonsstage)
7. [Evaluaciones y Cuestionarios (`/api/evaluations/*`)](#7-evaluaciones-y-cuestionarios-apievaluations)
8. [Onboarding / Exploración (`/api/onboarding/*`)](#8-onboarding--exploración-apionboardingexplore)
9. [Cuenta y Privacidad (`/api/account/*`)](#9-cuenta-y-privacidad-apiaccount)

---

## 1. Autenticación (`/api/auth/*`)

Gestionado por **Better Auth**. Maneja registro con correo y contraseña, inicio de sesión, recuperación de cuenta y Google OAuth opcional.

- **Ruta:** `/api/auth/[...all]`
- **Archivo:** `apps/web/app/api/auth/[...all]/route.ts`
- **Funciones exportadas:** Manejado internamente por Better Auth (catch-all route handler).

---

## 2. Perfil de Aprendizaje (`/api/profile`)

Permite consultar y actualizar el contrato o perfil de aprendizaje del estudiante (objetivos, nivel, contexto laboral, idioma, estilo).

- **Archivo:** `apps/web/app/api/profile/route.ts`

### `GET /api/profile`
- **Función:** `export async function GET(request: Request)`
- **Descripción:** Obtiene el perfil de aprendizaje del usuario autenticado.
- **Respuesta (200 OK):** Objeto con los datos del perfil.
- **Errores:** `401 UNAUTHENTICATED`, `404 NOT_FOUND`.

### `PUT /api/profile`
- **Función:** `export async function PUT(request: Request)`
- **Descripción:** Crea o actualiza (upsert) el perfil de aprendizaje del usuario.
- **Body (JSON):** Objeto validado con `learnerProfileSchema`.
- **Respuesta (200 OK):** Perfil actualizado.
- **Errores:** `401 UNAUTHENTICATED`, `400 BAD_REQUEST`.

---

## 3. Credenciales de IA / Bóveda (`/api/credentials/*`)

Permite a los usuarios gestionar sus propias API keys de Gemini cifradas con AES-256-GCM. La validación de la key consulta `GET /v1beta/models` y alimenta el catálogo `ai_models`; nunca se guarda la key ni el `userId` del descubrimiento.

### `GET /api/credentials` & `POST /api/credentials`
- **Archivo:** `apps/web/app/api/credentials/route.ts`
- **Funciones:**
  - `export async function GET(request: Request)`: Lista las credenciales configuradas (`last4`, provider).
  - `export async function POST(request: Request)`: Agrega y cifra una nueva API key de Gemini (`provider` siempre `"google"`).

### `DELETE /api/credentials/[id]`
- **Archivo:** `apps/web/app/api/credentials/[id]/route.ts`
- **Función:** `export async function DELETE(request: Request, context: { params: { id: string } })`
- **Descripción:** Elimina (hard delete) una credencial de IA específica por su ID.

---

## 4. Módulos de Estudio (`/api/study-modules/*`)

Gestiona los contenedores principales de estudio del usuario.

### `GET /api/study-modules` & `POST /api/study-modules`
- **Archivo:** `apps/web/app/api/study-modules/route.ts`
- **Funciones:**
  - `export async function GET(request: Request)`: Lista los módulos (acepta query param `includeArchived=true`).
  - `export async function POST(request: Request)`: Crea un nuevo módulo de estudio.

### `PUT /api/study-modules/[id]`, `PATCH /api/study-modules/[id]` & `DELETE /api/study-modules/[id]`
- **Archivo:** `apps/web/app/api/study-modules/[id]/route.ts`
- **Funciones:**
  - `export async function PUT(request: Request, context: { params: { id: string } })`: Actualiza módulo.
  - `export async function PATCH(request: Request, context: { params: { id: string } })`: Actualización parcial.
  - `export async function DELETE(request: Request, context: { params: { id: string } })`: Elimina/archiva el módulo.

### `PUT /api/study-modules/reorder`
- **Archivo:** `apps/web/app/api/study-modules/reorder/route.ts`
- **Función:** `export async function PUT(request: Request)`
- **Descripción:** Reordena los módulos de estudio activos del usuario.

---

## 5. Borradores de Temas (`/api/topic-drafts/*`)

Gestiona la generación perezosa de temarios mediante IA y su confirmación.

### `GET /api/topic-drafts` & `POST /api/topic-drafts`
- **Archivo:** `apps/web/app/api/topic-drafts/route.ts`
- **Funciones:**
  - `export async function GET(request: Request)`: Lista borradores.
  - `export async function POST(request: Request)`: Solicita a la IA la generación de un temario borrador.

### `GET /api/topic-drafts/[id]`, `PUT /api/topic-drafts/[id]` & `DELETE /api/topic-drafts/[id]`
- **Archivo:** `apps/web/app/api/topic-drafts/[id]/route.ts`
- **Funciones:**
  - `export async function GET(request: Request, context: { params: { id: string } })`
  - `export async function PUT(request: Request, context: { params: { id: string } })`
  - `export async function DELETE(request: Request, context: { params: { id: string } })`

### `POST /api/topic-drafts/[id]/confirm`
- **Archivo:** `apps/web/app/api/topic-drafts/[id]/confirm/route.ts`
- **Función:** `export async function POST(request: Request, context: { params: { id: string } })`
- **Descripción:** Confirma y persiste el borrador en temas definitivos del módulo.

---

## 6. Motor de Lecciones (`/api/topics/[topicId]/lessons/[stage]`)

- **Archivo:** `apps/web/app/api/topics/[topicId]/lessons/[stage]/route.ts`
- **Funciones:**
  - `export async function GET(request: Request, context: { params: { topicId: string; stage: string } })`
  - `export async function POST(request: Request, context: { params: { topicId: string; stage: string } })`
- **Descripción:** Obtiene (`GET`) o regenera (`POST`) de forma perezosa el contenido de una etapa de aprendizaje (`notes`, `reading`, `exercises`, `review`).

---

## 7. Evaluaciones y Cuestionarios (`/api/evaluations/*`)

### `GET /api/evaluations/[topicId]`
- **Archivo:** `apps/web/app/api/evaluations/[topicId]/route.ts`
- **Función:** `export async function GET(request: Request, context: { params: { topicId: string } })`
- **Descripción:** Obtiene el estado de la evaluación y cuestionario final del tema.

### `POST /api/evaluations`
- **Archivo:** `apps/web/app/api/evaluations/route.ts`
- **Función:** `export async function POST(request: Request)`
- **Descripción:** Envía las respuestas del cuestionario y registra el resultado.

---

## 8. Onboarding / Exploración (`/api/onboarding/*`)

- **Archivo:** `apps/web/app/api/onboarding/explore/route.ts`
- **Función:** `export async function POST(request: Request)`
- **Descripción:** Activa el modo exploración sin IA en el onboarding inicial.

---

## 9. Cuenta y Privacidad (`/api/account/*`)

### `GET /api/account/export`
- **Archivo:** `apps/web/app/api/account/export/route.ts`
- **Función:** `export async function GET()`
- **Descripción:** Exporta todos los datos del usuario.

### `DELETE /api/account/delete`
- **Archivo:** `apps/web/app/api/account/delete/route.ts`
- **Función:** `export async function DELETE(request: Request)`
- **Descripción:** Elimina por completo la cuenta y datos del usuario.

---

## 10. Servidor MCP (`apps/mcp-server`, stdio)

- **Transporte:** stdio local (`pnpm mcp:dev`); sin auth de red en v1.
- **Contexto de usuario (obligatorio):** variable `RUMBO_MCP_USER_ID` con el id de un usuario registrado. Sin ella, toda tool/resource/prompt responde error legible. **Nunca** se infiere el usuario desde la BD.
- **Escrituras gateadas:** las tools marcadas `(Escritura)` exigen además `RUMBO_MCP_ALLOW_WRITES=1`; por defecto el servidor es de solo lectura.
- **Implementación:** adaptador delgado sobre los mismos servicios de `@rumbo/core` que usa la web (sin acceso directo a Prisma). Assets: `src/tools/`, `src/resources/`, `src/prompts/`, cableado en `src/container.ts`.

### Tools de lectura
| Tool | Scope |
|---|---|
| `list_modules` | Módulos activos del usuario con conteos |
| `get_module` | Detalle del módulo + árbol de temas |
| `get_topic_tree` | Árbol módulo → temas → subtemas con estados |
| `get_lesson` | Etapa guardada de una lección (nunca genera) |
| `get_progress_summary` | Conteo de módulos, intentos recientes y conceptos débiles |
| `export_topic_notes` | Apuntes + lectura del tema en Markdown |

### Tools de escritura (gateadas)
| Tool | Scope |
|---|---|
| `create_study_module` | Crea un módulo (valida límites y enums de core) |
| `add_topic_from_outline` | Crea tema + subtemas vía draft→confirm de core (modo full: 3–12 items) |
| `record_quiz_result` | Registra un intento ya calificado (valida rangos y propiedad) |

### Resources y prompts
- `rumbo://profile` (JSON), `rumbo://modules/{id}/syllabus` y `rumbo://modules/{id}/notes` (Markdown).
- Prompts: `study_session` (con perfil + módulo) y `weekly_review` (con perfil + intentos recientes).
- Ninguna salida incluye API keys.
