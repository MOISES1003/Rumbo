# M3 — Pasarela de IA y bóveda de keys

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación funcional en módulo M3.

## Propósito y alcance

Gestión de keys de **Gemini** (Google AI Studio), adaptador único, failover multi-key, catálogo de modelos y registro de uso. El usuario aporta su propia key (BYOK). El proyecto no paga IA. Cifrado AES-256-GCM; la UI solo muestra los últimos 4 caracteres. Eliminar key es un borrado definitivo.

Rumbo usa **exclusivamente Gemini**. Claude (Anthropic) y ChatGPT (OpenAI) por API son de pago y sus suscripciones de consumo no cubren la API, así que no se ofrecen como proveedores. Groq y OpenRouter también quedaron descartados. La columna `provider` se conserva con el valor `"google"` para no migrar datos y permitir una re-expansión futura sin refactor.

## Flujo y requisitos funcionales

1. Después del onboarding (M1 + M2), el usuario configura hasta 3 keys de Gemini.
2. Validar la key al guardarla con una llamada a `GET /v1beta/models`. La respuesta alimenta el catálogo de modelos (sin guardar la key ni el `userId` del descubrimiento).
3. Cifrado AES-256-GCM; la UI solo muestra los últimos 4 caracteres.
4. Eliminar key (borrado definitivo).
5. Failover entre las keys del propio usuario cuando una devuelve 429 (cuota) o un fallo de autenticación. Failover interno de modelos candidatos: primero el modelo por defecto configurado por el admin y luego sus respaldos (ver M13). Un modelo retirado (404) no se reintenta: se descarta y se pasa al siguiente candidato. No usar credenciales de plataforma ni de otro usuario.
6. Mensajes de error claros ("tu cuota de Gemini se agotó, prueba más tarde o agrega otra key"). Prohibición de fallbacks silenciosos: si la IA falla, se informa explícitamente al usuario. Las trazas de consola nunca incluyen la key ni el prompt completo: Gemini recibe la credencial por cabecera (`x-goog-api-key`) y las URLs no se registran. El contenido devuelto por la IA solo se loguea con fines de diagnóstico en desarrollo; en producción los logs se limitan a metadatos (etapa, modelo, estado, tiempos, códigos) — ver `PROJECT_SPEC.md` §7.

## Cuotas y multi-key

- Las cuotas de Gemini se aplican **por proyecto de Google, no por key**. Tres keys del mismo proyecto comparten la misma cuota y no aportan failover real. La UI y el spec lo advierten: para que el respaldo funcione, las keys deben pertenecer a proyectos o cuentas distintas.
- 3 keys por usuario por defecto (configurable entre 1 y 5 desde ajustes globales).

## Modelos

- El listado de modelos se mantiene en el catálogo `ai_models` y se gestiona desde M13.
- El admin elige el modelo por defecto y hasta 2 respaldos. Solo puede seleccionar modelos `available`.
- El catálogo se verifica con la key del admin desde `/admin/settings` ("Actualizar modelos"), se refresca automáticamente al entrar al panel si la última sync tiene más de 24 h, y se completa con las listas que devuelven las keys de los usuarios al guardarse.
- La lista base (`gemini-3.8-flash`) está en código y funciona sin ninguna key, marcada como "sin verificar".
- Un 404 en runtime marca el modelo como `unreachable` con su `lastErrorCode` para revisión del admin; no se reintenta en esa generación.
- Trazabilidad del modelo que respondió: el provider reporta el modelo concreto que produjo el valor y el gateway lo expone como `model: string | null` (`null` si el proveedor no lo reporta). Las lecciones guardan ese modelo por etapa y versión, así que si respondió un respaldo queda registrado el respaldo, no el modelo por defecto.

## Límites

- Presupuesto total de 90 s por generación, compartido entre modelos, keys y reintentos.
- 25 s por llamada a un modelo: si un modelo no responde, se descarta para ese intento y se pasa al siguiente candidato o key con el tiempo restante.
- 1 reintento con espera creciente (backoff exponencial con jitter) solo ante saturación (5xx) del mismo proveedor. Un 429 cambia de key de inmediato; un 404 de modelo pasa al siguiente candidato.
- Salida estructurada tolerante: se ignoran los `parts` marcados como `thought`, se concatenan los `parts` de texto, se limpian bloques ```` ```json ```` y se aísla el objeto JSON del texto que lo rodea.
- `finishReason = MAX_TOKENS` se trata como salida truncada. El gateway reintenta hasta 2 veces con una instrucción de corrección, sube `maxOutputTokens` (×1.75, tope 16 384) y respeta el presupuesto total.
- Se envía `generationConfig.thinkingConfig.thinkingLevel = "LOW"` solo a modelos Gemini 3 o superiores (en `gemini-3.8-flash` no existe `minimal`). `maxOutputTokens` incluye los tokens de pensamiento; los presupuestos por etapa son los de M6 (`notes` 1500, `reading` 2500, `exercises` 1500, `final_quiz` 1500, `review` 1000), definidos en `core` (`maxTokensByStage`).
- Si tras los reintentos la salida sigue siendo inválida, se responde HTTP 502 con `INVALID_OUTPUT` (no 503: no es saturación del proveedor).

## Criterios de aceptación

- Con dos keys y la primera simulando 429, la generación se completa con la segunda.
- Un modelo retirado (404) se descarta sin reintentarse y la generación continúa con el siguiente candidato o falla con error explícito.
- Una saturación del proveedor (503) llega al cliente como HTTP 503 con `Retry-After`, nunca como error de validación.
- Una respuesta con formato inválido se reintenta con corrección; si persiste, llega como HTTP 502 (`INVALID_OUTPUT`), no como 503.
- Los mensajes de error son claros y sugeribles.
- El usuario puede eliminar una key en cualquier momento (hard delete).
- Guardar una key válida actualiza el catálogo con los modelos que Gemini reporta.
- Ninguna respuesta, log ni URL contiene la key.
- El modelo concreto que respondió una generación se propaga provider → gateway → lección, queda persistido por versión y logueado por etapa; si respondió un respaldo, se registra el respaldo. Un proveedor que no reporta modelo produce `null`/`unknown`, nunca un nombre inventado.

## Hitos y dependencias

- **Milestone:** M3 — Pasarela de IA y bóveda de keys.
- **Depende de:** M1 — Autenticación y onboarding (usuario logueado).
- **Depende de:** M2 — Perfil de aprendizaje (el perfil se inyecta en los prompts).
- **Relacionado:** M13 — catálogo de modelos y preferencias del admin.
- Ver decisiones abiertas en §14 de `PROJECT_SPEC.md`; confirmar la documentación y el estado vigente de Better Auth al implementar.
