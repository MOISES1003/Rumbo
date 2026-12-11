# M12 — Sistema de diseño (transversal)

**Estado:** transversal desde M0; evolución y accesibilidad dentro de los milestones.

## Propósito y alcance

Definir tokens y componentes visuales coherentes para todas las pantallas, con experiencia responsive, accesible y estados de interacción completos.

## Principios de interfaz

- Claridad primero: una acción principal por pantalla.
- Siempre ubicar al usuario y mostrar progreso o continuidad.
- Profundidad sutil, feedback continuo y microanimaciones no intrusivas.
- Mobile-first; responsive en web, sin crear una app móvil nativa.
- Modo claro y oscuro.

## Tokens y componentes

Usar los tokens propuestos en §8 de `PROJECT_SPEC.md`: índigo/violeta primario, acento ámbar, colores semánticos, superficies claras/oscuras, escalas tipográfica y de espaciado, radios y sombras. No inventar valores sueltos; los tokens pueden ajustarse como decisión de diseño explícita.

Componentes clave: tarjeta de módulo, mapa de ruta, asistente de creación de tema, visor de lección, visor de cuestionario, pantalla de revisión de estructura y estados vacíos con llamada a la acción.

La experiencia de estudio presenta tres pasos visibles: **Aprender → Practicar → Evaluar**. En **Aprender**, organizar el material generado con navegación de subtemas, secciones, puntos clave, ejemplos y jerarquía visual; evitar bloques largos sin estructura. La IA aporta datos, no HTML ni componentes de interfaz: la presentación se implementa con componentes de la app y tokens existentes.

## Accesibilidad y estados

- Contraste AA, foco visible, teclado, etiquetas ARIA y texto alternativo.
- Objetivos táctiles de al menos 44 px.
- Respetar `prefers-reduced-motion`.
- Cada pantalla contempla carga (skeleton), vacío y error; generación muestra progreso y permite cancelar.
- Textos de interfaz en archivos de mensajes con `next-intl`, no hardcodeados en componentes.

## Criterios de aceptación

- Flujos clave utilizables en móvil, teclado y temas claro/oscuro.
- Componentes usan tokens compartidos y estados de carga/vacío/error diseñados.
- El material de estudio se entiende visualmente por secciones y subtemas, sin depender de HTML producido por IA.
- El progreso entre Aprender, Practicar y Evaluar queda visible y es navegable con teclado y tecnologías de asistencia.
- Animación respeta movimiento reducido y controles conservan foco visible.

## Hitos y dependencias

- **M0:** tokens y layout base.
- **Transversal:** se aplica a M1–M11 y M13; el pulido de accesibilidad se completa en M6.
- Stack y documentación vigentes según §§8 y 10 del spec general.
