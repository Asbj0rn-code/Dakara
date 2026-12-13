/* DAKARA Entertainment — Arcade web: hub y juego de cartas "Recicla Match" */
(function () {
  "use strict";

  var board = document.querySelector("[data-board]");
  if (!board) return;

  /* ---------------------------------------------------------------------
     Iconos
     --------------------------------------------------------------------- */

  var BOTTLE =
    '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M19 5h10"/><path d="M21 5v6c0 3-5 4.5-5 9v20a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4V20c0-4.5-5-6-5-9V5"/>' +
    '<path d="M16 28h16"/></svg>';

  var CAN =
    '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<rect x="15" y="8" width="18" height="32" rx="4"/><path d="M15 15h18"/><path d="M15 33h18"/>' +
    '<path d="M20 21h8"/><path d="M20 27h8"/></svg>';

  var CUP =
    '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M16 12h16l-2 26a3 3 0 0 1-3 2.8h-6a3 3 0 0 1-3-2.8Z"/><path d="M14 12h20"/>' +
    '<path d="M18 20h12"/></svg>';

  var PAPER =
    '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<rect x="9" y="11" width="30" height="26" rx="3"/><path d="M15 18h12"/><path d="M15 24h18"/><path d="M15 30h10"/></svg>';

  var BOX =
    '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M24 8l13 6.5v19L24 40 11 33.5v-19Z"/><path d="M11 14.5L24 21l13-6.5"/><path d="M24 21v19"/></svg>';

  var JAR =
    '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<rect x="14" y="9" width="20" height="8" rx="2"/><path d="M16 17h16v20a5 5 0 0 1-5 5h-6a5 5 0 0 1-5-5Z"/>' +
    '<path d="M16 27h16"/></svg>';

  var APPLE =
    '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M24 15c-6-4-14 0-14 9s7 15 14 15 14-6 14-15-8-13-14-9Z"/><path d="M24 15V8"/>' +
    '<path d="M24 8c4-2 7-1 8 1-2 2-5 2-8 0Z"/></svg>';

  var BATTERY =
    '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<rect x="12" y="16" width="24" height="21" rx="3"/><path d="M19 16v-3h10v3"/>' +
    '<path d="M28 21l-6 8h5l-1 6 6-8h-5l1-6Z"/></svg>';

  var BULB =
    '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M24 6a12 12 0 0 1 7 21.7V31H17v-3.3A12 12 0 0 1 24 6Z"/>' +
    '<path d="M19 36h10"/><path d="M21 41h6"/></svg>';

  var BIN =
    '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M11 15h26l-2.4 22.2a4 4 0 0 1-4 3.6h-13.2a4 4 0 0 1-4-3.6Z"/><path d="M8 15h32"/>' +
    '<path d="M20 15V10a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3v5"/><path d="M20 22v11"/><path d="M28 22v11"/></svg>';

  /* ---------------------------------------------------------------------
     Datos: destinos, residuos y niveles
     --------------------------------------------------------------------- */

  var STREAMS = {
    amarillo: { label: "Amarillo", stream: "Envases ligeros", color: "#ffd84d" },
    azul: { label: "Azul", stream: "Papel y cartón", color: "#8fb6ff" },
    verde: { label: "Verde", stream: "Envases de vidrio", color: "#86dfa2" },
    marron: { name: "Marrón", stream: "Residuos orgánicos", color: "#d9a86c" },
    especiales: { label: "Punto limpio", stream: "Especiales y peligrosos", color: "#b9a6ff" }
  };

  var RESIDUES = {
    botella: { name: "Botella de plástico", sub: "Envase PET", stream: "amarillo", icon: BOTTLE },
    lata: { name: "Lata de refresco", sub: "Aluminio", stream: "amarillo", icon: CAN },
    yogur: { name: "Vaso de yogur", sub: "Plástico", stream: "amarillo", icon: CUP },
    periodico: { name: "Periódico", sub: "Papel usado", stream: "azul", icon: PAPER },
    caja: { name: "Caja de cartón", sub: "Cartón", stream: "azul", icon: BOX },
    frasco: { name: "Frasco de vidrio", sub: "Vidrio", stream: "verde", icon: JAR },
    restos: { name: "Restos de comida", sub: "Orgánico", stream: "marron", icon: APPLE },
    pila: { name: "Pila usada", sub: "Residuo especial", stream: "especiales", icon: BATTERY },
    bombilla: { name: "Bombilla fundida", sub: "Residuo especial", stream: "especiales", icon: BULB }
  };

  var LEVELS = [
    { n: 1, residues: ["botella", "periodico", "frasco"], blind: false, colsSm: 2, colsWide: 3 },
    { n: 2, residues: ["botella", "periodico", "frasco", "restos"], blind: false, colsSm: 2, colsWide: 4 },
    {
      n: 3,
      residues: ["botella", "lata", "periodico", "caja", "frasco", "restos"],
      blind: false,
      colsSm: 4,
      colsWide: 4
    },
    {
      n: 4,
      residues: ["botella", "lata", "yogur", "periodico", "caja", "frasco", "restos", "pila", "bombilla"],
      blind: true,
      colsSm: 3,
      colsWide: 6
    }
  ];

  var STORE_KEY = "dakara-recicla-best-v2";

  var el = {
    game: document.querySelector("[data-game]"),
    found: document.querySelector("[data-found]"),
    moves: document.querySelector("[data-moves]"),
    time: document.querySelector("[data-time]"),
    level: document.querySelector("[data-level]"),
    levels: document.querySelector("[data-levels]"),
    status: document.querySelector("[data-status]"),
    win: document.querySelector("[data-win]"),
    winKicker: document.querySelector("[data-win-kicker]"),
    winTitle: document.querySelector("[data-win-title]"),
    winStars: document.querySelector("[data-win-stars]"),
    winMoves: document.querySelector("[data-win-moves]"),
    winTime: document.querySelector("[data-win-time]"),
    winBest: document.querySelector("[data-win-best]"),
    restart: document.querySelector("[data-restart]"),
    again: document.querySelector("[data-play-again]"),
    next: document.querySelector("[data-next-level]"),
    rotate: document.querySelector("[data-rotate]"),
    exitRotate: document.querySelector("[data-exit-rotate]"),
    fullscreen: document.querySelector("[data-fullscreen]"),
    fullscreenLabel: document.querySelector("[data-fullscreen-label]")
  };

  var state = {
    levelIndex: 0,
    first: null,
    second: null,
    locked: false,
    moves: 0,
    found: 0,
    startedAt: 0,
    timer: 0,
    won: false,
    gate: false
  };

  function level() {
    return LEVELS[state.levelIndex];
  }

  /* ---------------------------------------------------------------------
     Utilidades
     --------------------------------------------------------------------- */

  function shuffle(list) {
    var i, j, tmp;
    for (i = list.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  function pad(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function formatTime(seconds) {
    var total = Math.max(0, Math.floor(seconds));
    return Math.floor(total / 60) + ":" + pad(total % 60);
  }

  function announce(text) {
    if (el.status) el.status.textContent = text;
  }

  function vibrate(ms) {
    if (navigator.vibrate) navigator.vibrate(ms);
  }

  function syncInert() {
    board.inert = state.won || state.gate;
  }

  function readBest() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      var data = raw ? JSON.parse(raw) : null;
      return data && typeof data === "object" ? data : {};
    } catch (error) {
      return {};
    }
  }

  function saveBest(levelNumber, moves, seconds) {
    var all = readBest();
    var key = String(levelNumber);
    var current = all[key];
    if (current && (current.moves < moves || (current.moves === moves && current.seconds <= seconds))) {
      return current;
    }
    all[key] = { moves: moves, seconds: seconds };
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(all));
    } catch (error) {}
    return all[key];
  }

  /* ---------------------------------------------------------------------
     Tablero
     --------------------------------------------------------------------- */

  function buildDeck(lv) {
    var cards = [];
    lv.residues.forEach(function (key) {
      cards.push({ kind: "residue", stream: RESIDUES[key].stream, residue: key });
      cards.push({ kind: "bin", stream: RESIDUES[key].stream });
    });
    return shuffle(cards);
  }

  function residueMarkup(residue) {
    return (
      '<span class="flip__tag">Residuo</span>' +
      '<span class="flip__art">' +
      residue.icon +
      "</span>" +
      '<span class="flip__name">' +
      residue.name +
      "</span>" +
      '<span class="flip__sub">' +
      residue.sub +
      "</span>"
    );
  }

  function binMarkup(streamKey, blind) {
    var stream = STREAMS[streamKey];
    return (
      '<span class="flip__bin-bar"><span>Contenedor</span><span>' + (blind ? "?" : "") + "</span></span>" +
      '<span class="flip__art">' +
      BIN +
      "</span>" +
      '<span class="flip__name">' +
      stream.label +
      "</span>" +
      (blind ? "" : '<span class="flip__sub">' + stream.stream + "</span>")
    );
  }

  function render(deck, lv) {
    board.innerHTML = "";
    deck.forEach(function (card, index) {
      var button = document.createElement("button");
      var stream = STREAMS[card.stream];
      button.type = "button";
      button.className = "flip" + (card.kind === "bin" && lv.blind ? " is-blind" : "");
      button.setAttribute("data-card", String(index));
      button.setAttribute("data-stream", card.stream);
      button.setAttribute("data-kind", card.kind);
      button.setAttribute(
        "data-name",
        card.kind === "bin"
          ? "Contenedor " + stream.label + (lv.blind ? "" : ", " + stream.stream)
          : RESIDUES[card.residue].name
      );
      button.setAttribute("aria-label", "Carta " + (index + 1) + ", boca abajo");
      button.style.setProperty("--bin", stream.color);
      button.innerHTML =
        '<span class="flip__inner">' +
        '<span class="flip__face flip__face--back">' +
        '<span class="flip__back-mark">DAKARA</span>' +
        '<span class="flip__back-q">?</span>' +
        "</span>" +
        '<span class="flip__face flip__face--front ' +
        (card.kind === "bin" ? "flip__face--bin" : "flip__face--residue") +
        '">' +
        (card.kind === "bin" ? binMarkup(card.stream, lv.blind) : residueMarkup(RESIDUES[card.residue])) +
        "</span>" +
        "</span>";
      board.appendChild(button);
    });
  }

  function shapeBoard(lv) {
    var total = lv.residues.length * 2;
    var gap = 14;
    var maxSm = Math.min(980, lv.colsSm * 210 + (lv.colsSm - 1) * gap);
    var maxWide = Math.min(1500, lv.colsWide * 210 + (lv.colsWide - 1) * gap);
    board.style.setProperty("--cols-sm", String(lv.colsSm));
    board.style.setProperty("--cols-wide", String(lv.colsWide));
    board.style.setProperty("--rows-sm", String(Math.ceil(total / lv.colsSm)));
    board.style.setProperty("--rows-wide", String(Math.ceil(total / lv.colsWide)));
    board.style.setProperty("--board-max", maxSm + "px");
    board.style.setProperty("--board-max-wide", maxWide + "px");
  }

  function gridSpec(lv) {
    var landscape = window.innerWidth >= window.innerHeight;
    var cols = landscape ? lv.colsWide : lv.colsSm;
    return { cols: cols, rows: Math.ceil((lv.residues.length * 2) / cols) };
  }

  /* En pantalla completa el tablero se dimensiona para que entren todas las
     filas sin recortes, manteniendo la proporción vertical de las cartas. */
  function sizeBoard() {
    var active = !!nativeFullscreen() || inImmersive();
    if (!active) {
      board.style.removeProperty("width");
      board.style.removeProperty("height");
      return;
    }
    var host = board.parentElement;
    if (!host) return;
    var hostStyle = getComputedStyle(host);
    var gap = parseFloat(getComputedStyle(board).columnGap) || 14;
    var availW = host.clientWidth - parseFloat(hostStyle.paddingLeft) - parseFloat(hostStyle.paddingRight);
    var availH = host.clientHeight - parseFloat(hostStyle.paddingTop) - parseFloat(hostStyle.paddingBottom);
    if (availW <= 0 || availH <= 0) return;
    var spec = gridSpec(level());
    var widthByHeight =
      ((availH - (spec.rows - 1) * gap) / spec.rows) * 0.75 * spec.cols + (spec.cols - 1) * gap;
    var width = Math.max(120, Math.min(availW, widthByHeight));
    var height =
      ((width - (spec.cols - 1) * gap) / spec.cols) * (4 / 3) * spec.rows + (spec.rows - 1) * gap;
    board.style.width = Math.floor(width) + "px";
    board.style.height = Math.floor(height) + "px";
  }

  /* ---------------------------------------------------------------------
     Marcador y niveles
     --------------------------------------------------------------------- */

  function paintStats() {
    var lv = level();
    if (el.found) el.found.textContent = state.found + "/" + lv.residues.length;
    if (el.moves) el.moves.textContent = String(state.moves);
    if (el.time) el.time.textContent = formatTime(elapsed());
    if (el.level) el.level.textContent = lv.n + "/" + LEVELS.length;
  }

  function paintLevels() {
    if (!el.levels) return;
    Array.prototype.forEach.call(el.levels.querySelectorAll("[data-level-index]"), function (chip) {
      var index = Number(chip.getAttribute("data-level-index"));
      var active = index === state.levelIndex;
      chip.setAttribute("aria-pressed", String(active));
      chip.classList.toggle("is-active", active);
    });
  }

  function buildLevelPicker() {
    if (!el.levels) return;
    el.levels.innerHTML = "";
    LEVELS.forEach(function (lv, index) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "level-chip";
      chip.setAttribute("data-level-index", String(index));
      chip.setAttribute("aria-pressed", "false");
      chip.innerHTML =
        "<b>Nivel " + lv.n + "</b><span>" + lv.residues.length * 2 + " cartas</span>";
      chip.addEventListener("click", function () {
        startLevel(index, true);
      });
      el.levels.appendChild(chip);
    });
  }

  function elapsed() {
    if (!state.startedAt) return 0;
    return (Date.now() - state.startedAt) / 1000;
  }

  function startTimer() {
    if (state.timer) return;
    state.startedAt = Date.now();
    state.timer = window.setInterval(paintStats, 500);
  }

  function stopTimer() {
    if (state.timer) {
      window.clearInterval(state.timer);
      state.timer = 0;
    }
  }

  /* ---------------------------------------------------------------------
     Volteo de cartas
     --------------------------------------------------------------------- */

  function reveal(card) {
    card.classList.add("is-flipped");
    card.setAttribute("aria-label", card.getAttribute("data-name"));
  }

  function hide(card) {
    card.classList.remove("is-flipped");
    card.setAttribute("aria-label", "Carta boca abajo");
  }

  function resetSelection() {
    state.first = null;
    state.second = null;
    state.locked = false;
  }

  function onBoardClick(event) {
    var card = event.target.closest ? event.target.closest("[data-card]") : null;
    if (!card || state.locked || state.won) return;
    if (card.classList.contains("is-flipped") || card.classList.contains("is-matched")) return;

    if (!state.startedAt) {
      startTimer();
      announce("Cronómetro en marcha.");
    }

    reveal(card);

    if (!state.first) {
      state.first = card;
      announce("Has descubierto: " + card.getAttribute("data-name") + ".");
      return;
    }

    state.second = card;
    state.moves += 1;
    state.locked = true;
    paintStats();

    var first = state.first;
    var second = state.second;
    var sameStream = first.getAttribute("data-stream") === second.getAttribute("data-stream");
    var differentKind = first.getAttribute("data-kind") !== second.getAttribute("data-kind");

    if (sameStream && differentKind) {
      window.setTimeout(function () {
        first.classList.add("is-matched");
        second.classList.add("is-matched");
        first.setAttribute("aria-disabled", "true");
        second.setAttribute("aria-disabled", "true");
        state.found += 1;
        paintStats();
        announce("¡Pareja! " + first.getAttribute("data-name") + " y " + second.getAttribute("data-name") + ".");
        vibrate(35);
        resetSelection();
        if (state.found === level().residues.length) finish();
      }, 340);
      return;
    }

    if (sameStream && !differentKind) {
      announce("Dos residuos no forman pareja: busca el contenedor.");
    } else {
      announce("No coinciden. Sigue recordando.");
    }
    window.setTimeout(function () {
      hide(first);
      hide(second);
      resetSelection();
    }, 820);
  }

  /* ---------------------------------------------------------------------
     Fin de nivel
     --------------------------------------------------------------------- */

  function finish() {
    var lv = level();
    var seconds = Math.round(elapsed());
    var moves = state.moves;
    var isLast = state.levelIndex === LEVELS.length - 1;
    stopTimer();
    paintStats();

    state.won = true;

    var stars = moves <= lv.residues.length + 2 ? 3 : moves <= lv.residues.length * 2 ? 2 : 1;
    var best = saveBest(lv.n, moves, seconds);

    if (el.winStars) {
      var mark = "";
      for (var i = 0; i < 3; i++) {
        mark += '<span class="' + (i < stars ? "" : "is-off") + '">★</span>';
      }
      el.winStars.innerHTML = mark;
    }
    if (el.winKicker) el.winKicker.textContent = "Nivel " + lv.n + " de " + LEVELS.length;
    if (el.winTitle) el.winTitle.textContent = isLast ? "Arcade completado" : "Nivel superado";
    if (el.winMoves) el.winMoves.textContent = String(moves);
    if (el.winTime) el.winTime.textContent = formatTime(seconds);
    if (el.winBest) {
      el.winBest.textContent = "Mejor del nivel: " + best.moves + " intentos · " + formatTime(best.seconds);
    }
    if (el.next) {
      el.next.hidden = isLast;
      el.next.textContent = "Nivel " + LEVELS[state.levelIndex + 1 === LEVELS.length ? 0 : state.levelIndex + 1].n;
    }
    if (el.again) {
      el.again.textContent = isLast ? "Jugar de nuevo" : "Repetir nivel";
    }

    if (el.win) {
      el.win.hidden = false;
      syncInert();
      var focusTarget = isLast ? el.again : el.next;
      if (focusTarget) focusTarget.focus();
    }

    announce(
      (isLast ? "¡Arcade completado! " : "") +
        "Nivel " + lv.n + ": " + moves + " intentos en " + formatTime(seconds) + "."
    );
    vibrate([40, 60, 40]);
  }

  /* ---------------------------------------------------------------------
     Arranque de nivel
     --------------------------------------------------------------------- */

  function startLevel(index, focus) {
    var next = Math.max(0, Math.min(LEVELS.length - 1, index));
    state.levelIndex = next;
    var lv = LEVELS[next];

    stopTimer();
    resetSelection();
    state.moves = 0;
    state.found = 0;
    state.startedAt = 0;
    state.won = false;

    if (el.win) el.win.hidden = true;
    syncInert();

    shapeBoard(lv);
    render(buildDeck(lv), lv);
    sizeBoard();
    paintLevels();
    paintStats();
    announce("Nivel " + lv.n + ": " + lv.residues.length + " parejas, " + lv.residues.length * 2 + " cartas.");

    if (focus) {
      var firstCard = board.querySelector("[data-card]");
      if (firstCard) firstCard.focus();
    }
  }

  /* ---------------------------------------------------------------------
     Pantalla completa
     --------------------------------------------------------------------- */

  var gameEl = el.game;

  function nativeFullscreen() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function inImmersive() {
    return gameEl ? gameEl.classList.contains("is-immersive") : false;
  }

  /* Safari en iPadOS muestra un aviso anti-phishing ("parece que estás
     escribiendo") con cada ráfaga de toques dentro de su pantalla completa
     nativa, y no existe API para desactivarlo. En iOS/iPadOS usamos el modo
     inmersivo propio en lugar del fullscreen del sistema. */
  function isIOS() {
    var ua = navigator.userAgent || "";
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    return ua.indexOf("Macintosh") !== -1 && navigator.maxTouchPoints > 1;
  }

  function isPortrait() {
    return window.innerHeight > window.innerWidth;
  }

  function lockLandscape() {
    var orientation = window.screen && window.screen.orientation;
    if (!orientation || typeof orientation.lock !== "function") return;
    try {
      var result = orientation.lock("landscape");
      if (result && typeof result.catch === "function") {
        result.catch(function () {});
      }
    } catch (error) {}
  }

  function unlockOrientation() {
    var orientation = window.screen && window.screen.orientation;
    if (orientation && typeof orientation.unlock === "function") {
      try {
        orientation.unlock();
      } catch (error) {}
    }
  }

  function syncOrientationGate() {
    var active = (!!nativeFullscreen() || inImmersive()) && isPortrait();
    state.gate = active;
    if (el.rotate) el.rotate.hidden = !active;
    syncInert();
    if (active) announce("Gira el dispositivo: el juego va en horizontal.");
  }

  function syncFullscreen() {
    var active = !!nativeFullscreen() || inImmersive();
    if (el.fullscreen) {
      el.fullscreen.setAttribute("aria-pressed", String(active));
      if (el.fullscreenLabel) {
        el.fullscreenLabel.textContent = active ? "Salir" : "Pantalla completa";
      }
    }
    if (nativeFullscreen()) {
      lockLandscape();
    } else {
      unlockOrientation();
    }
    syncOrientationGate();
    sizeBoard();
    window.setTimeout(sizeBoard, 80);
  }

  function enterImmersive() {
    if (!gameEl) return;
    gameEl.classList.add("is-immersive");
    document.body.classList.add("is-locked");
    syncFullscreen();
    announce("Pantalla completa. Pulsa Escape para salir.");
  }

  function exitImmersive() {
    if (!gameEl) return;
    gameEl.classList.remove("is-immersive");
    document.body.classList.remove("is-locked");
    syncFullscreen();
  }

  function requestFullscreen() {
    if (!gameEl) return;
    if (isIOS()) {
      enterImmersive();
      return;
    }
    var request = gameEl.requestFullscreen || gameEl.webkitRequestFullscreen;
    if (!request) {
      enterImmersive();
      return;
    }
    try {
      var result = request.call(gameEl, { navigationUI: "hide" });
      if (result && typeof result.catch === "function") {
        result.catch(function () {
          enterImmersive();
        });
      }
    } catch (error) {
      enterImmersive();
    }
  }

  function exitFullscreen() {
    var exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (exit && nativeFullscreen()) {
      try {
        exit.call(document);
      } catch (error) {}
    }
    if (inImmersive()) exitImmersive();
    syncFullscreen();
  }

  if (el.fullscreen) {
    el.fullscreen.addEventListener("click", function () {
      if (nativeFullscreen() || inImmersive()) {
        exitFullscreen();
      } else {
        requestFullscreen();
      }
    });
  }

  document.addEventListener("fullscreenchange", syncFullscreen);
  document.addEventListener("webkitfullscreenchange", syncFullscreen);

  window.addEventListener("resize", function () {
    sizeBoard();
    syncOrientationGate();
  });
  window.addEventListener("orientationchange", function () {
    window.setTimeout(function () {
      sizeBoard();
      syncOrientationGate();
    }, 120);
  });

  if (el.exitRotate) {
    el.exitRotate.addEventListener("click", function () {
      exitFullscreen();
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (inImmersive()) {
      exitImmersive();
      return;
    }
    if (nativeFullscreen()) exitFullscreen();
  });

  /* ---------------------------------------------------------------------
     Arranque
     --------------------------------------------------------------------- */

  board.addEventListener("click", onBoardClick);

  if (el.restart) {
    el.restart.addEventListener("click", function () {
      startLevel(state.levelIndex, true);
    });
  }

  if (el.again) {
    el.again.addEventListener("click", function () {
      startLevel(state.levelIndex, true);
    });
  }

  if (el.next) {
    el.next.addEventListener("click", function () {
      startLevel(state.levelIndex + 1, true);
    });
  }

  buildLevelPicker();
  startLevel(0, false);
  syncFullscreen();

  /* Enlace directo desde el hub o desde la portada */
  if (window.location.hash === "#recicla-match" && gameEl) {
    window.setTimeout(function () {
      gameEl.scrollIntoView({ block: "start" });
      gameEl.setAttribute("tabindex", "-1");
      gameEl.focus({ preventScroll: true });
    }, 80);
  }
})();
