# M3 — Pasarela de IA y bóveda de keys

**Estado:** definido por `specs/PROJECT_SPEC.md`; capacidades iniciales en M1 y robustez/failover en M6.

## Propósito y alcance

Ejecutar generaciones estructuradas en el servidor usando keys aportadas por el usuario (BYOK). Centraliza proveedores, validación de key, cifrado, failover y registro de uso.

## Requisitos funcionales

- Proveedores MVP: Google AI Studio (Gemini), Anthropic (API de Claude), OpenAI (API), Groq y OpenRouter (`:free`); definir adaptadores bajo una interfaz común `LLMProvider`.
- Registrar cada key bajo su proveedor real. Una key de OpenRouter es distinta de una key nativa de Anthropic/OpenAI, aunque se solicite un modelo de esos proveedores a través de OpenRouter. Las suscripciones de consumo de Claude/ChatGPT no sustituyen las keys de sus APIs.
- Validar una key con una llamada mínima al guardarla.
- Permitir al usuario añadir y eliminar keys; mostrar proveedor y últimos cuatro caracteres, nunca la key.
- Admitir hasta 3 keys por usuario por defecto; el límite configurable se lee desde `app_settings` vía el servicio de configuración de `core`.
- Ante 429 o fallo recuperable, intentar las siguientes keys válidas del mismo usuario, incluso de otros proveedores habilitados. No usar credenciales de plataforma ni de otras cuentas; no prometer que el proveedor alternativo tenga cuota gratuita disponible.
- Registrar proveedor, modelo, tokens, latencia, estado y código de error.
- Límite duro de 45 segundos por llamada y hasta 2 reintentos con espera creciente, según el spec general.
- Las respuestas estructuradas inválidas se reintentan con instrucción correctiva, máximo 2; luego se informa un error explícito.

## Contrato de proveedor y datos

`LLMProvider` expone `id`, `validateKey(key)` y `generateStructured({ system, prompt, schema, maxTokens, signal })`, con `Result` para resultados/errores esperados.

- Persistencia en `ai_credentials`: usuario, proveedor, key cifrada, IV, tag de autenticación, `last4`, estado y última validación.
- Cifrado AES-256-GCM con `ENCRYPTION_KEY`; nunca persistir ni registrar keys en claro.
- `generations` no almacena la key ni el prompt completo.
- El proveedor de IA solo se invoca desde servidor.

## Seguridad y configuración

- La key descifrada no se devuelve al cliente ni aparece en logs o MCP.
- Filtrar credenciales por `userId`; eliminación de key es hard delete.
- El límite por hora es 30 generaciones por usuario por defecto y se administra en configuración global; respetar límites configurables y el modo mantenimiento.
- Los datos externos se marcan como datos, no instrucciones; las salidas de proveedor se validan con el esquema Zod de la tarea.
- Proveedores/cuotas pueden cambiar: verificar términos y documentación vigentes antes de implementar cada adaptador (§14).

## Criterios de aceptación

- Una key válida se guarda cifrada; la interfaz solo presenta proveedor y `last4`.
- Una key inválida se rechaza con error claro.
- Con dos keys, si la primera responde 429, una generación simulada puede completarse con la segunda.
- Con keys simuladas de proveedores distintos, el failover solo usa credenciales del mismo usuario y respeta los proveedores habilitados.
- Una salida inválida no se persiste ni se presenta como exitosa; tras el máximo de reintentos se devuelve un error explícito.
- Tests usan proveedores simulados, nunca servicios de IA reales.

## Hitos y dependencias

- **M1:** bóveda y validación de key para onboarding.
- **M6:** failover, rate limit y robustez.
- **Depende de:** M0, servicio de configuración de core (M13) y perfiles/contexto de M2 para los prompts.
