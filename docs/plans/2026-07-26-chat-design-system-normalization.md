# Plan: normalizacion del chat con el sistema de diseno

Fecha: 2026-07-26

Alcance: chat principal, mensajes, contenido legal en Markdown, compositor, accesos rapidos, estados de carga y su integracion responsive con `AppShell`.

Registro: producto.

## 1. Objetivo

Convertir el chat en una superficie de lectura y captura consistente con `PRODUCT.md` y `DESIGN.md`: calmada, legible, trazable y util en desktop y mobile. La correccion debe ocurrir en tokens y primitives compartidos antes que en clases aisladas.

Escena de uso que gobierna la direccion: una persona revisa durante el dia una consulta laboral potencialmente sensible, en una laptop o telefono, y necesita leer con calma, distinguir quien dijo cada cosa y encontrar la siguiente accion sin que la interfaz compita con el contenido.

Estrategia visual: tema claro y color restringido. Neutrales tintados hacia azul, azul de marca solo para acciones, seleccion y mensaje propio; sin negro o blanco puros, blur decorativo ni sombras dominantes.

## 2. Diagnostico ejecutivo

La captura confirma un problema sistemico, no un defecto aislado de una burbuja. La conversacion usa un lienzo de hasta `max-w-5xl`, el asistente ocupa hasta 85% y el Markdown elimina cualquier limite con `max-w-none`. Esto produce una placa gris de casi todo el ancho, lineas legales excesivamente largas y un compositor visualmente mas pesado que la conversacion.

Al mismo tiempo, la implementacion no consume el sistema documentado: `DESIGN.md` prescribe Nunito Sans, neutrales tintados y azul primario, pero `globals.css` redefine `--font-sans` como Geist y usa blanco, negro y grises sin chroma. El resultado visible pertenece a otro lenguaje visual.

No hay que escalar todo proporcionalmente. La solucion es establecer una columna de lectura, reducir superficies, normalizar controles y dejar que el contenido legal tenga jerarquia tipografica propia.

## 3. Audit Health Score

| # | Dimension | Puntaje | Hallazgo principal |
|---|---|---:|---|
| 1 | Accesibilidad | 2/4 | El flujo base usa controles nativos, pero el stream no se anuncia y varios objetivos son menores a 44 px. |
| 2 | Rendimiento | 2/4 | El revelado artificial multiplica renders y `Detener` no aborta la solicitud. |
| 3 | Responsive | 2/4 | Existe un viewport controlado, pero faltan la estructura desktop/mobile documentada y protecciones para alturas cortas. |
| 4 | Theming | 1/4 | Hay light/dark, pero los tokens y la fuente contradicen `DESIGN.md`; persisten colores hardcoded. |
| 5 | Anti-patrones | 2/4 | Blur y transparencia son tratamiento por defecto; la respuesta se convierte en una tarjeta sobredimensionada. |
| **Total** |  | **9/20, pobre** | **Requiere normalizacion estructural antes de pulido visual.** |

Total: 10 hallazgos, distribuidos en P0: 0, P1: 5, P2: 5 y P3: 0.

### Veredicto de anti-patrones

No pasa. La combinacion de reticula decorativa, compositor flotante con blur y sombra intensa, pills translucidas y gran bloque gris de respuesta se percibe ensamblada por tendencias, no derivada de las necesidades del producto. No hay texto con degradado, franjas laterales decorativas ni bloques de metrica hero, lo cual debe conservarse.

### Aspectos positivos a preservar

- El chat tiene un solo scroll owner y reserva dinamicamente el alto del compositor en `chat-surface.tsx:68-120`.
- El auto-scroll respeta cuando la persona se aleja del final y ofrece una accion explicita para volver en `chat-surface.tsx:83-150`.
- El mensaje propio ya usa el rol semantico primary y los controles principales son elementos nativos.
- Los botones y textarea compartidos incluyen foco visible; enviar, detener y herramientas tienen nombres accesibles.
- Las herramientas se cargan dinamicamente en `llm-home-view.tsx:34-65`, evitando incluirlas todas en el bundle inicial del chat.
- El avatar principal ya contempla `prefers-reduced-motion`; esa practica debe extenderse a la reticula y al stream.
- Los enlaces Markdown filtran protocolos y agregan `noopener` a destinos externos en `rich-chat-markdown.tsx:6-27`.

## 4. Hallazgos priorizados

### P1. La medida de lectura incumple el sistema

- Ubicacion: `apps/web/components/chat/chat-surface.tsx:198-218` y `apps/web/components/chat/rich-chat-markdown.tsx:62-70`.
- Categoria: responsive, tipografia y accesibilidad cognitiva.
- Evidencia: lista `max-w-5xl`, mensaje del asistente `max-w-[85%]` y prosa `max-w-none`.
- Impacto: las lineas legales pueden superar ampliamente 72ch; aumenta el esfuerzo para seguir renglones y la respuesta domina la pantalla como una placa.
- Estandar: `DESIGN.md`, maximo 72ch para explicacion legal; WCAG 2.2, criterio 1.4.8 como mejora de legibilidad.
- Recomendacion: definir una sola columna conversacional y limitar el contenido textual del asistente a 72ch. La burbuja debe crecer segun contenido hasta ese limite, no segun porcentaje del viewport.
- Comando sugerido: `impeccable layout` y `impeccable typeset`.

### P1. Tokens, fuente y color no corresponden a `DESIGN.md`

- Ubicacion: `apps/web/app/globals.css:9-82`, `99-135` y `160-196`.
- Categoria: theming.
- Evidencia: `--font-sans: Geist`; `--background`, `--foreground` y `--primary` usan blanco/negro o grises sin chroma. No existen las equivalencias documentadas para surface, text, primary strong y danger.
- Impacto: chat, sidebar, formularios y herramientas parten de dos sistemas visuales distintos; los ajustes locales nunca convergen.
- Recomendacion: mapear los tokens documentados al vocabulario shadcn existente, mantener Nunito Sans como sans efectiva y definir equivalentes dark tintados. No introducir una segunda capa de variables si una variable semantica existente puede representar el rol.
- Comando sugerido: `impeccable colorize` y `impeccable typeset`.

### P1. La arquitectura responsive documentada no existe

- Ubicacion: `apps/web/components/chat/llm-home-view.tsx:168-299`.
- Categoria: responsive.
- Evidencia: chat y herramienta son ramas mutuamente excluyentes en todos los breakpoints.
- Impacto: desktop pierde el contexto conversacional al abrir una calculadora; mobile tampoco ofrece la secuencia chat primero, herramienta despues que prescribe `DESIGN.md`.
- Recomendacion: implementar una composicion responsive explicita. Desktop: chat como columna principal y contexto/calculadora como panel secundario cuando una herramienta esta activa. Mobile: una sola columna, chat primero y herramienta a continuacion o mediante navegacion progresiva que preserve el retorno y el contexto. Evitar dos scroll owners.
- Comando sugerido: `impeccable adapt`.

### P1. El stream no tiene contrato accesible y `Detener` no detiene el trabajo

- Ubicacion: `apps/web/components/chat/chat-surface.tsx:115-134` y `apps/web/components/chat/llm-home.tsx:211-333`.
- Categoria: accesibilidad, comportamiento y rendimiento.
- Evidencia: el contenedor solo usa `role="log"`, sin nombre, `aria-live`, `aria-relevant` o `aria-busy`; `onStop` cambia estado visual sin abortar `fetch` ni lectura del stream.
- Impacto: lectores de pantalla no reciben un estado confiable; una respuesta detenida puede continuar, cruzarse con otro envio y consumir recursos.
- Estandar: WCAG 2.2, 4.1.3 Status Messages.
- Recomendacion: definir semantica del log y un status breve para buscando/pensando/generando; usar `AbortController`, bloquear solapamientos y distinguir cancelacion de error.
- Comando sugerido: `impeccable harden`.

### P1. Los objetivos tactiles son inconsistentes

- Ubicacion: `apps/web/components/chat/chat-input-panel.tsx:94-118`, `apps/web/components/chat/chat-surface.tsx:135-150` y `apps/web/components/ui/button.tsx:23-35`.
- Categoria: accesibilidad y consistencia de componentes.
- Evidencia: chips de 32 px, icon buttons de 36 px y scroll-to-bottom de 40 px frente al objetivo interno de 44 px.
- Impacto: menor precision en mobile y una escala de controles que no coincide con herramientas que ya usan 44-48 px.
- Estandar: objetivo del proyecto de 44 px; WCAG 2.2 2.5.8 exige al menos 24 px bajo sus condiciones.
- Recomendacion: crear tamaños semanticos desde `Button` y la primitive de chip: compacto visual con caja tactil minima de 44 px, iconos 16-20 px y gaps uniformes. No resolver cada control por separado.
- Comando sugerido: `impeccable adapt`.

### P2. El compositor pesa mas que el contenido

- Ubicacion: `apps/web/components/chat/chat-input-panel.tsx:86-197` y `apps/web/components/chat/chat-surface.tsx:151-167`.
- Categoria: jerarquia visual y anti-patron.
- Evidencia: `max-w-5xl`, `shadow-xl`, superficie translucida, `backdrop-blur` y gradiente de 40 px; los chips agregan otra fila sobre el campo.
- Impacto: ocupa una fraccion excesiva del viewport y reduce el area util, sobre todo en mobile o con wrap de chips.
- Recomendacion: alinear compositor y columna de lectura; usar superficie opaca, borde de 1 px y elevacion baja. En conversacion activa, mantener un solo acceso principal a herramientas y mover opciones secundarias al menu existente. El gradiente solo debe proteger legibilidad del overlay, no funcionar como decoracion.
- Comando sugerido: `impeccable distill`.

### P2. Mensajes y jerarquia legal no tienen una escala comun

- Ubicacion: `apps/web/components/chat/chat-surface.tsx:203-247`, `apps/web/components/chat/rich-chat-markdown.tsx:29-49` y `apps/web/components/chat/assistant-source.tsx:18-64`.
- Categoria: tipografia y accesibilidad.
- Evidencia: cuerpo a 14 px, headings de Typography sin escala especifica del chat, fuente legal a 11 px y avatar solo en el ultimo mensaje del asistente.
- Impacto: la respuesta larga se ve sobredimensionada por superficie, pero subdimensionada en texto auxiliar; la autoria cambia visualmente al llegar una respuesta nueva.
- Recomendacion: fijar cuerpo legal en 16 px con line-height 1.6 aproximado, metadatos en no menos de 12-13 px con contraste AA y headings con salto minimo de 1.25. Aplicar una regla estable de autoria: avatar por bloque consecutivo o etiqueta accesible, no solo por ser el ultimo mensaje.
- Comando sugerido: `impeccable typeset`.

### P2. El tratamiento de superficie contradice la direccion restringida

- Ubicacion: `apps/web/components/chat/chat-input-panel.tsx:94-126`, `apps/web/components/chat/chat-suggestions.tsx:7-43` y `apps/web/components/ui/message.tsx:54-73`.
- Categoria: theming y anti-patron.
- Evidencia: blur/transparencia recurrentes y asistente sin el borde sutil requerido.
- Impacto: el chat parece una capa flotante sobre un fondo decorativo, no una herramienta civica estable.
- Recomendacion: asistente con surface neutral opaca y borde sutil; usuario con primary azul; acciones secundarias con background o outline simple. Reservar blur para overlays que realmente cubren contenido.
- Comando sugerido: `impeccable quieter`.

### P2. La reticula y el revelado artificial compiten con una tarea de lectura

- Ubicacion: `apps/web/components/country-shell.tsx:39-48`, `apps/web/components/ui/animated-grid-pattern.tsx:74-165` y `apps/web/components/chat/llm-home.tsx:211-219`.
- Categoria: rendimiento y motion.
- Evidencia: 30 celdas animadas de forma continua y revelado de 2-5 caracteres cada 18 ms, con actualizacion y parseo repetidos.
- Impacto: gasto constante de CPU/GPU, mayor latencia percibida y distraccion detras de texto juridico.
- Recomendacion: congelar o retirar la reticula durante una conversacion activa, respetar reduced motion en el patron y renderizar por chunks del proveedor con actualizaciones limitadas por frame o intervalo razonable.
- Comando sugerido: `impeccable optimize`.

### P2. Falta una red de pruebas para el contrato visual del chat

- Ubicacion: `apps/web/package.json` y `apps/web/components/chat/*`.
- Categoria: calidad sistemica.
- Evidencia: no hay pruebas de componentes, accesibilidad, responsive ni regresion visual para chat.
- Impacto: ancho, scroll, foco, estados del compositor y temas pueden volver a divergir sin deteccion.
- Recomendacion: cubrir primitives y recorridos criticos con pruebas automatizadas y una matriz visual pequena.
- Comando sugerido: `impeccable harden`.

## 5. Sistema objetivo

### 5.1 Geometria

- Usar una rejilla comun para mensajes, compositor y estado vacio.
- Limitar el texto del asistente a `max-width: 72ch`; el contenedor puede ser mayor solo para tablas o resultados estructurados.
- Limitar el mensaje del usuario a `min(80%, 42rem)` y mantenerlo ajustado al contenido.
- Mantener una separacion vertical base de 12 px entre mensajes relacionados y 20-24 px al cambiar de autor o bloque.
- Usar padding de burbuja consistente: 12 px vertical y 16 px horizontal en cuerpo; reducir solo para mensajes de una linea si la primitive lo resuelve sin variantes ad hoc.
- Alinear el compositor al ancho conversacional. En desktop no debe ocupar el ancho del lienzo completo.

### 5.2 Tipografia

- Resolver la colision de `--font-sans` para que Nunito Sans sea la fuente efectiva.
- Cuerpo legal: 1rem, altura de linea entre 1.55 y 1.65, maximo 72ch.
- UI y chips: 0.875rem como minimo habitual; metadatos legales no menores a 0.75rem y siempre con contraste AA.
- Titulos Markdown: escala fija con contraste de al menos 1.25 respecto al nivel anterior; margenes variables que agrupen el titulo con su contenido.
- Referencias y formulas: Geist Mono solo cuando la estructura lo justifique, no para copy auxiliar completo.

### 5.3 Color y elevacion

- Mapear la paleta OKLCH de `DESIGN.md` a background, card/surface, foreground, muted, border, primary y destructive.
- Evitar `oklch(0 0 0)` y `oklch(1 0 0)` en ambos temas.
- Mensaje propio: primary azul con contraste AA.
- Mensaje del asistente: surface neutral tintada, borde de 1 px, sin sombra fuerte.
- Compositor: surface opaca, borde de 1 px, una sola sombra baja si necesita separarse del contenido.
- Retirar `backdrop-blur` de pills, mensajes y compositor; conservarlo solo en overlays cuyo contexto lo requiera.

### 5.4 Componentes y estados

- Consolidar `MessageContent` en variantes `user` y `assistant`, incluyendo ancho, color, borde, radio, padding y estilos de prose.
- Consolidar un chip/button compacto con objetivo tactil de 44 px y estados default, hover, focus, active, disabled y selected.
- Mantener foco visible con contraste minimo 3:1 y sin quedar oculto por el compositor fijo.
- Agregar estados del compositor: vacio, listo, enviando, generando, cancelado y error recuperable.
- Mantener una sola accion primaria visible: enviar o detener. Herramientas y nuevo chat son secundarias.

### 5.5 Responsive

- Desktop amplio: conversacion legible y panel de herramienta secundario cuando aplique; ninguna linea de prosa crece con el viewport.
- Tablet: reducir gutters, conservar 72ch y decidir panel apilado antes de comprimir la conversacion.
- Mobile: una columna, objetivos de 44 px, safe-area, chips sin scroll horizontal y composer que no tape foco ni ultimo mensaje.
- Mobile landscape y 200% zoom: el estado vacio debe poder scrollear; no usar `overflow-hidden` si avatar, copy y composer dejan de caber.

## 6. Plan de implementacion

### Fase 1. Corregir la fuente de verdad

1. Mapear `DESIGN.md` a los tokens semanticos reales en `apps/web/app/globals.css` para light y dark.
2. Resolver la fuente sans y retirar colores puros o hardcoded del chat.
3. Agregar una pagina o historia interna de primitives, si ya existe infraestructura equivalente; no crear Storybook solo para esta tarea.

Criterio de salida: chat, botones y herramientas consumen los mismos tokens; Nunito Sans es verificable en computed styles; no hay color hardcoded nuevo.

### Fase 2. Normalizar primitives de conversacion

1. Definir variantes de mensaje en `apps/web/components/ui/message.tsx` o en una primitive especifica del chat si `MessageContent` tiene consumidores incompatibles.
2. Aplicar medida de 72ch y escala tipografica en `rich-chat-markdown.tsx`.
3. Normalizar fuente, contraste y agrupacion de `AssistantSource`.
4. Estabilizar la representacion del autor del asistente.

Criterio de salida: una respuesta de 1, 10 y 50 parrafos mantiene la misma medida de lectura; tablas pueden desbordar dentro de su propio wrapper sin ensanchar la prosa.

### Fase 3. Reducir y alinear el compositor

1. Alinear `ChatInputPanel` a la misma rejilla y ancho de mensajes.
2. Reemplazar blur y `shadow-xl` por superficie, borde y elevacion del sistema.
3. Normalizar chips y botones desde primitives, con caja tactil de 44 px.
4. Simplificar acciones compactas: evitar que cinco pills permanentes reduzcan el viewport en pantallas estrechas.
5. Verificar que el padding inferior medido siga dejando visible el ultimo mensaje.

Criterio de salida: el compositor no domina visualmente, no supera dos niveles de accion y nunca cubre contenido o foco.

### Fase 4. Implementar el contrato responsive

1. Reestructurar `LlmHomeView` para soportar chat + contexto de herramienta en desktop.
2. Definir el orden y retorno de herramienta en mobile sin perder conversacion.
3. Mantener un solo scroll owner por region y habilitar scroll del estado vacio en alturas cortas.
4. Evitar reflow por sidebar o banners durante una conversacion activa.

Criterio de salida: 320, 375, 768, 1024 y 1440 px funcionan sin overflow horizontal; mobile landscape y 200% zoom conservan todas las acciones.

### Fase 5. Accesibilidad y comportamiento del stream

1. Nombrar el log conversacional y definir anuncios que no lean cada token.
2. Marcar estados buscando/pensando/generando con un status localizado y `aria-busy` cuando corresponda.
3. Implementar cancelacion real con `AbortController` y prevenir solicitudes concurrentes.
4. Verificar focus order, focus visible, focus no oculto y retorno de foco.
5. Hacer que Enter respete composicion IME antes de enviar.

Criterio de salida: teclado y lector de pantalla pueden enviar, detener, reconocer una respuesta nueva y continuar; detener evita cualquier mutacion posterior del stream cancelado.

### Fase 6. Rendimiento y movimiento

1. Eliminar el revelado caracter por caracter o agrupar actualizaciones.
2. Pausar la reticula al iniciar conversacion y agregar reduced-motion al patron.
3. Medir renders de una respuesta larga antes y despues.
4. Conservar carga dinamica de herramientas.

Criterio de salida: el numero de renders no escala por cada 2-5 caracteres; no hay animacion decorativa continua detras de una respuesta activa.

### Fase 7. Pruebas y pulido

1. Agregar pruebas de variantes de mensaje, estados del compositor y cancelacion.
2. Agregar axe o equivalente para chat vacio, generando, completo y error.
3. Agregar pruebas responsive o capturas de regresion para mobile, tablet y desktop.
4. Ejecutar `pnpm lint`, `pnpm typecheck` y `bun test apps packages`.
5. Ejecutar `impeccable polish` solo despues de cerrar P1 y P2.

Criterio de salida: cero violaciones axe de impacto serious/critical; pruebas tecnicas pasan; capturas aprobadas en ambos temas y cinco anchos objetivo.

## 7. Matriz minima de validacion visual

| Estado | Mobile | Tablet | Desktop |
|---|---|---|---|
| Chat vacio | 320x568 y 390x844 | 768x1024 | 1440x900 |
| Pregunta de una linea | 390x844 | 768x1024 | 1440x900 |
| Respuesta legal larga | 390x844 | 768x1024 | 1440x900 |
| Lista, heading, enlace y tabla | 390x844 | 768x1024 | 1440x900 |
| Generando y detener | 390x844 | 768x1024 | 1440x900 |
| Error recuperable | 390x844 | 768x1024 | 1440x900 |
| Herramienta activa con contexto | 390x844 | 768x1024 | 1440x900 |
| Zoom 200% | viewport CSS equivalente | viewport CSS equivalente | viewport CSS equivalente |

Validar cada estado en light, dark y `prefers-reduced-motion: reduce`.

## 8. Criterios globales de aceptacion

1. Ninguna prosa del asistente supera 72ch, salvo tablas y bloques estructurados con scroll local.
2. Mensajes, compositor y estado vacio comparten rejilla, tipografia, radios y tokens.
3. La respuesta del asistente deja de verse como una tarjeta gris de ancho casi completo.
4. El usuario usa primary azul; el asistente usa surface neutral tintada con borde sutil.
5. No hay negro/blanco puros ni blur decorativo en la superficie del chat.
6. Todos los controles principales y tactiles tienen objetivo de al menos 44x44 px.
7. El chat funciona a 320 px, mobile landscape y 200% zoom sin perdida de contenido o acciones.
8. El lector de pantalla recibe estados utiles sin anunciar cada token del stream.
9. `Detener` aborta realmente la solicitud y no permite streams solapados.
10. Desktop conserva chat y contexto de calculo; mobile preserva una secuencia clara y reversible.
11. La reticula no anima detras de una conversacion activa y reduced motion se respeta en todo el chat.
12. Lint, typecheck, pruebas y auditoria automatizada de accesibilidad pasan.

## 9. Fuera de alcance

- Cambiar formulas, corpus legal o logica deterministica.
- Rediseno de PDFs.
- Rediseno completo de sidebar, header o paginas SEO, salvo ajustes necesarios para evitar reflow o cumplir el layout del chat.
- Crear un sistema de diseno paralelo al de shadcn existente.

## 10. Orden recomendado de comandos

1. **P1 `impeccable colorize` + `impeccable typeset`**: alinear tokens y fuente antes de tocar componentes.
2. **P1 `impeccable layout`**: normalizar medida, rejilla, mensajes y compositor.
3. **P1 `impeccable adapt`**: implementar estructura desktop/mobile y objetivos tactiles.
4. **P1 `impeccable harden`**: stream accesible, cancelacion real, errores y pruebas.
5. **P2 `impeccable optimize`**: reducir renders y animacion continua.
6. **P2 `impeccable quieter`**: retirar blur, sombras y peso visual residual.
7. **P2 `impeccable polish`**: revision final de consistencia y regresion.

Repetir `impeccable audit` al terminar para comparar el puntaje y confirmar el cierre de hallazgos.
