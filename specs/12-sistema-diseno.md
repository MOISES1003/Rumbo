# M12 — Sistema de diseño (transversal)

**Estado:** definido por `specs/PROJECT_SPEC.md`; transversal a todos los módulos.

## Propósito y alcance

Tokens de diseño: colores, tipografía, espaciado, movimiento. Componentes: tarjeta de módulo, mapa de ruta, visor de lección, visor de cuestionario. Aplicación: tokens ajustables, nunca hardcodeados en componentes.

## Tokens de diseño (ajustables por admin en §15)

- **Color primario:** índigo/violeta (`#5B5BD6` como base) con escala completa.
- **Acento:** ámbar cálido para logros, progreso y llamadas a la acción secundarias.
- **Semánticos:** éxito (verde), error (rojo), aviso (ámbar), info (azul).
- **Superficies:** claro (fondo casi blanco, tarjetas blancas) y oscuro (fondo azul-gris profundo, tarjetas ligeramente elevadas).
- **Tipografía:** una sans moderna para UI (Inter o Geist) y una mono para código (JetBrains Mono / Geist Mono). Escala: 12/14/16/18/20/24/30/36.
- **Espaciado:** múltiplos de 4 px. **Radios:** 8 / 12 / 16 px. **Sombras:** 3 niveles.
- **Movimiento:** 150–250 ms, curvas suaves, respeta `prefers-reduced-motion`.

## Componentes clave

- Tarjeta de módulo (ícono, color, progreso, "Continuar").
- Mapa de ruta (nodos con estados bloqueado/actual/completado).
- Visor de lección con navegación entre etapas y barra de progreso.
- Visor de cuestionario (una pregunta a la vez, resultado final con repaso).
- Visor del paso **Aprender** organizado por tema y subtemas, secciones, puntos clave, ejemplos y navegación visual; el frontend renderiza los datos mediante componentes, nunca HTML de interfaz generado por IA.
- Flujo de estudio de tres pasos: **Aprender → Practicar → Evaluar**, con estado y avance visibles.
- Pantalla de revisión de estructura (arrastrar, renombrar, eliminar).
- Estados vacíos con ilustración sencilla y llamada a la acción.

## Accesibilidad

- Contraste AA, foco visible, navegación por teclado, etiquetas ARIA, textos alternativos, tamaños táctiles ≥ 44 px.

## Aplicación

- Los tokens son ajustables por el administrador en el panel `/admin` (§15).
- Nunca se hardcodean colores ni espaciados sueltos en los componentes.
- Los componentes usan los tokens del sistema, no valores fijos.

## Hitos y dependencias

- **Depende de:** M1 — Autenticación y onboarding.
- **Depende de:** M2 — Perfil de aprendizaje.
- **Depende de:** M3 — Pasarela de IA y bóveda de keys.
- **Depende de:** M4 — Módulos de estudio y M5 — Creación de temas.
- **Depende de:** M6 — Motor de lecciones.
- **Depende de:** M7 — Evaluación y refuerzo.
- **Depende de:** M8 — Progreso y dashboard.
- **Depende de:** M11 — Ajustes y privacidad (para configuración de tokens).
- **Depende de:** M13 — Administración y configuración global (admin configura tokens).

**Nota:** Este módulo es transversal y se aplica durante la implementación de todos los demás módulos.