# M12 — Sistema de diseño visual y experiencia de usuario

**Estado:** especificación única y transversal.
**Aplicación:** todos los módulos de Rumbo, desde M1 hasta M13.
**Fuente detallada:** este documento define la dirección visual, la estructura de navegación, los componentes y los criterios de aceptación de la interfaz. Las reglas generales de seguridad, arquitectura y validación siguen en `AGENTS.md` y `PROJECT_SPEC.md`.

## 1. Objetivo de diseño

Rumbo debe sentirse como un espacio de estudio personal: moderno, claro, calmado y con suficiente personalidad para resultar llamativo sin competir con el contenido.

La interfaz debe cumplir simultáneamente estas cualidades:

- **Intuitiva:** el usuario entiende qué puede hacer, dónde está y cuál es el siguiente paso.
- **Minimalista:** cada pantalla prioriza una acción principal y elimina ruido visual.
- **Llamativa con moderación:** color, profundidad sutil e ilustraciones puntuales aportan identidad sin saturar.
- **Cómoda para la vista:** superficies suaves, contraste accesible, densidad controlada y ausencia de animaciones agresivas.
- **Orientada al progreso:** el avance del estudio siempre es visible y comprensible.
- **Mobile-first:** el flujo funciona primero en pantallas pequeñas y escala a escritorio.

## 2. Principios obligatorios

1. Una acción principal clara por pantalla.
2. El contenido de estudio tiene prioridad visual sobre la decoración.
3. La navegación principal vive en un sidebar en escritorio y en un drawer/sidebar colapsable en móvil.
4. El usuario siempre puede identificar su ubicación, su progreso y la acción siguiente.
5. La profundidad se construye con capas, bordes y sombras suaves; no con exceso de gradientes ni efectos luminosos.
6. Los estados de carga, vacío, error y éxito forman parte del diseño, no son excepciones posteriores.
7. El color comunica jerarquía y estado; nunca se usa como único indicador.
8. La interfaz respeta `prefers-reduced-motion` y permite estudiar sin movimiento innecesario.
9. Los componentes se construyen con tokens; no se permiten colores, radios, sombras o espaciados arbitrarios en las pantallas.
10. Los textos de interfaz viven en mensajes de `next-intl`, no como strings sueltos en componentes.

## 3. Dirección visual

### 3.1 Personalidad

La personalidad visual combina una base neutra y tranquila con acentos índigo/violeta y ámbar. El resultado debe parecer una herramienta de estudio premium, no una aplicación infantil ni un panel corporativo frío.

### 3.2 Composición

- Fondos amplios y de baja saturación.
- Tarjetas con agrupación clara, no una cuadrícula de cajas idénticas sin jerarquía.
- Títulos breves y grandes; textos secundarios contenidos en una escala menor.
- Espacio vertical generoso entre bloques de contenido.
- Una superficie elevada solo cuando ayude a separar contenido o indicar interacción.
- Iconos lineales consistentes, acompañados de texto cuando la acción no sea obvia.

### 3.3 Qué evitar

- Fondos completamente blancos o negros como única superficie.
- Saturar una pantalla con tarjetas, badges, gradientes o colores de estado.
- Sombras oscuras o muy extendidas.
- Texto gris con contraste insuficiente.
- Animaciones permanentes, parpadeos, desplazamientos bruscos o autoplay visual.
- Sidebar que oculte el contenido principal en móvil.
- Iconos sin etiqueta para acciones críticas.

## 4. Sistema de tokens

Los tokens se declaran en `packages/ui` y son la única fuente de valores visuales. Las pantallas consumen tokens semánticos, no valores hexadecimales directos.

### 4.1 Colores

| Token semántico | Claro | Oscuro | Uso |
|---|---|---|---|
| `background` | `#F7F8FC` | `#11131A` | Fondo general |
| `surface` | `#FFFFFF` | `#191C25` | Tarjetas y paneles |
| `surface-muted` | `#EEF0F7` | `#222632` | Sidebar, controles secundarios |
| `border` | `#DDE1EC` | `#303746` | Separadores y contornos |
| `text` | `#1B1E2B` | `#F4F5F8` | Texto principal |
| `text-muted` | `#626A7D` | `#AEB5C5` | Texto secundario |
| `primary` | `#5B5BD6` | `#8585F2` | Acción principal y navegación activa |
| `primary-strong` | `#4545B8` | `#A3A3FF` | Hover, foco y énfasis |
| `accent` | `#E7A93B` | `#F2BF5A` | Logros, progreso destacado y llamadas secundarias |
| `success` | `#23875B` | `#58C995` | Correcto/completado |
| `danger` | `#C24152` | `#F17888` | Error o acción destructiva |
| `warning` | `#A86C16` | `#F1C26B` | Advertencia |
| `info` | `#26739B` | `#6EC4ED` | Información |

Los colores semánticos deben alcanzar contraste AA en texto normal y controles. El color no puede ser el único medio para distinguir estados: se acompaña con icono, texto, forma o patrón.

### 4.2 Tipografía

- UI: `Inter` o `Geist Sans`.
- Código y datos técnicos: `JetBrains Mono` o `Geist Mono`.
- Escala base: `12`, `14`, `16`, `18`, `20`, `24`, `30`, `36` px.
- Texto normal: altura de línea entre `1.45` y `1.6`.
- Títulos: peso 600 o 700; evitar pesos 800 o superiores.
- No usar más de tres tamaños tipográficos principales en una pantalla.

### 4.3 Espaciado y forma

- Escala basada en múltiplos de `4 px`.
- Radios: `8 px` para controles, `12 px` para tarjetas, `16 px` para paneles destacados.
- Tamaño táctil mínimo: `44 × 44 px`.
- Bordes de `1 px` en superficies interactivas o con separación necesaria.
- Sombras: solo niveles `subtle`, `raised` y `overlay`, siempre suaves y con poca opacidad.

### 4.4 Movimiento

- Transiciones normales: `150–200 ms`.
- Apertura de paneles y drawer: máximo `250 ms`.
- Curva: ease-out para entrada y ease-in-out para cambios de estado.
- No animar continuamente el progreso ni los elementos de lectura.
- Con `prefers-reduced-motion: reduce`, eliminar desplazamientos y reducir las transiciones a cambios instantáneos o mínimos.

## 5. Layout general y sidebar

### 5.1 Escritorio

El layout autenticado tiene tres zonas:

1. **Sidebar fijo:** navegación principal, identidad de Rumbo, estado del perfil y acceso a ajustes.
2. **Barra superior contextual:** título de la pantalla, breadcrumbs cuando aporten contexto y acciones secundarias.
3. **Contenido principal:** área centrada con ancho máximo para lectura y ancho flexible para dashboards.

Especificación del sidebar:

- Ancho expandido: `248–280 px`.
- Ancho colapsado: `72 px`.
- Permanece visible en escritorio y no desplaza el contenido fuera del viewport.
- Puede alternar entre expandido y colapsado sin perder el estado de navegación.
- Incluye marca, navegación, separador, acceso a perfil/ajustes y estado de sesión.
- El elemento activo usa fondo de `primary` de baja intensidad, indicador lateral y etiqueta accesible.
- El modo colapsado mantiene tooltips accesibles y no se usa para acciones críticas sin texto alternativo.

Navegación principal autenticada:

- Inicio/Dashboard.
- Mis módulos.
- Progreso.
- Perfil de aprendizaje.
- Keys de IA.
- Ajustes.
- Administración, solo cuando el servidor confirme rol `admin`.

### 5.2 Móvil

- El sidebar se convierte en un drawer lateral controlado por botón.
- El drawer incluye overlay, foco atrapado, cierre con `Escape` y cierre al seleccionar una ruta.
- El contenido nunca queda horizontalmente desplazado por el drawer.
- El botón de apertura permanece en la barra superior y tiene etiqueta accesible.
- La acción principal de la pantalla permanece visible sin abrir el menú.

### 5.3 Breakpoints

- Móvil: `< 768 px`.
- Tablet: `768–1023 px`.
- Escritorio: `≥ 1024 px`.
- El comportamiento se define por necesidades del contenido, no por dispositivos concretos.

## 6. Componentes base

Todos los componentes deben tener estados normal, hover, focus-visible, disabled, loading y error cuando aplique.

- `Button`: variantes primary, secondary, ghost, danger y icon; una sola primary dominante por pantalla.
- `Input`, `Textarea`, `Select`: label visible, ayuda contextual, error asociado y estado disabled.
- `Card`: superficie, borde, título, metadatos y acción opcional; evitar tarjetas anidadas sin necesidad.
- `Badge`: estado breve, nunca reemplaza una explicación importante.
- `Progress`: barra acompañada por porcentaje o texto comprensible.
- `Skeleton`: misma geometría aproximada del contenido final.
- `Modal` y `Drawer`: foco gestionado, cierre accesible y prevención de acciones accidentales.
- `Toast`: feedback breve que no sustituye errores persistentes del formulario.
- `EmptyState`: explicación, ilustración discreta y una acción principal.
- `ErrorState`: mensaje útil, causa general y acción de recuperación.

## 7. Pantallas y patrones de Rumbo

### Dashboard

- Saludo breve y contexto del usuario.
- Bloque principal “Continuar donde me quedé”.
- Módulos como tarjetas con título, objetivo, progreso y acción `Continuar`.
- Resumen de avance sin convertir la pantalla en un panel de métricas.

### Módulo y mapa de ruta

- Jerarquía visual entre módulo, tema general y subtema.
- Estados bloqueado, disponible, en progreso y completado con icono + texto + color.
- El mapa puede desplazarse en móvil sin perder el encabezado del módulo.

### Aprender → Practicar → Evaluar

- Paso actual siempre visible en un stepper o navegación segmentada.
- El contenido de lectura usa ancho cómodo, párrafos cortos, listas y bloques destacados.
- La IA entrega datos estructurados; el frontend compone la interfaz y nunca renderiza HTML de interfaz generado por IA.
- La respuesta correcta, incorrecta o pendiente se comunica con texto, icono y color.

### Onboarding

- Indicador de pasos y posibilidad de volver a un paso anterior sin perder datos válidos.
- Una tarea principal por pantalla.
- Opción “Explorar sin IA” visible, explicando claramente qué funciones quedan limitadas.
- Errores de validación junto al campo y resumen accesible cuando haya varios.

### Generación con IA

- Estado de progreso comprensible, sin prometer tiempos exactos.
- Acción para cancelar cuando la operación lo permita.
- Error recuperable con opción de reintentar.
- Nunca mostrar keys, prompts completos ni detalles sensibles.

## 8. Accesibilidad y confort visual

- Cumplir WCAG 2.2 AA como objetivo del sistema.
- Navegación completa por teclado y orden de foco lógico.
- `:focus-visible` claramente visible en todos los controles.
- Labels y mensajes de error asociados semánticamente a sus campos.
- `aria-current` para la ruta activa y landmarks para sidebar, header y contenido.
- No depender solo de hover; toda información relevante debe estar disponible con teclado y táctil.
- Mantener líneas de lectura entre `55` y `80` caracteres cuando el contenido sea textual.
- Evitar bloques largos sin subtítulos, listas o pausas visuales.
- Permitir modo claro y oscuro, respetando la preferencia del sistema como valor inicial.
- No usar blanco puro sobre negro puro para lectura prolongada.

## 9. Validación visual

Cada pantalla nueva debe verificarse en:

- móvil estrecho, móvil ancho, tablet y escritorio;
- modo claro y oscuro;
- navegación solo con teclado;
- zoom del navegador al 200 %;
- `prefers-reduced-motion` activado;
- estados loading, vacío, error, disabled y éxito;
- contenido largo y nombres de usuario/títulos extensos.

## 10. Criterios de aceptación

- El layout autenticado tiene sidebar funcional en escritorio y drawer accesible en móvil.
- El usuario identifica la ruta activa, su progreso y la acción principal sin explicación externa.
- Las pantallas no presentan scroll horizontal en móvil.
- Los tokens visuales están centralizados y no hay valores de color o espaciado arbitrarios en componentes.
- Modo claro y oscuro mantienen jerarquía, legibilidad y contraste AA.
- Los estados de carga, vacío, error y éxito están definidos en cada flujo visible.
- El foco de teclado es visible y el sidebar/drawer puede operarse sin ratón.
- La interfaz respeta `prefers-reduced-motion`.
- Las pantallas de estudio priorizan legibilidad y no cansan visualmente durante sesiones largas.
- Los textos de UI se resuelven desde `next-intl` y no se hardcodean en componentes.

## 11. Dependencias y aplicación transversal

M12 es transversal y se aplica durante todos los módulos. No bloquea el desarrollo funcional de M1, pero cada pantalla nueva debe cumplir los tokens, layout, accesibilidad y estados definidos aquí.

La implementación de componentes compartidos pertenece a `packages/ui`. La composición de pantallas pertenece a `apps/web`; la lógica de negocio no se traslada a componentes visuales.
