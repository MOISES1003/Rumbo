# M6 — Motor de lecciones

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación en milestone M3.

## Propósito y alcance

Generar, persistir y presentar el contenido de cada tema específico en etapas ordenadas. La experiencia agrupa las etapas internas en tres pasos visibles: **Aprender**, **Practicar** y **Evaluar**. Generar solo el contenido que se va a mostrar y reutilizarlo al volver a abrirlo.

## Etapas y requisitos

Agrupación visible:

1. **Aprender:** `notes` → `reading`.
2. **Practicar:** `exercises` → `review`.
3. **Evaluar:** `final_quiz`.

El orden interno es invariable; no se muestran las cinco etapas como cinco pasos principales separados.

- Generación perezosa por etapa, streaming y acción para cancelar.
- Material organizado por tema y subtemas, con títulos, secciones, puntos clave y ejemplos; apuntes copiables y lectura de profundización con Markdown, código resaltado y fórmulas.
- La IA devuelve únicamente datos estructurados validados con Zod. No genera HTML, componentes React, CSS ni interfaces; el frontend presenta el contenido usando componentes de diseño de la aplicación.
- Permitir regenerar una etapa con instrucciones como “más simple” o “más ejemplos”.
- Persistir y versionar contenido generado.
- Límites aproximados de `max_tokens`: notes 1.500; reading 2.500; exercises 1.500; review 1.000; quiz 1.500.
- Máximo inicial de 3 regeneraciones por etapa; valor configurable desde el servicio central de `core`.

## Contratos y datos

- `lessons`: tema/subtema, etapa, contenido JSON, estado, versión de prompt, modelo y número de versión.
- Validar cada `lessons.content` con el esquema Zod específico de etapa antes de persistir.
- Salidas de referencia: apuntes `{ title, keyPoints[], sections[], summary }`; lectura `{ markdown, glossary[], furtherTopics[] }`; ejercicios estructurados; repaso con preguntas/respuestas/explicaciones; cuestionario según M7.
- Orden del contexto del prompt: reglas base → perfil → contexto de módulo → instrucciones de tema → tarea → datos externos.
- Los ejercicios generados usan IDs estables, tipo de pregunta, enunciado, opciones cuando correspondan, respuesta esperada, criterios/rúbrica y explicación. La respuesta esperada no se envía al cliente antes del intento.

## Seguridad y errores

- Llamadas al proveedor solo en servidor; nunca representar Markdown con HTML crudo.
- Un fallo de generación, cancelación o salida inválida no debe marcar contenido como exitoso ni reemplazar una versión válida sin confirmación.
- Mostrar progreso, error recuperable y opción de reintento; respetar `AbortSignal`.
- Tras aprobar, mostrar una transición que indique el siguiente tema recomendado. Si el usuario continúa, generar solo el primer contenido visible de ese tema; ejercicios y evaluación siguen bajo generación perezosa.
- El contenido y las generaciones siempre se consultan filtrando propiedad del usuario.

## Criterios de aceptación

- Abrir por primera vez un subtema genera únicamente la primera etapa requerida.
- Reabrir una etapa guardada no invoca IA.
- Cancelar interrumpe la generación activa según soporte del proveedor y deja un estado coherente.
- La regeneración versiona el contenido y respeta el máximo configurado.
- La información de aprendizaje se muestra organizada por secciones y subtemas; la salida de IA no contiene HTML ni código de interfaz.
- Después de aprobar, el paso siguiente presenta el estado de preparación; al continuar, genera únicamente la primera etapa del siguiente tema y conserva las demás para cuando se soliciten.
- Contenido inválido no se persiste como lección válida.

## Hitos y dependencias

- **Milestone:** M3 — Motor de lecciones.
- **Depende de:** M2 (temas/perfil), M3 (AI Gateway) y servicio de configuración central.
- **Evaluación:** el cuestionario final se conecta con M7; progreso y desbloqueo se integran con M8.
