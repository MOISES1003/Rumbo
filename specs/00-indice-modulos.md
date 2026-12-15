# Especificaciones por módulo — Rumbo

Este índice organiza el spec general en documentos consultables por **módulo**. `PROJECT_SPEC.md` sigue siendo la fuente de verdad: si un desglose parece contradecirlo, prevalece `AGENTS.md` y después el spec general. Los documentos no autorizan adelantar funcionalidades de módulos futuros.

## Módulos

Cada módulo es una unidad independiente con su propio propósito, flujo y criterios de aceptación. El orden de implementación sigue el roadmap por módulos (sección 13 del spec general), no necesariamente el orden numérico.

| Código | Módulo | Especificación | Dependencias |
| ------ |--------|----------------|-------------|
| M1 | Autenticación y onboarding | [01-autenticacion-onboarding.md](./01-autenticacion-onboarding.md) | Ninguna (base) |
| M2 | Perfil de aprendizaje | [02-perfil-aprendizaje.md](./02-perfil-aprendizaje.md) | M1 (después de login) |
| M3 | Pasarela de IA y bóveda de keys | [03-pasarela-ia-y-keys.md](./03-pasarela-ia-y-keys.md) | M1 (después de onboarding) |
| M4 | Módulos de estudio | [04-modulos-estudio.md](./04-modulos-estudio.md) | M1 (para acceder), M2 (perfil) |
| M5 | Creación de temas | [05-creacion-temas.md](./05-creacion-temas.md) | M1, M2, M3 (keys para IA) |
| M6 | Motor de lecciones | [06-motor-lecciones.md](./06-motor-lecciones.md) | M1-M5 (módulo y tema creado) |
| M7 | Evaluación y refuerzo | [07-evaluacion-refuerzo.md](./07-evaluacion-refuerzo.md) | M1-M6 |
| M8 | Progreso y dashboard | [08-progreso-dashboard.md](./08-progreso-dashboard.md) | M1-M7 |
| M9 | Notas y exportación | [09-notas-exportacion.md](./09-notas-exportacion.md) | M1-M7 (fase posterior) |
| M10 | Servidor MCP propio | [10-servidor-mcp.md](./10-servidor-mcp.md) | M1-M9 (para exposición de dominio) |
| M11 | Ajustes y privacidad | [11-ajustes-privacidad.md](./11-ajustes-privacidad.md) | M1-M10 |
| M12 | Sistema de diseño | [12-sistema-diseno.md](./12-sistema-diseno.md) | Transversal (todos los módulos) |
| M13 | Administración y configuración global | [13-administracion-configuracion.md](./13-administracion-configuracion.md) | M1-M12 |

## Orden de implementación

Implementar los módulos en el siguiente orden, uno a la vez. **No avances a un módulo hasta que el módulo actual tenga sus criterios de aceptación verificables.**

1. **M1 — Autenticación y onboarding:** base para todo el proyecto. Email/password login + Google secundario.
2. **M2 — Perfil de aprendizaje:** contrato del usuario para la IA. Se implementa después del login/onboarding.
3. **M3 — Pasarela de IA y bóveda de keys:** gestión de las keys de IA del usuario. Requiere M1 completado.
4. **M4 — Módulos de estudio:** CRUD de módulos y temas. Requiere M1 y M2.
5. **M5 — Creación de temas:** los 3 modos (IA, rápido, cargar temario). Requiere M1, M2, M3.
6. **M6 — Motor de lecciones:** carga única `generate-all` de las 5 etapas al abrir la sesión, con reutilización de versiones listas (notes → reading → exercises → review → final_quiz). Requiere M1-M5.
7. **M7 — Evaluación y refuerzo:** ejercicios, repaso, cuestionario. Requiere M1-M6.
8. **M8 — Progreso y dashboard:** visualización de avance y continuidad. Requiere M1-M7.
9. **M9 — Notas y exportación:** exportar apuntes a Markdown/PDF. Fase posterior a MVP. Requiere M1-M7.
10. **M10 — Servidor MCP propio:** exponer el dominio como herramientas/recursos MCP. Requiere M1-M9.
11. **M11 — Ajustes y privacidad:** configuración de usuario, gestión de keys, exportación de datos. Requiere M1-M10.
12. **M12 — Sistema de diseño:** tokens, componentes, accesibilidad. Transversal durante todo el proyecto.
13. **M13 — Administración y configuración global:** panel `/admin`, configuraciones globales, rol de admin. Requiere M1-M12.

M12 es transversal y se aplica durante la implementación de todos los demás módulos. M9 es fase posterior; su exportación aparece considerada en el roadmap de M7/M8. Consulta §13 del spec general antes de empezar cualquier trabajo y no asumas dependencias técnicas que el spec no establezca.

## Reglas comunes

- Los requisitos transversales de arquitectura, seguridad, IA, diseño, stack y convenciones se mantienen en [PROJECT_SPEC.md](./PROJECT_SPEC.md) y [AGENTS.md](../AGENTS.md); estos docs los referencian y no los reemplazan.
- Validar entradas externas y salidas de IA con Zod; lógica de negocio en `packages/core`; todo acceso a datos se limita por `userId`.
- Respetar los valores configurables mediante el servicio de configuración de `core`; no fijarlos en componentes o servicios de dominio.
- Mantener prompts versionados en `packages/ai/prompts/`; no llamar proveedores reales desde tests automáticos.
- Los puntos etiquetados **Pendiente de definición** no deben resolverse por suposición: requieren decisión antes de implementar ese comportamiento.
- **Nuevo:** Cada módulo tiene criterios de aceptación independientes y verificables al final. No hay dependencias implícitas entre módulos beyond los explícitos listed en esta tabla.