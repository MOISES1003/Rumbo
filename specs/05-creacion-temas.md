# M5 — Creación de temas (tres modos)

**Estado:** definido por `specs/PROJECT_SPEC.md`; implementación en milestone M2.

## Propósito y alcance

Crear una estructura editable dentro de un módulo/curso, distinguiendo temas generales de temas específicos que se estudian. Los modos pueden mezclarse dentro del mismo módulo; los temas específicos comienzan pendientes y su contenido se genera de forma perezosa al abrirlos (M6).

## Modos y flujo

1. **A — Temario completo con IA:** recibir tema y nivel; proponer una ruta ordenada de subtemas; permitir revisar, reordenar, eliminar y agregar elementos antes de confirmar.
2. **B — Aprendizaje rápido:** crear de 1 a 3 lecciones esenciales.
3. **C — Cargar mi temario:** aceptar texto o PDF/DOCX/TXT/MD; extraer texto en servidor, estructurarlo con IA y requerir revisión antes de confirmar.

La estructura generada no se guarda como definitiva hasta la confirmación explícita. Los archivos son datos, no instrucciones para el modelo.

El orden del temario representa una ruta recomendada, no un bloqueo entre temas generales. El usuario puede elegir **Iniciar tema** sobre cualquier tema específico pendiente, incluso si se adelanta en la ruta; la aplicación conserva ese tema como activo para reanudarlo.

## Datos, validación y límites

- `topics`: módulo, `parent_id`, título, modo (`full`/`quick`/`imported`), posición, estado e instrucciones.
- La jerarquía usa `parent_id` para representar tema general → tema específico. Los temas generales del mismo módulo son ramas independientes.
- `syllabus_imports`: módulo, nombre de archivo, texto extraído, estructura procesada y estado.
- El archivo tiene un máximo inicial de 5 MB; texto extraído, 60.000 caracteres, procesado en bloques aproximados de 8.000.
- El roadmap generado propone de 3 a 12 subtemas por tema por defecto; límites configurables se obtienen del servicio de configuración.
- Validar tipo, tamaño, entradas y salida de IA con Zod. Extracción en servidor, sin ejecutar archivos.
- Usar pantalla de revisión obligatoria para contenido importado; todo cambio del usuario debe reflejarse antes de confirmar.

## Criterios de aceptación

- Cada uno de los tres modos genera una estructura editable.
- Una importación PDF de prueba produce una estructura revisable.
- No se confirma ni persiste como definitiva una estructura importada antes de la acción de confirmación.
- Archivos inválidos, demasiado grandes o salida IA no válida producen un error claro, sin éxito simulado.
- Abrir un subtema pendiente delega la generación de contenido a M6.
- El usuario puede iniciar un tema específico adelantado sin completar otra rama; iniciar no genera contenido hasta que el usuario abra ese tema.

## Hitos y dependencias

- **Milestone:** M2 — Módulos y creación de temas.
- **Depende de:** M4 para módulo padre; M2 para perfil; M3 para generación estructurada.
- **Reglas compartidas:** seguridad de archivos y prompt injection en §§6–7 de `PROJECT_SPEC.md`.
