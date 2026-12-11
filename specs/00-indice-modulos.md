# Especificaciones por módulo — Rumbo

Este índice organiza el spec general en documentos consultables por módulo. `PROJECT_SPEC.md` sigue siendo la fuente de verdad: si un desglose parece contradecirlo, prevalece `AGENTS.md` y después el spec general. Los documentos no autorizan adelantar funcionalidades de milestones futuros.

## Módulos

| Código | Módulo                                | Especificación                                                             | Secciones base                |
| ------ | ------------------------------------- | -------------------------------------------------------------------------- | ----------------------------- |
| M1     | Autenticación y onboarding            | [01-autenticacion-onboarding.md](./01-autenticacion-onboarding.md)         | §2, §3 M1, §7, §13            |
| M2     | Perfil de aprendizaje                 | [02-perfil-aprendizaje.md](./02-perfil-aprendizaje.md)                     | §3 M2, §6, §13                |
| M3     | Pasarela de IA y bóveda de keys       | [03-pasarela-ia-y-keys.md](./03-pasarela-ia-y-keys.md)                     | §3 M3, §6, §7, §12, §13       |
| M4     | Módulos de estudio                    | [04-modulos-estudio.md](./04-modulos-estudio.md)                           | §2, §3 M4, §5, §8, §12, §13   |
| M5     | Creación de temas                     | [05-creacion-temas.md](./05-creacion-temas.md)                             | §2, §3 M5, §5–§8, §12, §13    |
| M6     | Motor de lecciones                    | [06-motor-lecciones.md](./06-motor-lecciones.md)                           | §2, §3 M6, §5–§8, §12, §13    |
| M7     | Evaluación y refuerzo                 | [07-evaluacion-refuerzo.md](./07-evaluacion-refuerzo.md)                   | §2, §3 M7, §5–§8, §12, §13    |
| M8     | Progreso y dashboard                  | [08-progreso-dashboard.md](./08-progreso-dashboard.md)                     | §2, §3 M8, §4–§5, §8, §13     |
| M9     | Notas y exportación                   | [09-notas-exportacion.md](./09-notas-exportacion.md)                       | §3 M9, §13 M7                 |
| M10    | Servidor MCP propio                   | [10-servidor-mcp.md](./10-servidor-mcp.md)                                 | §3 M10, §4, §9, §13 M5/M7     |
| M11    | Ajustes y privacidad                  | [11-ajustes-privacidad.md](./11-ajustes-privacidad.md)                     | §3 M11, §5, §7, §13           |
| M12    | Sistema de diseño                     | [12-sistema-diseno.md](./12-sistema-diseno.md)                             | §3 M12, §8, §10, §13          |
| M13    | Administración y configuración global | [13-administracion-configuracion.md](./13-administracion-configuracion.md) | §3 M13, §5–§7, §12, §13 M1/M6 |

## Orden de implementación

Seguir el roadmap de [PROJECT_SPEC.md](./PROJECT_SPEC.md), no el orden numérico como autorización para implementar:

1. **M0 — Fundaciones:** base transversal previa a los módulos funcionales.
2. **M1 — Acceso y perfil:** M1, M2, las capacidades iniciales de M3, M11 y la configuración base de M13.
3. **M2 — Módulos y creación de temas:** M4 y M5.
4. **M3 — Motor de lecciones:** M6.
5. **M4 — Evaluación y progreso:** M7 y M8.
6. **M5 — Servidor MCP v1:** alcance inicial de M10.
7. **M6 — Pulido y robustez:** hardening, accesibilidad y panel administrativo completo.
8. **M7 — MCP avanzado y extras:** capacidades posteriores de M9 y M10 según §13.

M12 es transversal. M9 es posterior; su exportación aparece en M7 del roadmap. Consulta §13 del spec general antes de empezar cualquier trabajo y no asumas dependencias técnicas que el spec no establezca.

## Reglas comunes

- Los requisitos transversales de arquitectura, seguridad, IA, diseño, stack y convenciones se mantienen en [PROJECT_SPEC.md](./PROJECT_SPEC.md) y [AGENTS.md](../AGENTS.md); estos docs los referencian y no los reemplazan.
- Validar entradas externas y salidas de IA con Zod; lógica de negocio en `packages/core`; todo acceso a datos se limita por `userId`.
- Respetar los valores configurables mediante el servicio de configuración de `core`; no fijarlos en componentes o servicios de dominio.
- Mantener prompts versionados en `packages/ai/prompts/`; no llamar proveedores reales desde tests automáticos.
- Los puntos etiquetados **Pendiente de definición** no deben resolverse por suposición: requieren decisión antes de implementar ese comportamiento.
