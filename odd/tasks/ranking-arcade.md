# Ranking local top 5 en el arcade (todos los juegos menos Elige Verde)

Objetivo: al terminar cada partida de Recicla Match, Cierra el Grifo, Reto Verde y Ruta Verde, el jugador puede registrar tres letras para quedar en un ranking local de los 5 mejores; hay un ranking por juego y por nivel/pack cuando el juego tiene niveles. Rama: `feat/ranking-arcade` (base `fee130c`). Entrega: commits por unidad de trabajo en la rama; push a `main` solo con OK del usuario. Runner: sin test runner; verificación con `node --check`, prueba Node del módulo con localStorage simulado, HTTP local y navegador real (Playwright + Chrome).

## Specs

- S1. Registro de 3 letras al final: "al final de cada juego (Excepto Elige Verde) el jugador pueda registrar tres letras para quedar registrado en el ranking". Al terminar una partida o nivel de Recicla Match, Cierra el Grifo, Reto Verde y Ruta Verde se muestra el ranking del tablero y, si la marca entra en el top 5, un formulario para escribir exactamente 3 letras (A-Z y Ñ, normalizadas a mayúsculas) y guardarlas; el jugador también puede descartarlo con "Ahora no". Elige Verde no se modifica.
- S2. Almacenamiento individual y top 5: "El ranking se guarda individualmente para cada juego o para cada nivel si el juego tiene niveles. Tan solo se guarda un ranking de los 5 mejores." Prefijo `dakara-ranking-v1:` + tablero: `recicla-match:n1`..`n4`, `cierra-el-grifo`, `reto-verde:<pack.id>` (los 9 packs cuentan como niveles; supuesto), `ruta-verde`. Cada tablero guarda como máximo 5 entradas `{initials, data}` ordenadas de mejor a peor.
- S3. Criterios por juego: Recicla Match por nivel con intentos asc y tiempo asc; Cierra el Grifo con tiempo desc y grifos cerrados desc; Reto Verde por pack con aciertos desc (empates después de los existentes); Ruta Verde con metros desc y semillas desc. Una marca entra si su posición de inserción estable es menor que 5; con el tablero lleno debe superar estrictamente la 5.ª.
- S4. Interfaz: bloque `.ranking` en el panel final con título, lista de 5 filas (vacías con guiones), fila provisional mientras se escriben las letras, formulario validado, mensaje de estado y fila nueva resaltada; estilos coherentes en tema claro y oscuro; panel con scroll si no cabe; input de 3 caracteres con tamaño de letra >= 16 px.
- S5. Integración: módulo compartido `assets/js/ranking.js` (`window.DAKARA_RANKING`) cargado antes de los juegos y con reintento si llega vacío; contenedores en los paneles finales de `juegos.html`; sin cambios de comportamiento existente (récords, botones, foco, teclado).
- S6. Caché: `?v=20261217v` en `ranking.js`, `arcade.css`, `arcade.js`, `grifos.js`, `reto-verde.js`, `ruta-verde.js` y en las referencias a `juegos.html` y `arcade.css` de los 10 HTML.

## Tasks

- T1. Documento de tareas y espejo en Engram — inline — hecho.
- T2. Módulo compartido `assets/js/ranking.js` y prueba Node con localStorage simulado (S1-S3) — inline — hecho. Evidencia: primera prueba en rojo (módulo inexistente), después `node --check` OK y 29/29 comprobaciones en verde (normalización de letras, top 5, desempates, aislamiento por tablero, persistencia, datos corruptos y localStorage bloqueado).
- T3. Integración en los 4 juegos, contenedores HTML, estilos y versiones (S4-S6) — inline — pendiente.
- T4. Verificación integral en navegador real y cierre (S1-S6) — inline — pendiente.

## Log

- L1. Usuario: "Quiero que al final de cada juego (Excepto Elige Verde) el jugador pueda registrar tres letras para quedar registrado en el ranking. El ranking se guarda individualmente para cada juego o para cada nivel si el juego tiene niveles. Tan solo se guarda un ranking de los 5 mejores."
- L2. Supuesto: en Reto Verde cada pack (Agenda 2030, Agua y energía, Consumo y residuos, Clima y naturaleza, Personas y sociedad, Salud y bienestar, Ciudades sostenibles, Menos desigualdad, Paz y alianzas) es un nivel, igual que su récord actual por pack.
- L3. Decisión: el formulario de 3 letras solo se ofrece cuando la marca entra en el top 5 del tablero; si no entra, se muestra el ranking y un aviso. Las claves son independientes de los récords existentes (`dakara-*-best-*`), que no cambian.
- L4. Módulo `assets/js/ranking.js`: API `DAKARA_RANKING` (`cleanLetters`, `read`, `wouldQualify`, `saveEntry`, `mount`), claves `dakara-ranking-v1:<tablero>`, entradas `{initials, data}`. En la lectura se exigen iniciales de exactamente 3 letras (A-Z/Ñ) y campos numéricos finitos. Prueba Node en `ranking-unit.js` (fuera del repo): RED inicial y GREEN 29/29.
