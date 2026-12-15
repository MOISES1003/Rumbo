# ADR 001 — Gemini como único proveedor de IA

- **Fecha:** 2026-12-14
- **Estado:** aceptado

## Contexto

Rumbo nació como multi-proveedor (Gemini, Claude, ChatGPT, Groq, OpenRouter). Las APIs de Claude y ChatGPT son de pago y la suscripción de consumo no cubre la API. Mantener cinco adaptadores añadía validadores, catálogos, textos de ayuda y ramas de failover que no aportaban valor al caso de uso principal (BYOK con key gratuita de Gemini).

## Decisión

1. Rumbo usa **solo Gemini** (Google AI Studio) como proveedor de generación.
2. Se conserva la columna `ai_credentials.provider` con el valor `"google"` para evitar una migración destructiva y permitir una re-expansión futura.
3. Las keys de otros proveedores existentes se marcan `revoked` en la migración `add_ai_model_catalog` (no se borran).
4. El failover es **multi-key de Gemini** dentro de un presupuesto total de 90 s, con 25 s por llamada a modelo. Las cuotas son por proyecto de Google, no por key: el failover real exige keys de proyectos/cuentas distintas.
5. Se añade el catálogo `ai_models` y las preferencias `ai_model_preferences` (default + hasta 2 respaldos). El admin puede elegir modelos sin key; la verificación real usa su key o las keys de los usuarios al validarse.
6. La lista base (`gemini-3.8-flash`) vive en código y funciona sin key, marcada como "sin verificar".

## Consecuencias

- Menos dependencias y lógica: un adaptador, un validador, un catálogo.
- Sin red de seguridad entre proveedores: si Gemini está saturado, solo quedan otras keys y los modelos de respaldo.
- `packages/ai` deja de declarar `ai` (Vercel AI SDK) y `@modelcontextprotocol/sdk`, que no usaba.
- Las preferencias y la sincronización quedan auditadas (`UPDATE_AI_MODEL_PREFERENCES`, `SYNC_AI_MODELS`).
