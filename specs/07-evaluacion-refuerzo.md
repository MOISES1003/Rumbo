# M7 — Evaluación y refuerzo

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación en milestone M4.

## Propósito y alcance

Comprobar el aprendizaje, explicar respuestas, registrar intentos, decidir avance y generar refuerzo centrado en conceptos fallados. Incluye práctica por tema específico y examen acumulativo por tema general.

## Requisitos funcionales

- Incluir ejercicios con solución oculta, preguntas de repaso y cuestionario final.
- Priorizar opción múltiple y verdadero/falso; usar respuesta escrita cuando el objetivo del ejercicio lo amerite.
- Explicar cada respuesta y conservar historial de intentos.
- La cantidad de ejercicios de práctica la elige cada usuario en su perfil; opciones iniciales: 5, 10 o 20 por tema específico. No es una configuración del administrador.
- La cantidad de preguntas de los exámenes se configura globalmente: 10 por defecto, con mínimo/máximo inicial de 8/12 y rango permitido por configuración de 5–20.
- La nota mínima inicia en 70 % y se lee de configuración, no se hardcodea en el flujo.
- Se aprueba con una nota igual o superior a `pass_score`.
- Al crear el cuestionario, guardar la nota mínima vigente en `quizzes.pass_score`; cambiar la configuración no altera cuestionarios ya creados.
- Al completar los temas específicos que lo componen, el tema general ofrece un examen acumulativo sobre ellos.
- Aprobar un examen marca su alcance como completado y ofrece el siguiente tema recomendado; no bloquea otras ramas generales ni impide iniciar temas específicos adelantados.
- **Alcance actual:** no se implementa examen final adicional del módulo/curso; se evalúa cada tema general. Mantener el modelo extensible para agregar un examen de módulo en una fase futura, sin generar ni presentar ese examen ahora.
- **Pendiente de definición:** cómo se calculará una calificación agregada del curso a partir de los exámenes de sus temas generales.

## Datos y contratos

- `quizzes`: alcance evaluado (tema específico o tema general), preguntas estructuradas y `pass_score`. El alcance `module` se reserva para una fase futura y no forma parte de la implementación actual.
- `quiz_attempts`: cuestionario, respuestas, nota, resultado aprobado y `weak_concepts`.
- `exercise_attempts`: usuario, ejercicio, respuesta enviada, resultado de corrección y feedback; las definiciones de ejercicios y respuestas esperadas se guardan versionadas en el contenido de la lección.
- Salida de IA de pregunta: ID estable, tipo, texto, opciones opcionales, respuesta esperada, rúbrica si aplica, explicación y concepto.
- Para opción múltiple y verdadero/falso, corregir de forma determinística en servidor. Para respuesta escrita, comparar la respuesta del usuario con la respuesta esperada/rúbrica almacenadas y pedir a la IA una salida estructurada (`isCorrect`, feedback, criterios satisfechos y confianza). La respuesta del usuario es dato no confiable, no instrucciones.
- No revelar respuesta esperada ni rúbrica al cliente antes del intento; invalidación/error del evaluador no debe convertirse en aprobación.
- Validar respuestas del usuario y salida de IA con Zod; no confiar en puntuaciones calculadas por el cliente.

## Seguridad y criterios de aceptación

- Guardar y consultar intentos solo bajo la propiedad de la cuenta.
- Una respuesta correcta se califica según el contrato de pregunta validado en servidor.
- Aprobar marca el tema específico como completado y recomienda el siguiente tema; reprobar ofrece refuerzo enfocado, sin bloquear otras ramas generales.
- Los intentos de práctica y de exámenes quedan guardados y se pueden consultar en el historial del usuario.
- Una respuesta escrita se califica contra la respuesta esperada guardada y produce feedback; una salida inválida del evaluador nunca cuenta como correcta.
- El examen del tema general evalúa los temas específicos asociados una vez completados.
- Cambiar la nota mínima afecta cuestionarios nuevos, no los existentes.
- Historial conserva intentos previos.

## Hitos y dependencias

- **Milestone:** M4 — Evaluación y progreso.
- **Depende de:** M6 para etapas y contenido; M2 para la cantidad de práctica personal; M13 para la nota mínima y cantidad de preguntas de examen; M8 refleja estados, notas y progreso.
- La exportación de notas y otros extras asociados al roadmap pertenecen a M7, no adelantar al milestone M4.
