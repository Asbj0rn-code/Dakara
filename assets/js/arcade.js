/* DAKARA Entertainment — Arcade web: hub y juego de cartas "Recicla Match" */
(function () {
  "use strict";

  var board = document.querySelector("[data-board]");
  if (!board) return;

  var fx = window.DAKARA_FX || {
    play: function () {},
    burst: function () {},
    confetti: function () {},
    callout: function () {},
    trapFocus: function () {},
    reducedMotion: function () {
      return false;
    }
  };
  var epoch = 0;

  /* ---------------------------------------------------------------------
     Iconos: emoji nativos para residuos y papelera SVG para contenedores
     --------------------------------------------------------------------- */

  var BIN =
    '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M11 15h26l-2.4 22.2a4 4 0 0 1-4 3.6h-13.2a4 4 0 0 1-4-3.6Z"/><path d="M8 15h32"/>' +
    '<path d="M20 15V10a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3v5"/><path d="M20 22v11"/><path d="M28 22v11"/></svg>';

  var STREAMS = {
    amarillo: { label: "Amarillo", stream: "Envases ligeros", color: "#ffd84d", ink: "#a97b00" },
    azul: { label: "Azul", stream: "Papel y cartón", color: "#8fb6ff", ink: "#2f6fdb" },
    verde: { label: "Verde", stream: "Envases de vidrio", color: "#86dfa2", ink: "#1f7a43" },
    marron: { label: "Marrón", stream: "Residuos orgánicos", color: "#d9a86c", ink: "#8b5a2b" },
    especiales: { label: "Punto limpio", stream: "Especiales y peligrosos", color: "#b9a6ff", ink: "#5b3dff" }
  };

  var RESIDUES = {
    botella: { name: "Botella de plástico", sub: "Envase PET", stream: "amarillo", emoji: "🧴" },
    lata: { name: "Lata de refresco", sub: "Aluminio", stream: "amarillo", emoji: "🥫" },
    yogur: { name: "Vaso de yogur", sub: "Plástico", stream: "amarillo", emoji: "🥣" },
    brik: { name: "Brik de zumo", sub: "Envase mixto", stream: "amarillo", emoji: "🧃" },
    periodico: { name: "Periódico", sub: "Papel usado", stream: "azul", emoji: "📰" },
    caja: { name: "Caja de cartón", sub: "Cartón", stream: "azul", emoji: "📦" },
    sobre: { name: "Sobre de papel", sub: "Papel usado", stream: "azul", emoji: "✉️" },
    frasco: { name: "Frasco de vidrio", sub: "Vidrio", stream: "verde", emoji: "🫙" },
    botellavidrio: { name: "Botella de vidrio", sub: "Vidrio", stream: "verde", emoji: "🍾" },
    restos: { name: "Restos de comida", sub: "Orgánico", stream: "marron", emoji: "🍎" },
    platano: { name: "Cáscara de plátano", sub: "Orgánico", stream: "marron", emoji: "🍌" },
    pila: { name: "Pila usada", sub: "Residuo especial", stream: "especiales", emoji: "🔋" },
    bombilla: { name: "Bombilla fundida", sub: "Residuo especial", stream: "especiales", emoji: "💡" },
    pintura: { name: "Bote de pintura", sub: "Residuo especial", stream: "especiales", emoji: "🎨" }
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
    },
    {
      n: 5,
      residues: ["botella", "brik", "periodico", "sobre", "frasco", "botellavidrio", "restos", "platano", "pila", "pintura"],
      blind: true,
      colsSm: 4,
      colsWide: 5
    },
    {
      n: 6,
      residues: [
        "botella", "lata", "brik", "periodico", "caja", "sobre",
        "frasco", "botellavidrio", "restos", "platano", "pila", "pintura"
      ],
      blind: true,
      colsSm: 4,
      colsWide: 6
    },
    {
      n: 7,
      residues: [
        "botella", "yogur", "brik", "periodico", "caja", "sobre",
        "frasco", "botellavidrio", "restos", "platano", "bombilla", "pintura"
      ],
      blind: true,
      colsSm: 4,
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
    hint: document.querySelector("[data-hint]"),
    again: document.querySelector("[data-play-again]"),
    next: document.querySelector("[data-next-level]"),
    winRecord: document.querySelector("[data-win-record]"),
    ranking: document.querySelector("[data-win-ranking]"),
    hubBest: document.querySelector("[data-hub-recicla-best]"),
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
    elapsedBefore: 0,
    timing: false,
    timer: 0,
    streak: 0,
    hinting: false,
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
    var isNew =
      !current ||
      moves < current.moves ||
      (current.moves === moves && seconds < current.seconds);
    if (!isNew) return { entry: current, isNew: false };
    var entry = { moves: moves, seconds: seconds };
    all[key] = entry;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(all));
    } catch (error) {}
    return { entry: entry, isNew: true };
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
      '<span class="flip__art"><span class="flip__emoji" aria-hidden="true">' +
      residue.emoji +
      "</span></span>" +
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
      button.style.setProperty("--bin-ink", stream.ink);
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

  function starsForMoves(moves, pairs) {
    return moves <= pairs + 2 ? 3 : moves <= pairs * 2 ? 2 : 1;
  }

  function paintLevelStars() {
    if (!el.levels) return;
    var all = readBest();
    Array.prototype.forEach.call(el.levels.querySelectorAll("[data-level-index]"), function (chip) {
      var index = Number(chip.getAttribute("data-level-index"));
      var lv = LEVELS[index];
      var best = all[String(lv.n)];
      var stars = best ? starsForMoves(best.moves, lv.residues.length) : 0;
      var row = chip.querySelector("[data-level-stars]");
      if (row) {
        var mark = "";
        for (var i = 0; i < 3; i += 1) {
          mark += i < stars ? "<i>★</i>" : '<i class="is-off">★</i>';
        }
        row.innerHTML = mark;
      }
      chip.setAttribute(
        "aria-label",
        "Nivel " + lv.n + ", " + lv.residues.length * 2 + " cartas" +
          (best ? ", mejor marca: " + stars + " estrellas" : ", sin marca")
      );
    });
  }

  function paintLevels() {
    if (!el.levels) return;
    Array.prototype.forEach.call(el.levels.querySelectorAll("[data-level-index]"), function (chip) {
      var index = Number(chip.getAttribute("data-level-index"));
      var active = index === state.levelIndex;
      chip.setAttribute("aria-pressed", String(active));
      chip.classList.toggle("is-active", active);
    });
    paintLevelStars();
  }

  function paintHubBest() {
    if (!el.hubBest) return;
    var all = readBest();
    var found = null;
    for (var i = LEVELS.length - 1; i >= 0; i -= 1) {
      var entry = all[String(LEVELS[i].n)];
      if (entry && isFinite(entry.moves) && isFinite(entry.seconds)) {
        found = { lv: LEVELS[i], entry: entry };
        break;
      }
    }
    el.hubBest.textContent = found
      ? "Mejor marca: nivel " + found.lv.n + " · " + found.entry.moves + " intentos · " + formatTime(found.entry.seconds)
      : "Sin récord todavía";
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
        "<b>Nivel " + lv.n + "</b><span>" + lv.residues.length * 2 + " cartas</span>" +
        '<span class="level-chip__stars" data-level-stars aria-hidden="true"></span>';
      chip.addEventListener("click", function () {
        startLevel(index, true);
      });
      el.levels.appendChild(chip);
    });
  }

  function elapsed() {
    return state.elapsedBefore + (state.startedAt ? (Date.now() - state.startedAt) / 1000 : 0);
  }

  function pauseClock() {
    if (!state.startedAt) return;
    state.elapsedBefore += (Date.now() - state.startedAt) / 1000;
    state.startedAt = 0;
  }

  function resumeClock() {
    if (!state.timing || state.startedAt || state.won) return;
    state.startedAt = Date.now();
  }

  function startTimer() {
    if (state.timer) return;
    state.timing = true;
    if (!document.hidden) state.startedAt = Date.now();
    state.timer = window.setInterval(paintStats, 500);
  }

  function stopTimer() {
    if (state.timer) {
      window.clearInterval(state.timer);
      state.timer = 0;
    }
    pauseClock();
    state.timing = false;
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      pauseClock();
    } else if (state.timing && !state.won) {
      resumeClock();
    }
    paintStats();
  });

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
    paintHint();
  }

  function findHintPairs() {
    var cards = board.querySelectorAll("[data-card]");
    var pairs = [];
    for (var i = 0; i < cards.length; i += 1) {
      var a = cards[i];
      if (a.classList.contains("is-matched") || a.classList.contains("is-flipped")) continue;
      for (var j = i + 1; j < cards.length; j += 1) {
        var b = cards[j];
        if (b.classList.contains("is-matched") || b.classList.contains("is-flipped")) continue;
        if (
          a.getAttribute("data-stream") === b.getAttribute("data-stream") &&
          a.getAttribute("data-kind") !== b.getAttribute("data-kind")
        ) {
          pairs.push([a, b]);
        }
      }
    }
    return pairs;
  }

  function paintHint() {
    if (!el.hint) return;
    var blocked =
      state.won || state.locked || state.hinting || !!state.first || !findHintPairs().length;
    el.hint.setAttribute("aria-disabled", String(blocked));
  }

  function popAt(card, color) {
    var rect = card.getBoundingClientRect();
    fx.burst(el.game, rect.left + rect.width / 2, rect.top + rect.height / 2, {
      colors: [color, "#fff6e8", "#c8ff3e"],
      count: 16
    });
  }

  function useHint() {
    if (state.won || state.locked || state.hinting || state.first) return;
    var pairs = findHintPairs();
    if (!pairs.length) {
      announce("No quedan parejas ocultas para la pista.");
      paintHint();
      return;
    }
    if (!state.timing) startTimer();
    var pair = pairs[Math.floor(Math.random() * pairs.length)];
    state.hinting = true;
    state.moves += 2;
    paintStats();
    paintHint();
    fx.play("hint");
    pair[0].classList.add("is-hint");
    pair[1].classList.add("is-hint");
    reveal(pair[0]);
    reveal(pair[1]);
    announce("Pista usada: +2 intentos.");
    var my = epoch;
    window.setTimeout(function () {
      if (my !== epoch) return;
      pair[0].classList.remove("is-hint");
      pair[1].classList.remove("is-hint");
      hide(pair[0]);
      hide(pair[1]);
      state.hinting = false;
      resetSelection();
    }, 1100);
  }

  function onBoardClick(event) {
    var card = event.target.closest ? event.target.closest("[data-card]") : null;
    if (!card || state.locked || state.won || state.hinting) return;
    if (card.classList.contains("is-flipped") || card.classList.contains("is-matched")) return;

    if (!state.timing) {
      startTimer();
      announce("Cronómetro en marcha.");
    }

    reveal(card);
    fx.play("flip");

    if (!state.first) {
      state.first = card;
      paintHint();
      announce("Has descubierto: " + card.getAttribute("data-name") + ".");
      return;
    }

    state.second = card;
    state.moves += 1;
    state.locked = true;
    paintStats();
    paintHint();

    var first = state.first;
    var second = state.second;
    var sameStream = first.getAttribute("data-stream") === second.getAttribute("data-stream");
    var differentKind = first.getAttribute("data-kind") !== second.getAttribute("data-kind");
    var my = epoch;

    if (sameStream && differentKind) {
      window.setTimeout(function () {
        if (my !== epoch) return;
        first.classList.add("is-matched");
        second.classList.add("is-matched");
        first.setAttribute("aria-disabled", "true");
        second.setAttribute("aria-disabled", "true");
        first.tabIndex = -1;
        second.tabIndex = -1;
        state.found += 1;
        state.streak += 1;
        paintStats();
        paintHint();
        var color = (STREAMS[first.getAttribute("data-stream")] || {}).color || "#c8ff3e";
        popAt(first, color);
        popAt(second, color);
        fx.play("match");
        if (state.streak >= 2) {
          fx.callout(el.game, "¡Racha ×" + state.streak + "!", { color: color, top: 32 });
        }
        announce(
          "¡Pareja! " +
            first.getAttribute("data-name") +
            " y " +
            second.getAttribute("data-name") +
            "." +
            (state.streak >= 2 ? " Racha de " + state.streak + "." : "")
        );
        vibrate(35);
        resetSelection();
        if (state.found === level().residues.length) finish();
      }, 340);
      return;
    }

    state.streak = 0;
    first.classList.add("is-wrong");
    second.classList.add("is-wrong");
    fx.play("miss");
    if (sameStream && !differentKind) {
      announce("Dos residuos no forman pareja: busca el contenedor.");
    } else {
      announce("No coinciden. Sigue recordando.");
    }
    window.setTimeout(function () {
      if (my !== epoch) return;
      first.classList.remove("is-wrong");
      second.classList.remove("is-wrong");
      hide(first);
      hide(second);
      resetSelection();
    }, 650);
  }

  /* ---------------------------------------------------------------------
     Fin de nivel
     --------------------------------------------------------------------- */

  function showRanking(lv, moves, seconds) {
    if (!el.ranking || !window.DAKARA_RANKING) return;
    window.DAKARA_RANKING.mount(el.ranking, {
      board: "recicla-match:" + lv.n,
      title: "Ranking · Nivel " + lv.n,
      fields: ["moves", "seconds"],
      compare: function (a, b) {
        return a.moves - b.moves || a.seconds - b.seconds;
      },
      format: function (data) {
        return data.moves + " intentos · " + formatTime(data.seconds);
      }
    }).show({ moves: moves, seconds: seconds });
  }

  function finish() {
    var lv = level();
    stopTimer();
    var seconds = Math.round(elapsed());
    var moves = state.moves;
    var isLast = state.levelIndex === LEVELS.length - 1;
    paintStats();

    state.won = true;

    var stars = starsForMoves(moves, lv.residues.length);
    var saved = saveBest(lv.n, moves, seconds);
    var best = saved.entry;

    if (el.winStars) {
      var mark = "";
      for (var i = 0; i < 3; i++) {
        mark += '<span class="' + (i < stars ? "" : "is-off") + '">★</span>';
      }
      el.winStars.innerHTML = mark;
    }
    if (el.winKicker) el.winKicker.textContent = "Nivel " + lv.n + " de " + LEVELS.length;
    if (el.winTitle) el.winTitle.textContent = isLast ? "Arcade completado" : "Nivel superado";
    if (el.winRecord) el.winRecord.hidden = !saved.isNew;
    if (el.winMoves) el.winMoves.textContent = String(moves);
    if (el.winTime) el.winTime.textContent = formatTime(seconds);
    if (el.winBest) {
      el.winBest.textContent = "Mejor del nivel: " + best.moves + " intentos · " + formatTime(best.seconds);
    }
    showRanking(lv, moves, seconds);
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

    paintLevels();
    paintHubBest();
    paintHint();
    fx.play("win");
    fx.confetti(el.game);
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

    epoch += 1;
    stopTimer();
    resetSelection();
    state.moves = 0;
    state.found = 0;
    state.startedAt = 0;
    state.elapsedBefore = 0;
    state.timing = false;
    state.streak = 0;
    state.hinting = false;
    state.won = false;

    if (el.game) {
      Array.prototype.forEach.call(el.game.querySelectorAll(".fx-callout, .fx-layer"), function (node) {
        if (node.parentNode) node.parentNode.removeChild(node);
      });
    }

    if (el.win) el.win.hidden = true;
    syncInert();

    shapeBoard(lv);
    render(buildDeck(lv), lv);
    sizeBoard();
    paintLevels();
    paintStats();
    paintHint();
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
    var fullscreen = document.fullscreenElement || document.webkitFullscreenElement || null;
    if (!fullscreen || !gameEl) return null;
    return fullscreen === gameEl || gameEl.contains(fullscreen) ? fullscreen : null;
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

  if (el.hint) {
    el.hint.addEventListener("click", useHint);
  }

  if (el.again) {
    el.again.addEventListener("click", function () {
      var fromStart = state.levelIndex === LEVELS.length - 1;
      startLevel(fromStart ? 0 : state.levelIndex, true);
    });
  }

  if (el.next) {
    el.next.addEventListener("click", function () {
      startLevel(state.levelIndex + 1, true);
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Tab" || !el.win || el.win.hidden) return;
    var panel = el.win.querySelector('[role="dialog"]');
    if (panel) fx.trapFocus(panel, event);
  });

  buildLevelPicker();
  startLevel(0, false);
  paintHubBest();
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
