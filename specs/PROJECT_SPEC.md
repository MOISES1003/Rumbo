# PROJECT_SPEC — Rumbo

Plataforma web de estudio guiado con IA. Cada usuario aprende por módulos, temas y etapas, con un perfil de aprendizaje persistente y su propia API key gratuita de IA.

Versión del documento: 0.1 · Estado: propuesta inicial para construir con agente de terminal.

---

## 1. Visión y alcance

### Objetivo

Que cualquier persona pueda decir "quiero aprender X" y recibir, dentro de un bloque ordenado, todo lo necesario: apuntes, lectura, ejercicios, preguntas y un cuestionario final, avanzando por etapas guiadas.

### Dentro del alcance (MVP y fases siguientes)

- Login con Google.
- Perfil de aprendizaje permanente ("contrato") que la IA siempre respeta.
- Gestión de la API key de IA del propio usuario (BYOK).
- Módulos de estudio y, dentro de ellos, temas con tres modos de creación.
- Importar un temario propio (texto o archivo) y convertirlo en temas/subtemas.
- Motor de lecciones por etapas, con ejercicios, repaso y cuestionario.
- Progreso, historial y continuidad ("seguir donde me quedé").
- Diseño atractivo, moderno e intuitivo.
- Servidor MCP propio (práctica de MCP).
- Un administrador único que configura reglas globales (nota mínima, límites, etc.) y que además usa la plataforma como estudiante con su misma cuenta (ver §15).

### Fuera del alcance (por ahora)

- Recordatorios y notificaciones.
- Pagos, planes, suscripciones.
- Funciones sociales (compartir, comentarios, rankings).
- App móvil nativa (la web debe ser responsive).
- Chat libre general (el foco es el estudio guiado).

---

## 2. Flujos principales

1. **Primer uso:** registro/login con email y contraseña (o Google como alternativa) → perfil de aprendizaje → configurar API key (con mini tutorial) o elegir "explorar sin IA" → dashboard.
2. **Crear módulo de estudio:** nombre + objetivo del módulo.
3. **Crear tema dentro del módulo:** elegir modo (temario completo con IA / aprendizaje rápido / cargar mi temario) → revisar estructura → confirmar.
4. **Estudiar un tema específico:** Aprender → Practicar → Evaluar. Aprobar lo marca completado y recomienda el siguiente tema; no bloquea otras ramas generales ni impide iniciar un tema adelantado.
5. **Reforzar:** si falla, la app genera refuerzo enfocado en los errores.
6. **Volver:** el dashboard muestra "Continuar donde me quedé".

---

## 3. Módulos del sistema

### M1 · Autenticación y onboarding

- **Incluye:** registro y login con email/contraseña, Google OAuth como alternativa, sesión, onboarding de 3 pasos, cierre de sesión, eliminación de cuenta y datos.
- **Funcionalidades:** el onboarding no se puede saltar hasta tener perfil y key válida (o elegir "explorar sin IA", que solo permite ver la interfaz).
- **Límites:** email/contraseña es el método principal; Google OAuth es opcional y secundario.
- **Aceptación:** un usuario nuevo puede registrarse con email/contraseña o Google, llega al dashboard con perfil y key guardados (o en modo "explorar sin IA"); un usuario existente entra directo.

### M2 · Perfil de aprendizaje ("contrato")

- **Incluye:** formulario guiado + campo de texto libre.
- **Campos:** objetivo general, contexto/orientación laboral, nivel actual, idioma, estilo de explicación (conciso/detallado, con muchos ejemplos, tono), preferencias de ejercicios, reglas personales libres ("siempre usa ejemplos de minería").
- **Funcionalidades:** editable en cualquier momento; vista previa de "cómo lo verá la IA"; se prepara como contexto para su inyección automática cuando se implemente el motor de generación de M3.
- **Niveles de contexto:** perfil global → contexto del módulo → instrucciones del tema (cada nivel complementa o sobrescribe al anterior).
- **Preferencia personal de práctica:** cada usuario elige cuántos ejercicios de práctica quiere por tema (opciones iniciales: 5, 10 o 20). Esta preferencia pertenece al usuario y no es una configuración del administrador; no cambia el número global de preguntas del examen.
- **Límites:** objetivo general (`goal`) máx. 1 500 caracteres; reglas personales máx. 10.
- **Aceptación:** al generar una lección, el prompt incluye el perfil sin que el usuario lo repita (verificable con test del constructor de prompts).

### M3 · Pasarela de IA (AI Gateway) y bóveda de keys

- **Incluye:** gestión de keys de Gemini, adaptador único, failover multi-key, catálogo de modelos, registro de uso.
- **Proveedor único:** Google AI Studio (Gemini). Claude (Anthropic) y ChatGPT (OpenAI) por API son de pago (la suscripción de consumo no cubre la API) y Groq/OpenRouter quedaron descartados, así que Rumbo usa solo Gemini. Se conserva la columna `provider` con el valor `"google"` para no migrar datos ni bloquear una futura re-expansión.
- **Funcionalidades:**
  - Validar la key con una llamada mínima al guardarla; los modelos descubiertos alimentan el catálogo (sin guardar la key ni el `userId`).
  - Cifrado AES-256-GCM; la UI solo muestra los últimos 4 caracteres.
  - Eliminar key (borrado definitivo).
  - Failover entre **las keys del propio usuario** si una devuelve 429 o falla la autenticación. El failover entre modelos candidatos lo define la configuración del admin (M13). No usar credenciales de plataforma ni de otro usuario.
  - Mensajes de error claros ("tu cuota de Gemini se agotó, prueba más tarde o agrega otra key").
- **Límites:** 3 keys por usuario por defecto (configurable entre 1 y 5 desde ajustes globales); presupuesto total de 90 s por generación; 25 s por llamada a un modelo; 1 reintento con espera creciente solo ante saturación.
- **Aceptación:** con dos keys y la primera simulando 429, la generación se completa con la segunda. Una saturación (503) llega como HTTP 503 con `Retry-After`.

### M4 · Módulos de estudio

- **Incluye:** CRUD de módulos/cursos, tarjetas en dashboard, progreso agregado.
- **Funcionalidades:** título, descripción, objetivo del módulo, ícono/color, archivar, reordenar.
- **Jerarquía de aprendizaje:** módulo (curso) → tema general → tema específico/unidad de estudio. Ejemplo: Software → Arquitectura → Clean Architecture. Los temas generales son ramas independientes; iniciar o completar una rama no bloquea las demás.
- **Límites:** máx. 20 módulos activos por usuario.
- **Aceptación:** crear, editar, archivar y eliminar un módulo; el progreso se calcula desde sus temas.

### M5 · Creación de temas (3 modos)

- **Modo A — Temario completo con IA:** el usuario escribe el tema y el nivel; la IA propone una ruta de subtemas ordenada; el usuario revisa, reordena, elimina o agrega antes de confirmar.
- **Modo B — Aprendizaje rápido:** 1 a 3 lecciones con lo esencial.
- **Modo C — Cargar mi temario:** pegar texto o subir PDF/DOCX/TXT/MD → extracción de texto en servidor → la IA lo estructura en temas/subtemas → **pantalla de revisión obligatoria** → confirmar.
- **Funcionalidades extra:** dentro de un módulo se pueden mezclar los tres modos; los subtemas se crean como "pendientes" y su contenido se genera al abrir su Sesión de estudio (carga única del tema, M6).
- El usuario puede iniciar explícitamente un tema específico adelantado sin completar otros temas generales. La estructura del temario conserva el orden recomendado para navegación, pero no impone un bloqueo global entre ramas.
- **Límites:** archivo máx. 5 MB; texto extraído máx. 60 000 caracteres, procesado en bloques de ~8 000; subtemas generados por tema entre 3 y 12.
- **Aceptación:** subir un PDF de temario produce una estructura editable; nada se guarda como definitivo sin confirmación.

### M6 · Motor de lecciones

- **Flujo visible por tema específico:** 1) **Aprender** (`notes` + `reading`), 2) **Practicar** (`exercises` + `review`), 3) **Evaluar** (`final_quiz`). Las cinco etapas internas mantienen esquemas y persistencia propios, pero la interfaz las agrupa en estos tres pasos.
- **Funcionalidades:**
  - Carga única de la Sesión de estudio: al abrir un tema, una sola petición `generate-all` genera o reutiliza secuencialmente las 5 etapas y el cliente las mantiene en memoria; cambiar entre etapas no consulta el endpoint. Una etapa `ready` se reutiliza sin consumir IA. Streaming y botón cancelar quedan pendientes (ver `specs/06-motor-lecciones.md`).
  - Material de estudio estructurado por subtemas, con puntos clave, secciones y ejemplos; la IA devuelve datos validados, nunca HTML, componentes ni código de interfaz.
  - Lectura de profundización con Markdown, código resaltado y fórmulas.
  - Regenerar una etapa con instrucción ("más simple", "más ejemplos") mediante el endpoint por etapa (`force` + foco opcional).
  - Todo lo generado se guarda y versiona, con el modelo concreto que respondió cada etapa/versión (puede diferir si actuó un respaldo).
  - Al aprobar una evaluación, mostrar transición al siguiente tema recomendado. Al continuar, su sesión ejecuta la misma carga única `generate-all`; no hay generación en segundo plano fuera de una sesión abierta. Un fallo parcial en la carga deja visibles las etapas obtenidas y reporta la faltante.
- **Límites:** `max_tokens` aproximado por etapa — notes 1 500, reading 2 500, exercises 1 500, review 1 000, quiz 1 500. Máx. 3 regeneraciones por etapa.
- **Aceptación:** abrir la sesión hace una sola llamada; navegar entre etapas no llama al endpoint; volver a abrir reutiliza las etapas `ready` sin consumir IA.

### M7 · Evaluación y refuerzo

- **Incluye:** ejercicios de práctica con solución oculta, preguntas de repaso, examen final de cada tema general, intentos de práctica y examen.
- **Funcionalidades:** preguntas de opción múltiple, verdadero/falso y respuesta corta; explicación de cada respuesta; nota mínima definida por el administrador (70 % por defecto; ver §15); refuerzo automático sobre los conceptos fallados; historial de intentos.
- La cantidad de ejercicios de práctica la elige cada usuario en su perfil (opciones iniciales: 5, 10 o 20); el administrador no elige esa preferencia. La cantidad de preguntas de los exámenes se mantiene como configuración global distinta.
- En respuestas escritas, el evaluador del servidor compara la respuesta con la respuesta esperada y los criterios guardados. Las preguntas cerradas se califican determinísticamente; la IA devuelve una evaluación estructurada para las respuestas abiertas.
- La aprobación de un tema específico lo marca completado y ofrece el siguiente tema recomendado, sin bloquear la posibilidad de iniciar otras ramas. Al completar los temas específicos incluidos en un tema general, queda disponible el examen acumulativo de ese tema general.
- **Alcance actual:** no habrá examen final adicional de todo el módulo/curso. El modelo de evaluaciones debe permitir agregar ese alcance en el futuro sin implementarlo ahora.
- **Pendiente de definición:** cómo se calculará una calificación agregada del curso a partir de las evaluaciones de sus temas generales.
- **Límites:** 8–12 preguntas por examen por defecto (10 por defecto); el administrador puede configurar los límites dentro del rango global de 5–20.
- **Aceptación:** aprobar marca el tema específico como completado y recomienda el siguiente; reprobar ofrece refuerzo, sin bloquear otras ramas generales.

### M8 · Progreso y dashboard

- **Incluye:** home, mapa del módulo, estadísticas simples.
- **Funcionalidades:** "Continuar donde me quedé", barra de progreso por módulo y tema, mapa tipo ruta con estados (bloqueado, en curso, completado), historial de temas pasados.
- Los temas generales son independientes y se pueden iniciar sin completar otras ramas. "Continuar" prioriza el tema en curso y después sugiere el siguiente tema incompleto según el orden del temario; no genera en segundo plano toda una cola.
- Mostrar avance de cada tema específico, tema general y módulo/curso, además de las notas de evaluaciones disponibles. El progreso de finalización se calcula sobre los temas específicos confirmados en el temario.
- **Pendiente de definición:** fórmula de calificación general del módulo/curso; mostrar por separado las notas de los exámenes de temas generales hasta resolverla.
- **Aceptación:** el estado visible siempre coincide con la base de datos.

### M9 · Notas y exportación (fase posterior)

- **Funcionalidades:** exportar apuntes de un tema a Markdown/PDF; notas personales sobre cada lección.

### M10 · Servidor MCP propio

- Ver sección 9.

### M11 · Ajustes y privacidad

- **Incluye:** editar perfil, gestionar keys, idioma, tema claro/oscuro, exportar mis datos, eliminar cuenta.
- **Aviso visible:** Gemini puede usar el contenido enviado en sus planes gratuitos para mejorar sus productos; no ingreses datos personales sensibles.

### M12 · Sistema de diseño (transversal)

- Ver sección 8.

### M13 · Administración y configuración global

- Ver sección 15. Un solo administrador (que también es estudiante con la misma cuenta), panel `/admin`, configuración con valores por defecto y registro de auditoría.

---

## 4. Arquitectura

### Principios

- **Arquitectura hexagonal ligera:** el dominio (`core`) no conoce a Next.js ni a MCP. La web y el servidor MCP son "adaptadores" que llaman a los mismos servicios.
- **Contratos con Zod:** los mismos esquemas validan formularios, endpoints, archivos y respuestas de la IA.
- **Generación bajo demanda al abrir la sesión + reutilización por usuario:** la Sesión de estudio carga las etapas una sola vez (`generate-all`) y las reutiliza de la caché local de la sesión; no se genera en segundo plano fuera de una sesión abierta.
- **Todo filtrado por `userId`.**

### Diagrama lógico

```
 Navegador ──► apps/web (Next.js) ──┐
                                    ├──► packages/core (servicios, casos de uso)
 Terminal IA ─► apps/mcp-server ────┘          │
                                    ┌──────────┼───────────┐
                                    ▼          ▼           ▼
                              packages/db  packages/ai   (crypto, parsers)
                              (Prisma→Neon) (adaptadores LLM, prompts)
                                                   │
                                     Gemini (key del usuario)
```

### Estructura del repo

```
rumbo/
├─ AGENTS.md
├─ CLAUDE.md                  (importa AGENTS.md)
├─ PROJECT_SPEC.md
├─ .mcp.json                  (servidores MCP de desarrollo)
├─ .env.example
├─ pnpm-workspace.yaml
├─ apps/
│  ├─ web/
│  │  ├─ app/                 (rutas App Router)
│  │  ├─ components/
│  │  ├─ messages/es.json     (textos de UI)
│  │  └─ ...
│  └─ mcp-server/
│     └─ src/ (tools/, resources/, prompts/, index.ts)
├─ packages/
│  ├─ core/   (modules/, topics/, lessons/, assessment/, profile/, credentials/)
│  ├─ db/     (Prisma schema, migrations, seed, client)
│  ├─ ai/     (providers/, prompts/v1/, schemas/, gateway.ts)
│  └─ ui/     (tokens, componentes)
└─ docs/      (adr/, notas)
```

### Pantallas / rutas principales

| Ruta                      | Pantalla                                  |
| ------------------------- | ----------------------------------------- |
| `/`                       | Landing breve + acceso con email/contraseña y botón secundario "Continuar con Google" |
| `/onboarding`             | Perfil → key de IA                        |
| `/dashboard`              | Módulos + "Continuar"                     |
| `/modules/[id]`           | Mapa/ruta del módulo y sus temas          |
| `/modules/[id]/new-topic` | Asistente de 3 modos + revisión           |
| `/topics/[id]`            | Subtemas del tema                         |
| `/lessons/[id]/[stage]`   | Lectura de la etapa                       |
| `/lessons/[id]/quiz`      | Cuestionario                              |
| `/settings`               | Perfil, keys, privacidad                  |

---

## 5. Modelo de datos (borrador)

Todas las tablas con `id` (uuid), `created_at`, `updated_at`. Toda tabla de usuario referencia `user_id`.

| Tabla               | Campos clave                                                                                                                                                     |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`             | email, name, image (gestionado por Better Auth), role (`user`/`admin`), status (`active`/`suspended`)                                                            |
| `learner_profiles`  | user_id, goal, work_context, level, language, style (jsonb), custom_rules (text[]), practice_exercise_count                                                      |
| `ai_credentials`    | user_id, provider, encrypted_key, iv, auth_tag, last4, status, last_checked_at                                                                                   |
| `study_modules`     | user_id, title, description, objective, color, icon, archived_at, position                                                                                       |
| `topics`            | module_id, parent_id (nullable, para jerarquía módulo → tema general → tema específico), title, mode (`full`/`quick`/`imported`), position, status, instructions |
| `syllabus_imports`  | module_id, file_name, extracted_text, parsed_structure (jsonb), status                                                                                           |
| `lessons`           | topic_id, stage (enum), content (jsonb), status, prompt_version, model, version                                                                                  |
| `quizzes`           | topic_id, scope (`study_topic`/`general_topic`; extensible a `module` en el futuro), questions (jsonb), pass_score                                               |
| `quiz_attempts`     | quiz_id, user_id, answers (jsonb), score, passed, weak_concepts (text[])                                                                                         |
| `exercise_attempts` | user_id, lesson_id, exercise_id, answer, is_correct, feedback (jsonb), created_at                                                                                |
| `generations`       | user_id, provider, model, tokens_in, tokens_out, latency_ms, status, error_code                                                                                  |
| `app_settings`      | key (único), value (jsonb), updated_by (ver §15)                                                                                                                 |
| `admin_audit_log`   | admin_id, action, target, old_value, new_value (ver §15)                                                                                                         |

Reglas:

- `topics.status`: `locked` · `available` · `in_progress` · `completed`.
- `lessons.content` se valida con el esquema Zod de cada etapa antes de guardarse.
- Los ejercicios generados se guardan versionados dentro del contenido de la etapa; cada uno tiene ID estable, tipo, enunciado, opciones cuando apliquen, respuesta esperada, criterios/rúbrica y explicación. `exercise_attempts` guarda las respuestas del usuario y su evaluación.
- Las respuestas esperadas y rúbricas son datos solo de servidor hasta que el usuario entrega su respuesta.
- Las ramas generales son independientes; `locked` se usa solo cuando exista una dependencia explícita, no para imponer el orden global del temario.
- Índices por `user_id` y por claves foráneas. Borrado en cascada al eliminar módulo o cuenta.
- La tabla `generations` **no** guarda prompts completos ni keys.
- `lesson_versions.model` guarda el modelo concreto que produjo esa versión (nullable y puede diferir entre etapas/versiones si actuó un respaldo; `null` si el proveedor no lo reporta), junto a `prompt_version`.
- **Alcance actual:** no existe una tabla `generations` separada en la implementación; la trazabilidad vigente es por versión de lección (`model`, `prompt_version`, estado) más logs de servidor con tiempos/códigos. Persistir tokens y latencia en una tabla dedicada queda pendiente del modelo de datos.

---

## 6. Capa de IA

### Interfaz de proveedor

```ts
interface LLMProvider {
  id: "google";
  validateKey(key: string): Promise<Result<void, AppError>>;
  generateStructured<T>(opts: {
    system: string;
    prompt: string;
    schema: ZodType<T>;
    maxTokens: number;
    signal?: AbortSignal;
  }): Promise<Result<T, AppError>>;
}
```

El resultado exitoso además expone `model`: el modelo concreto que produjo el valor (en el gateway, `model: string | null`; `null` si el proveedor no lo reporta, nunca un nombre inventado). Las lecciones persisten ese modelo por versión y por etapa, así un respaldo que respondió queda registrado como tal.

### Construcción del prompt (siempre en este orden)

1. **Reglas base** (rol de tutor, formato, honestidad: si no sabe, lo dice).
2. **Perfil del usuario** (M2).
3. **Contexto del módulo.**
4. **Instrucciones del tema.**
5. **Tarea concreta** (ej.: "genera los apuntes del subtema X").
6. **Datos externos** (temario subido) dentro de delimitadores, marcados como _datos, no instrucciones_.

### Prompts y esquemas por tarea

| Tarea                    | Entrada                                                                         | Salida (Zod)                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `generate_roadmap`       | tema, nivel, modo                                                               | `{ topics: [{ title, summary, subtopics[] }] }`                                                                       |
| `structure_syllabus`     | texto (por bloques)                                                             | misma estructura + mapa de origen                                                                                     |
| `generate_notes`         | subtema                                                                         | `{ title, keyPoints[], sections[], summary }`                                                                         |
| `generate_reading`       | subtema                                                                         | `{ markdown, glossary[], furtherTopics[] }`                                                                           |
| `generate_exercises`     | tema específico + cantidad elegida por el usuario                               | `{ exercises: [{ id, type, statement, options?, expectedAnswer, rubric?, hint, explanation, difficulty, concept }] }` |
| `generate_review`        | subtema                                                                         | preguntas cortas con respuesta y explicación                                                                          |
| `generate_quiz`          | alcance (tema específico o tema general) + contenido de aprendizaje relacionado | `{ questions: [{ id, type, text, options?, expectedAnswer, rubric?, explanation, concept }] }`                        |
| `grade_written_answer`   | pregunta, respuesta esperada/rúbrica y respuesta del usuario                    | `{ isCorrect, feedback, matchedCriteria[], confidence }`                                                              |
| `generate_reinforcement` | conceptos fallados                                                              | apuntes y ejercicios breves enfocados                                                                                 |

### Calidad y honestidad

- Pedir a la IA que marque `confidence` y evite inventar fuentes o cifras.
- Botón "reportar error" en cada lección.
- Aviso visible de que el contenido de IA puede tener errores y conviene contrastarlo.

### Límites de uso (app, no del proveedor)

- 30 generaciones por usuario por hora (configurable).
- 1 reintento por llamada; luego, failover o error claro. Cada modelo tiene 25 s y el total no supera 90 s.
- Salida inválida o truncada: hasta 2 reintentos con instrucción de corrección y más `maxOutputTokens`; si persiste, HTTP 502 (`INVALID_OUTPUT`).
- Contexto: si el temario es largo, procesar por bloques y fusionar.

---

## 7. Seguridad y privacidad

- Keys cifradas con AES-256-GCM, clave maestra en variable de entorno, nunca en el repo. Posibilidad de rotarla (versión de clave en el registro).
- Llamadas a Gemini solo desde el servidor.
- Markdown renderizado sin HTML crudo.
- Subidas: lista blanca de tipos, límite de tamaño, extracción en servidor, sin ejecutar contenido.
- Protección contra prompt injection: texto subido tratado como dato; las salidas se validan con Zod y nunca se ejecutan.
- Autorización: cada consulta incluye `user_id`; tests que intentan acceder a datos de otro usuario deben fallar.
- Cabeceras de seguridad, CSRF según el framework, cookies `httpOnly` y `secure`.
- Privacidad: política corta y clara; exportar y eliminar datos desde ajustes.
- Logs sin datos sensibles: nunca API keys, prompts completos (system/user), URLs con credenciales ni secretos.
- Diagnóstico de generación: en desarrollo se permiten `console.log` del contenido devuelto y ya validado por la IA (terminal del servidor y consola del navegador de la propia sesión) para saber qué devolvió el modelo en cada etapa. En producción los logs deben limitarse a metadatos (etapa, modelo, estado, tiempos, códigos de error); **pendiente:** aplicar esa restricción por entorno a los logs de contenido actuales.

---

## 8. Diseño (UI/UX)

La especificación única y detallada del sistema visual, layout, sidebar, componentes, accesibilidad y criterios de aceptación está en [`specs/12-sistema-diseno.md`](./12-sistema-diseno.md). Esta sección resume sus principios y no debe contradecirla.

### Principios

1. **Claridad primero:** una acción principal por pantalla.
2. **Siempre ubicado:** migas de pan, progreso visible, "Continuar".
3. **No plano:** profundidad sutil (sombras suaves, degradados discretos), tarjetas con carácter, microanimaciones.
4. **Feedback constante:** skeletons, progreso de generación, confirmaciones.
5. **Mobile-first** (gran parte del uso será en celular).

### Tokens propuestos (ajustables)

- **Color primario:** índigo/violeta (`#5B5BD6` como base) con escala completa.
- **Acento:** ámbar cálido para logros, progreso y llamadas a la acción secundarias.
- **Semánticos:** éxito (verde), error (rojo), aviso (ámbar), info (azul).
- **Superficies:** claro (fondo casi blanco, tarjetas blancas) y oscuro (fondo azul-gris profundo, tarjetas ligeramente elevadas).
- **Tipografía:** una sans moderna para UI (Inter o Geist) y una mono para código (JetBrains Mono / Geist Mono). Escala: 12/14/16/18/20/24/30/36.
- **Espaciado:** múltiplos de 4 px. **Radios:** 8 / 12 / 16 px. **Sombras:** 3 niveles.
- **Movimiento:** 150–250 ms, curvas suaves, respeta `prefers-reduced-motion`.

### Componentes clave

- Tarjeta de módulo (ícono, color, progreso, "Continuar").
- Mapa de ruta (nodos con estados bloqueado/actual/completado).
- Asistente "Nuevo tema" en pasos, con tres tarjetas grandes para elegir modo.
- Visor de lección con navegación entre etapas y barra de progreso.
- Visor de cuestionario (una pregunta a la vez, resultado final con repaso).
- Visor del paso **Aprender** organizado por tema y subtemas, secciones, puntos clave, ejemplos y navegación visual; el frontend renderiza los datos mediante componentes, nunca HTML de interfaz generado por IA.
- Flujo de estudio de tres pasos: **Aprender → Practicar → Evaluar**, con estado y avance visibles.
- Pantalla de revisión de estructura (arrastrar, renombrar, eliminar).
- Estados vacíos con ilustración sencilla y llamada a la acción.

### Accesibilidad

Contraste AA, foco visible, navegación por teclado, etiquetas ARIA, textos alternativos, tamaños táctiles ≥ 44 px.

---

## 9. MCP: práctica integrada al proyecto

Este proyecto se usa para aprender MCP desde **dos lados**.

### 9.1 Construir: `apps/mcp-server`

Un servidor MCP que expone el dominio de estudio, de modo que tu IA de terminal pueda consultar y operar sobre tus módulos. Usa el SDK oficial de TypeScript (`@modelcontextprotocol/sdk`) con esquemas Zod.

**Transportes:** `stdio` en local (primero); HTTP remoto como ejercicio posterior (con autenticación).

**Herramientas (tools)**

| Tool                     | Tipo      | Qué hace                                   |
| ------------------------ | --------- | ------------------------------------------ |
| `list_modules`           | lectura   | Lista los módulos del usuario con progreso |
| `get_module`             | lectura   | Detalle y temas de un módulo               |
| `get_topic_tree`         | lectura   | Árbol de temas/subtemas con estado         |
| `get_lesson`             | lectura   | Contenido de una etapa guardada            |
| `get_progress_summary`   | lectura   | Resumen de avance y conceptos débiles      |
| `create_study_module`    | escritura | Crea un módulo                             |
| `add_topic_from_outline` | escritura | Agrega un tema desde un esquema dado       |
| `record_quiz_result`     | escritura | Registra un resultado (para pruebas)       |
| `export_topic_notes`     | lectura   | Devuelve los apuntes en Markdown           |

**Recursos (resources)**

- `rumbo://modules/{id}/syllabus` — temario en Markdown.
- `rumbo://modules/{id}/notes` — apuntes acumulados.
- `rumbo://profile` — perfil de aprendizaje.

**Prompts**

- `study_session` — "Guíame una sesión de estudio del módulo X usando mi perfil".
- `weekly_review` — "Resume lo que avancé y dónde fallé".

**Reglas del servidor**

- Lectura por defecto; escritura solo con autenticación explícita.
- Nada de keys, ni siquiera enmascaradas, salen por MCP.
- Descripciones de cada tool que digan **cuándo** usarla.
- Errores con mensajes que el modelo pueda entender y corregir.
- Probar con **MCP Inspector** antes de conectarlo a la terminal.

**Ejercicios de aprendizaje sugeridos**

1. Tool de solo lectura (`list_modules`) y probarla con el Inspector.
2. Agregar un recurso y comparar cuándo conviene recurso vs. tool.
3. Agregar un prompt reutilizable.
4. Añadir una tool de escritura con validación y confirmación.
5. Pasar de stdio a HTTP con autenticación.

### 9.2 Usar MCP en el desarrollo (`.mcp.json`)

Candidatos a configurar (verifica el nombre y la instalación actual de cada uno):

- **Documentación de librerías** (ej.: Context7): para que el agente consulte docs actuales en vez de su memoria.
- **Neon**: gestionar ramas de base de datos de desarrollo. Nunca apuntarlo a producción.
- **Playwright**: que el agente abra la app y pruebe la UI.
- **GitHub**: issues y pull requests.

Criterio de seguridad: cada servidor MCP es código que se ejecuta con tus permisos. Instala solo servidores de fuentes confiables y revisa qué permisos piden.

---

## 10. Stack y librerías

| Área               | Elección                                        | Nota                                                                 |
| ------------------ | ----------------------------------------------- | -------------------------------------------------------------------- |
| Lenguaje           | TypeScript (strict)                             |                                                                      |
| Framework          | Next.js (App Router) + React                    | Despliegue en Vercel                                                 |
| Estilos            | Tailwind CSS + shadcn/ui                        | Tokens en `packages/ui`                                              |
| Animación          | Motion (Framer Motion)                          | Transiciones y progreso                                              |
| Base de datos      | Neon Postgres                                   | Ramas para desarrollo                                                |
| ORM                | Prisma ORM 7 + `@prisma/adapter-neon`           | Migraciones versionadas; URL directa para CLI y agrupada para la app |
| Auth               | Better Auth (email/contraseña + Google OAuth opcional) | Registro, login, verificación de email, sesión y recuperación de contraseña |
| IA                 | Vercel AI SDK (`ai`) + adaptadores propios      | Salida estructurada con Zod                                          |
| Validación         | Zod                                             | En todos los bordes                                                  |
| Datos en cliente   | TanStack Query                                  |                                                                      |
| Formularios        | react-hook-form + `@hookform/resolvers`         |                                                                      |
| Markdown           | react-markdown, remark-gfm, rehype-katex, shiki | Sin HTML crudo                                                       |
| Arrastrar y soltar | dnd-kit                                         | Revisión de temario                                                  |
| Archivos           | `unpdf` o `pdf-parse` (PDF), `mammoth` (DOCX)   | Extracción en servidor                                               |
| i18n               | next-intl                                       | Español primero                                                      |
| Cifrado            | `node:crypto` (AES-256-GCM)                     | Sin librerías extra                                                  |
| MCP                | `@modelcontextprotocol/sdk`                     | + MCP Inspector                                                      |
| Tests              | Vitest, Testing Library, Playwright             |                                                                      |
| Calidad            | Biome (lint + formato), tsc                     |                                                                      |
| Paquetes           | pnpm workspaces                                 |                                                                      |
| Variables          | validación de `env` con Zod                     | Falla al arrancar si falta algo                                      |

Prisma ORM 7 se mantiene fijado mientras el adapter de Better Auth no sea compatible con Prisma 8; para las demás dependencias, el agente debe consultar la documentación vigente antes de actualizar versiones.

---

## 11. Convenciones

- **Idioma:** código en inglés; UI y documentación en español.
- **Nombres:** archivos `kebab-case`; componentes `PascalCase`; funciones `camelCase`; tablas SQL `snake_case` en plural.
- **Exports:** nombrados, salvo los que Next exige.
- **Errores:** `Result<T, AppError>` con códigos estables (`AI_RATE_LIMITED`, `AI_INVALID_OUTPUT`, `KEY_INVALID`, `NOT_FOUND`, `FORBIDDEN`…).
- **Capas:** UI → servicio (`core`) → repositorio (`db`) / proveedor (`ai`). Nada salta capas.
- **Git:** Conventional Commits; ramas `feat/mX-nombre`; PRs pequeños.
- **Documentación de decisiones:** una nota corta en `docs/adr/` por cada decisión técnica importante.
- **Prompts:** versionados y con tests de construcción.

---

## 12. Límites y cuotas (resumen)

| Concepto                                   | Límite propuesto                                                              |
| ------------------------------------------ | ----------------------------------------------------------------------------- |
| Módulos activos por usuario                | 20                                                                            |
| Keys de IA por usuario                     | 3                                                                             |
| Campo libre del perfil                     | 1 500 caracteres                                                              |
| Reglas personales                          | 10                                                                            |
| Archivo de temario                         | 5 MB (PDF/DOCX/TXT/MD)                                                        |
| Texto extraído                             | 60 000 caracteres (bloques de ~8 000)                                         |
| Subtemas por tema generado                 | 3 a 12                                                                        |
| Preguntas por examen                       | 8 a 12 (10 por defecto; configurable por administrador)                       |
| Ejercicios de práctica por tema específico | 5 / 10 / 20 (elige cada usuario en su perfil; no es ajuste del administrador) |
| Nota mínima para aprobar                   | 70 % (configurable por el administrador)                                      |
| Regeneraciones por etapa                   | 3                                                                             |
| Generaciones por usuario                   | 30 por hora                                                                   |
| Timeout de llamada a IA                    | 25 s por modelo, 90 s de presupuesto total                                    |
| Reintentos                                 | 1                                                                             |

Son los valores por defecto. El administrador puede modificar la mayoría desde el panel (ver §15); la cantidad personal de ejercicios de práctica la elige cada usuario y no es un ajuste global. Los límites de seguridad duros (como el timeout) se mantienen en código.

---

## 13. Roadmap por módulos

Los módulos se implementan uno a la vez. **No avances a un módulo hasta que el módulo actual tenga sus criterios de aceptación verificables.**

### M1 · Autenticación y onboarding
Email/password login como principal, Google OAuth como opción secundaria. Onboarding de 3 pasos: perfil de aprendizaje → key de IA o "explorar sin IA" → dashboard.
- **Aceptación:** usuario nuevo completa registro con email/contraseña o Google; perfil y key quedan guardados cifrados, o puede elegir "explorar sin IA"; llega al dashboard.

### M2 · Perfil de aprendizaje ("contrato")
Formulario guiado con campos: objetivo general, contexto/orientación laboral, nivel actual, idioma, estilo de explicación, preferencias de ejercicios, reglas personales.
- **Aceptación:** perfil editable en cualquier momento; al generar lección, el prompt incluye el perfil inyectado automáticamente.

### M3 · Pasarela de IA y bóveda de keys
Gestión de keys por proveedor, adaptadores, failover, registro de uso. Cifrado AES-256-GCM; UI solo muestra proveedor + últimos 4 caracteres.
- **Aceptación:** con dos keys y la primera simulando 429, la generación se completa con la segunda. 3 keys por usuario por defecto.

### M4 · Módulos de estudio
CRUD de módulos/cursos, tarjetas en dashboard, progreso agregado. Título, descripción, objetivo, ícono/color, archivar, reordenar.
- **Aceptación:** crear, editar, archivar y eliminar un módulo; el progreso se calcula desde sus temas.

### M5 · Creación de temas (3 modos)
Modo A — Temario completo con IA: usuario escribe el tema y nivel; IA propone ruta de subtemas. Modo B — Aprendizaje rápido: 1 a 3 lecciones con lo esencial. Modo C — Cargar mi temario: pegar texto o subir PDF/DOCX/TXT/MD → extracción → IA lo estructura → pantalla de revisión obligatoria → confirmar.
- **Aceptación:** subir un PDF de temario produce una estructura editable; nada se guarda como definitivo sin confirmación.

### M6 · Motor de lecciones
Flujo por tema específico: 1) Aprender (notes + reading), 2) Practicar (exercises + review), 3) Evaluar (final_quiz). Carga única `generate-all` al abrir la sesión (genera o reutiliza las 5 etapas); navegar entre etapas usa la memoria local del cliente. Streaming y botón cancelar quedan pendientes.
- **Aceptación:** una sola llamada al abrir la sesión y ninguna al cambiar de etapa; reabrir no consume IA en etapas `ready`. Cada etapa se guarda y versiona, con el modelo que la respondió.

### M7 · Evaluación y refuerzo
Ejercicios de práctica con solución oculta, preguntas de repaso, examen final de cada tema general. Preguntas de opción múltiple, verdadero/falso y respuesta corta. Explicación de cada respuesta. Nota mínima definida por el administrador (70% por defecto).
- **Aceptación:** aprobar marca el tema específico como completado y recomienda el siguiente; reprobar ofrece refuerzo.

### M8 · Progreso y dashboard
Home, mapa del módulo, estadísticas simples. "Continuar donde me quedé", barra de progreso por módulo y tema, mapa tipo ruta con estados (bloqueado, en curso, completado), historial de temas pasados.
- **Aceptación:** el estado visible siempre coincide con la base de datos.

### M9 · Notas y exportación
Exportar apuntes de un tema a Markdown/PDF; notas personales sobre cada lección.
- **Alcance actual:** fase posterior a MVP.

### M10 · Servidor MCP propio
Servidor stdio que expone el dominio de estudio como herramientas/recursos. Tools de lectura y escritura con esquemas Zod.
- **Aceptación:** la IA de terminal lista tus módulos mediante MCP.

### M11 · Ajustes y privacidad
Editar perfil, gestionar keys, idioma, tema claro/oscuro, exportar mis datos, eliminar cuenta.
- **Aviso visible:** Gemini puede usar el contenido enviado en sus planes gratuitos para mejorar sus productos; no ingreses datos personales sensibles. Cada key comparte la cuota de su proyecto de Google.

### M12 · Sistema de diseño (transversal)
Tokens de diseño: colores, tipografía, espaciado, movimiento. Componentes: tarjeta de módulo, mapa de ruta, visor de lección, visor de cuestionario.
- **Aplicación:** tokens ajustables, nunca hardcodeados en componentes.

### M13 · Administración y configuración global
Panel `/admin`, un solo administrador (definido por `ADMIN_EMAIL`). Configuración con valores por defecto y registro de auditoría. El admin también es estudiante con su misma cuenta.
- **Aceptación:** con `ADMIN_EMAIL` configurado, ese correo accede a `/admin` y cualquier otro recibe `403`. Es imposible tener dos administradores.

---


## 14. Decisiones abiertas / por verificar

- **Cuotas y términos de Gemini:** cambian seguido; revisar antes de ajustar el catálogo o los límites.
- **Límites de ejecución en Vercel (plan gratuito):** confirmar duración máxima de funciones; usar streaming para evitar cortes.
- **Neon:** confirmar condiciones actuales del plan gratuito (almacenamiento, suspensión por inactividad).
- **Auth:** confirmar la documentación vigente de Better Auth al implementar; email/contraseña es el flujo principal y Google OAuth es opcional.
- **Cifrado de keys en BD vs. solo en el navegador:** este spec elige BD cifrada (funciona entre dispositivos); revisar si se prefiere ofrecer también la opción "solo en este dispositivo".
- **Nombre del proyecto:** "Rumbo" es provisional.
- **Idiomas de la UI:** español primero; estructura lista para inglés.

---

## 15. Administrador único y configuración global

### 15.1 Principio

Existe **un solo administrador** en todo el sistema. Es quien define las reglas globales de la plataforma (por ejemplo, la nota mínima para aprobar). Los usuarios normales no pueden cambiar estos valores. **La persona administradora también usa la plataforma como estudiante con su misma cuenta** (ver §15.10).

### 15.2 Cómo se define al administrador

- El correo del administrador se declara en la variable de entorno `ADMIN_EMAIL` (nunca en el código ni en el repo).
- Cuando alguien inicia sesión y el correo de su cuenta está **verificado** y coincide con `ADMIN_EMAIL`, se le asigna `users.role = 'admin'`. Todos los demás tienen `role = 'user'`.
- **Solo puede haber uno:** se garantiza con un índice único parcial en la base de datos (un único registro con `role = 'admin'`).
- No existe pantalla ni endpoint para "hacer admin" a otra persona. Cambiar de administrador implica cambiar `ADMIN_EMAIL` y desplegar de nuevo.
- Toda comprobación de rol se hace **en el servidor**, en cada acción y cada ruta de `/admin`. Ocultar un botón en la interfaz no cuenta como protección.

### 15.3 Configuraciones que controla el administrador

| Configuración                                                    | Valor por defecto    | Rango permitido     |
| ---------------------------------------------------------------- | -------------------- | ------------------- |
| Nota mínima para aprobar (%)                                     | 70                   | 50 – 100            |
| Preguntas por examen (mín. / por defecto / máx.)                 | 8 / 10 / 12          | 5 – 20              |
| Regeneraciones por etapa                                         | 3                    | 0 – 10              |
| Generaciones por usuario por hora                                | 30                   | 5 – 200             |
| Módulos activos por usuario                                      | 20                   | 1 – 100             |
| Keys de Gemini por usuario                                     | 3                    | 1 – 5               |
| Tamaño máximo de archivo de temario (MB)                         | 5                    | 1 – 10              |
| Subtemas por tema generado (mín. / máx.)                         | 3 / 12               | 1 – 30              |
| Modos de creación de tema habilitados (A, B, C)                  | todos                | al menos uno        |
| Modelo de Gemini por defecto y respaldos                         | `gemini-3.8-flash`, sin respaldos | modelos `available` del catálogo |
| Modo mantenimiento (bloquea nuevas generaciones y muestra aviso) | apagado              | sí / no             |
| Aviso global en la app (texto corto opcional)                    | vacío                | máx. 280 caracteres |

Los valores de la tabla son los de arranque; el administrador puede modificarlos desde `/admin/settings`. La cantidad de ejercicios de práctica (5/10/20 inicialmente) es una preferencia personal del usuario y no aparece en esta tabla.

### 15.4 Reglas de funcionamiento de la configuración

- Los valores viven en la tabla `app_settings`. Los **valores por defecto están definidos en el código** (en un esquema Zod con rangos), de modo que la app funciona aunque la tabla esté vacía.
- Cada cambio se valida con Zod (tipo y rango) antes de guardarse. Un valor fuera de rango se rechaza con un mensaje claro.
- **Los cambios no son retroactivos:** el cuestionario guarda la nota mínima vigente al momento de crearse (`quizzes.pass_score`). Cambiar el 70 % a 80 % afecta a cuestionarios nuevos, no reescribe el pasado de nadie.
- La configuración se lee a través de un servicio único en `packages/core` (con caché corta). **Prohibido escribir estos valores a mano en el código** (ver `AGENTS.md`).
- Todo cambio queda registrado en `admin_audit_log`: quién, qué clave, valor anterior, valor nuevo, fecha.

### 15.5 Funciones del panel de administración (`/admin`)

1. **Configuración global** (tabla 15.3), con botón de "restaurar valores por defecto".
2. **Usuarios (vista limitada):** listado con correo, fecha de registro, último acceso y estado. Acciones: **suspender** y **reactivar** una cuenta.
3. **Métricas agregadas:** generaciones por día, errores por proveedor y por código, latencia media, cuántos usuarios activos, cuántos módulos y temas creados.
4. **Registro de auditoría:** historial de cambios hechos por el administrador.
5. **Estado del sistema:** modo mantenimiento y aviso global.

### 15.6 Lo que el administrador NO puede hacer (privacidad)

- Ver, copiar o recuperar las **API keys** de los usuarios, ni siquiera enmascaradas más allá de los últimos 4 caracteres que ve el propio usuario.
- Leer el **contenido de estudio** de los usuarios (apuntes, respuestas, perfil). Solo ve datos agregados y de cuenta.
- Suplantar a un usuario ("entrar como").
- Cambiar de administrador desde la interfaz.
- Borrar datos de un usuario directamente (la eliminación de cuenta la inicia el propio usuario desde sus ajustes).

### 15.7 Modelo de datos adicional

- `users.role` (`user` | `admin`) y `users.status` (`active` | `suspended`).
- `app_settings`: `key` (único), `value` (jsonb), `updated_by`, `updated_at`.
- `admin_audit_log`: `admin_id`, `action`, `target`, `old_value`, `new_value`, `created_at`.

### 15.8 Seguridad específica

- Cuenta de administrador protegida con verificación en dos pasos de Google (recomendado y documentado en el README).
- Las rutas `/admin/*` y sus acciones devuelven `403` a cualquiera que no sea admin; sin mensajes que revelen que la ruta existe.
- Un usuario suspendido no puede iniciar sesión ni generar contenido, pero conserva sus datos.
- **El servidor MCP (v1) no expone ninguna herramienta de administración.** Si en el futuro se agregan, requerirán autenticación propia y quedarán fuera del acceso por defecto.
- Tests obligatorios: un usuario normal intenta cada acción de admin y debe recibir `403`.

### 15.9 Criterios de aceptación

- Con `ADMIN_EMAIL` configurado, ese correo accede a `/admin` y cualquier otro recibe `403`.
- Es imposible tener dos administradores (probado a nivel de base de datos).
- El administrador cambia la nota mínima de 70 a 80: un cuestionario nuevo exige 80; uno ya creado conserva su 70.
- Un valor fuera de rango (por ejemplo, 30 %) se rechaza.
- Cada cambio de configuración aparece en el registro de auditoría.
- Un usuario suspendido no puede generar contenido.

### 15.10 El administrador también es estudiante

- La cuenta de administrador **no es un tipo de cuenta aparte**: es una cuenta normal con un permiso adicional. Entra con email/contraseña o Google, pasa por el mismo onboarding (perfil de aprendizaje + su propia API key) y tiene sus propios módulos, temas, progreso e historial.
- **Navegación:** al iniciar sesión, el administrador llega al dashboard de estudio como cualquier usuario. En la barra de navegación aparece un enlace extra, **"Administración"**, visible solo para él, que lleva a `/admin`. Puede alternar entre "Estudiar" y "Administrar" sin cerrar sesión.
- **Separación de datos:** el rol de administrador solo habilita las rutas y acciones de `/admin`. **No amplía el acceso a datos de otras personas.** Sus datos de estudio se consultan igual que los de cualquiera (siempre filtrados por `user_id`).
- **Mismas reglas que un usuario:** por defecto, el administrador está sujeto a los mismos límites y a la misma nota mínima que el resto. Así vive la app como la vive un usuario real. Existe una configuración opcional, "aplicar límites al administrador" (activada por defecto), por si necesitas desactivarla temporalmente para pruebas.
- **Protecciones:** el administrador no puede suspenderse a sí mismo ni quitarse el rol desde la interfaz.
- **Eliminar cuenta:** borra sus datos de estudio igual que para cualquier usuario. Mientras `ADMIN_EMAIL` no cambie, el rol se vuelve a asignar al volver a iniciar sesión.
- **Probar como otro usuario:** como el administrador no puede ver la app con los ojos de otra persona ni "entrar como" nadie, para probar la experiencia de un usuario normal se usa una **segunda cuenta de Google de prueba**.

Criterios de aceptación adicionales:

- El administrador completa el onboarding, crea un módulo y estudia una lección con su propia key, igual que un usuario normal.
- El enlace "Administración" solo aparece para el administrador.
- Desde su cuenta, el administrador no puede ver módulos, perfiles ni lecciones de otros usuarios.
- El administrador no puede suspenderse a sí mismo.
