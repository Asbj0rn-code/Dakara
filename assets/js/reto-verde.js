/* DAKARA Entertainment — Arcade web: Reto Verde
   Cuestionario sobre los ODS con curiosidad tras cada respuesta.
   Datos: Informe de los Objetivos de Desarrollo Sostenible 2026 (ONU)
   y umbral de pobreza extrema actualizado por el Banco Mundial en 2025. */
(function () {
  "use strict";

  var root = document.querySelector("[data-quiz-game]");
  if (!root) return;

  var STORE_KEY = "dakara-reto-verde-best-v1";

  var ODS_COLORS = [
    "#e5243b", "#dda63a", "#4c9f38", "#c5192d", "#ff3a21", "#26bde2",
    "#fcc30b", "#a21942", "#fd6925", "#dd1367", "#fd9d24", "#bf8b2e",
    "#3f7e44", "#0a97d9", "#56c02b", "#00689d", "#19486a"
  ];

  var QUESTIONS = [
    {
      ods: 1,
      name: "Fin de la pobreza",
      color: "#e5243b",
      question: "¿Qué proporción de la población mundial vive todavía en pobreza extrema?",
      options: ["1 de cada 100 personas", "1 de cada 10 personas", "1 de cada 3 personas", "1 de cada 2 personas"],
      correct: 1,
      fact: "El umbral internacional de pobreza extrema se elevó en junio de 2025 de 2,15 a 3 dólares al día (PPA 2021). Bajo esa nueva línea, unos 808 millones de personas —el 9,9 % del mundo— vivían en pobreza extrema en 2025. Más de tres cuartas partes se concentran en África Subsahariana o en países frágiles y afectados por conflictos.",
      source: "Informes ODS 2025 y 2026 · Naciones Unidas"
    },
    {
      ods: 2,
      name: "Hambre cero",
      color: "#dda63a",
      question: "¿Cuántas personas sufrieron inseguridad alimentaria moderada o grave en 2024?",
      options: ["Unos 230 millones", "Unos 800 millones", "Unos 2.300 millones", "Unos 5.100 millones"],
      correct: 2,
      fact: "Son casi 3 de cada 10 personas en el mundo. El hambre bajó al 8,2 % de la población en 2024 (entre 638 y 720 millones de personas), pero la inseguridad alimentaria sigue muy por encima de 2015, cuando afectaba a unos 1.600 millones.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    {
      ods: 4,
      name: "Educación de calidad",
      color: "#c5192d",
      question: "¿Cuántos niños y jóvenes siguen fuera de la escuela en el mundo?",
      options: ["273 millones", "73 millones", "27 millones", "573 millones"],
      correct: 0,
      fact: "Además, una de cada cinco personas de entre 15 y 24 años ni estudia, ni trabaja, ni se forma. Y los jóvenes tienen casi cuatro veces más probabilidades de estar desempleados que los adultos.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    {
      ods: 5,
      name: "Igualdad de género",
      color: "#ff3a21",
      question: "¿Qué porcentaje de los escaños parlamentarios del mundo ocupan mujeres?",
      options: ["17,4 %", "37,4 %", "27,4 %", "47,4 %"],
      correct: 2,
      fact: "En 2015 era el 22,3 %: el avance existe, pero es lento. El informe de 2026 advierte de que ninguna de las metas de igualdad de género va camino de cumplirse en 2030, y una de cada cinco personas sigue sufriendo discriminación a diario.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    {
      ods: 6,
      name: "Agua limpia y saneamiento",
      color: "#26bde2",
      question: "¿Qué porcentaje de la población mundial tenía acceso a agua potable gestionada de forma segura en 2024?",
      options: ["54 %", "64 %", "94 %", "74 %"],
      correct: 3,
      fact: "Entre 2015 y 2024, 961 millones de personas ganaron acceso a agua potable segura, pero unos 2.100 millones siguen sin ella. La agricultura se lleva el 72 % de las extracciones de agua dulce del planeta.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    {
      ods: 7,
      name: "Energía asequible y no contaminante",
      color: "#fcc30b",
      question: "¿Qué porcentaje de la población mundial tiene acceso a la electricidad?",
      options: ["92 %", "82 %", "72 %", "99 %"],
      correct: 0,
      fact: "La electricidad ya llega al 92 % del mundo y un tercio procede de fuentes renovables. La capacidad renovable per cápita creció un 14 % entre 2023 y 2024 y ya es 2,2 veces la de 2015; aun así, en 2023 había 666 millones de personas sin luz.",
      source: "Informes ODS 2025 y 2026 · Naciones Unidas"
    },
    {
      ods: 11,
      name: "Ciudades y comunidades sostenibles",
      color: "#fd9d24",
      question: "¿Cuántas personas viven en barrios marginales o asentamientos informales?",
      options: ["160 millones", "1.160 millones", "560 millones", "2.160 millones"],
      correct: 1,
      fact: "Es aproximadamente una de cada cuatro personas que vive en zonas urbanas del planeta: unos 1.160 millones de personas comparten ciudades pensadas para muchas menos.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    {
      ods: 12,
      name: "Producción y consumo responsables",
      color: "#bf8b2e",
      question: "¿Cuántos residuos electrónicos se generaron en el mundo en 2023?",
      options: ["6,5 millones de toneladas", "19,5 millones de toneladas", "65 millones de toneladas", "165 millones de toneladas"],
      correct: 2,
      fact: "Equivale a 8,1 kg por habitante y es uno de los flujos de residuos que más rápido crece. Solo 15,5 millones de toneladas se reciclaron formalmente: menos de una cuarta parte.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    {
      ods: 12,
      name: "Producción y consumo responsables",
      color: "#bf8b2e",
      question: "¿Qué porcentaje de los alimentos disponibles en el mundo se desperdició en comercio, restauración y hogares en 2022?",
      options: ["5 %", "10 %", "40 %", "19 %"],
      correct: 3,
      fact: "Fueron 1.050 millones de toneladas, unos 132 kg por persona, mientras el hambre afectaba al 8,2 % de la población en 2024. Sumado a las pérdidas de la cadena de suministro, la comida que no se consume genera hasta un 10 % de las emisiones mundiales de gases de efecto invernadero.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    {
      ods: 13,
      name: "Acción por el clima",
      color: "#3f7e44",
      question: "¿Cuánto se calentó el planeta en 2025 respecto a los niveles preindustriales?",
      options: ["1,43 °C", "0,43 °C", "2,43 °C", "3,43 °C"],
      correct: 0,
      fact: "La temperatura media mundial en 2025 alcanzó 1,43 °C por encima de la era preindustrial. El CO₂ atmosférico llegó a su mayor concentración en dos millones de años y las emisiones de gases de efecto invernadero volvieron a marcar un récord.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    {
      ods: 14,
      name: "Vida submarina",
      color: "#0a97d9",
      question: "¿Qué porcentaje del océano está clasificado como área marina protegida?",
      options: ["30 %", "8,4 %", "18,4 %", "48,4 %"],
      correct: 1,
      fact: "La meta para 2030 es proteger el 30 % del océano, pero hoy solo lo está el 8,4 %. Además, el 44 % de los corales formadores de arrecifes de aguas cálidas se encuentra en alto riesgo de extinción, frente al 33 % en 2008.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    {
      ods: 15,
      name: "Vida de ecosistemas terrestres",
      color: "#56c02b",
      question: "¿Cuánta superficie forestal ha perdido el mundo desde 2015?",
      options: ["41.000 hectáreas", "410.000 hectáreas", "4,1 millones de hectáreas", "41 millones de hectáreas"],
      correct: 3,
      fact: "Los bosques cubren hoy el 31,8 % de la tierra firme, frente al 33,3 % en 1990, aunque el ritmo de pérdida neta se ha reducido a más de la mitad desde los años noventa. Más de 48.600 especies siguen amenazadas de extinción.",
      source: "Informe ODS 2026 · Naciones Unidas"
    }
  ];

  var TOTAL = QUESTIONS.length;
  var LETTERS = ["A", "B", "C", "D"];

  var els = {
    stage: root.querySelector("[data-quiz-stage]"),
    start: root.querySelector("[data-quiz-start]"),
    begin: root.querySelector("[data-quiz-begin]"),
    play: root.querySelector("[data-quiz-play]"),
    goal: root.querySelector("[data-quiz-goal]"),
    count: root.querySelector("[data-quiz-count]"),
    question: root.querySelector("[data-quiz-question]"),
    options: root.querySelector("[data-quiz-options]"),
    fact: root.querySelector("[data-quiz-fact]"),
    factText: root.querySelector("[data-quiz-fact-text]"),
    factSource: root.querySelector("[data-quiz-fact-source]"),
    next: root.querySelector("[data-quiz-next]"),
    end: root.querySelector("[data-quiz-end]"),
    endKicker: root.querySelector("[data-quiz-end-kicker]"),
    endTitle: root.querySelector("[data-quiz-end-title]"),
    endScore: root.querySelector("[data-quiz-end-score]"),
    endStars: root.querySelector("[data-quiz-end-stars]"),
    endMsg: root.querySelector("[data-quiz-end-msg]"),
    endBest: root.querySelector("[data-quiz-end-best]"),
    again: root.querySelector("[data-quiz-again]"),
    restart: root.querySelector("[data-quiz-restart]"),
    progress: root.querySelector("[data-quiz-progress]"),
    score: root.querySelector("[data-quiz-score]"),
    best: root.querySelector("[data-quiz-best]"),
    track: root.querySelector("[data-quiz-track]"),
    palette: root.querySelector("[data-quiz-palette]"),
    status: root.querySelector("[data-quiz-status]"),
    fullscreen: root.querySelector("[data-quiz-fullscreen]"),
    fullscreenLabel: root.querySelector("[data-quiz-fullscreen-label]")
  };

  if (!els.stage || !els.play || !els.options) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var state = { index: 0, score: 0, answered: false, playing: false };
  var best = readBest();
  var segments = [];

  function readBest() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      var data = raw ? JSON.parse(raw) : null;
      if (data && typeof data === "object" && isFinite(data.score)) {
        return {
          score: Math.max(0, Math.min(TOTAL, Number(data.score))),
          total: TOTAL
        };
      }
    } catch (error) {}
    return { score: 0, total: TOTAL };
  }

  function saveBest(score) {
    var record = score > best.score;
    if (record) {
      best = { score: score, total: TOTAL };
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(best));
      } catch (error) {}
    }
    paintBest();
    return record;
  }

  function paintBest() {
    if (els.best) els.best.textContent = best.score + "/" + TOTAL;
  }

  function announce(message) {
    if (els.status) els.status.textContent = message;
  }

  function buildDecor() {
    var i;
    if (els.palette) {
      var pal = "";
      for (i = 0; i < ODS_COLORS.length; i += 1) {
        pal += '<span style="--seg:' + ODS_COLORS[i] + '"></span>';
      }
      els.palette.innerHTML = pal;
    }
    if (els.track) {
      var segs = "";
      for (i = 0; i < QUESTIONS.length; i += 1) {
        segs += '<span class="quiz-seg" style="--seg:' + QUESTIONS[i].color + '"></span>';
      }
      els.track.innerHTML = segs;
      segments = Array.prototype.slice.call(els.track.children);
    }
  }

  function paintScore() {
    var shown = state.playing || state.index > 0 ? state.index + 1 : 0;
    if (els.progress) els.progress.textContent = Math.min(shown, TOTAL) + "/" + TOTAL;
    if (els.score) els.score.textContent = String(state.score);
  }

  function paintTrack() {
    for (var i = 0; i < segments.length; i += 1) {
      segments[i].classList.toggle("is-current", state.playing && i === state.index);
    }
  }

  function renderQuestion() {
    var item = QUESTIONS[state.index];
    state.answered = false;

    els.stage.style.setProperty("--quiz-accent", item.color);
    if (els.goal) {
      els.goal.textContent = "ODS " + item.ods + " · " + item.name;
      els.goal.style.setProperty("--quiz-accent", item.color);
    }
    if (els.count) els.count.textContent = "Pregunta " + (state.index + 1) + " de " + TOTAL;
    if (els.question) els.question.textContent = item.question;

    var html = "";
    for (var i = 0; i < item.options.length; i += 1) {
      html +=
        '<button class="quiz-option" type="button" data-quiz-option="' + i + '">' +
        '<span class="quiz-option__key" aria-hidden="true">' + LETTERS[i] + "</span>" +
        '<span class="quiz-option__text">' + item.options[i] + "</span>" +
        '<span class="quiz-option__mark" aria-hidden="true"></span>' +
        "</button>";
    }
    els.options.innerHTML = html;
    Array.prototype.forEach.call(els.options.querySelectorAll("[data-quiz-option]"), function (btn) {
      btn.addEventListener("click", function () {
        choose(Number(btn.getAttribute("data-quiz-option")));
      });
    });

    if (els.fact) els.fact.hidden = true;
    if (els.next) {
      els.next.textContent = state.index === TOTAL - 1 ? "Ver resultado" : "Siguiente pregunta";
    }
    paintScore();
    paintTrack();
    announce("Pregunta " + (state.index + 1) + " de " + TOTAL + ".");

    var first = els.options.querySelector(".quiz-option");
    if (first) first.focus({ preventScroll: true });
  }

  function choose(picked) {
    if (!state.playing || state.answered) return;
    var item = QUESTIONS[state.index];
    state.answered = true;
    var correct = picked === item.correct;
    if (correct) state.score += 1;

    var buttons = els.options.querySelectorAll(".quiz-option");
    Array.prototype.forEach.call(buttons, function (btn) {
      var idx = Number(btn.getAttribute("data-quiz-option"));
      btn.disabled = true;
      var mark = btn.querySelector(".quiz-option__mark");
      if (idx === item.correct) {
        btn.classList.add("is-correct");
        if (mark) mark.textContent = "✓";
      } else if (idx === picked) {
        btn.classList.add("is-wrong");
        if (mark) mark.textContent = "✕";
      } else {
        btn.classList.add("is-dim");
      }
    });

    if (segments[state.index]) {
      segments[state.index].classList.add(correct ? "is-correct" : "is-wrong");
    }

    if (els.factText) els.factText.textContent = item.fact;
    if (els.factSource) els.factSource.textContent = "Fuente: " + item.source;
    if (els.fact) els.fact.hidden = false;

    paintScore();
    announce(
      correct
        ? "¡Correcto! Sumas un acierto."
        : "Incorrecto. La respuesta correcta es «" + item.options[item.correct] + "»."
    );

    if (els.next) els.next.focus({ preventScroll: true });
  }

  function nextQuestion() {
    if (!state.playing || !state.answered) return;
    if (state.index >= TOTAL - 1) {
      finish();
      return;
    }
    state.index += 1;
    renderQuestion();
  }

  function starsFor(score) {
    var earned = Math.round((score / TOTAL) * 3);
    var out = "";
    for (var i = 0; i < 3; i += 1) {
      out += i < earned ? "★" : '<span class="is-off">★</span>';
    }
    return out;
  }

  function finish() {
    state.playing = false;
    var record = saveBest(state.score);
    var ratio = state.score / TOTAL;
    var title = "Toca repasar la Agenda 2030";
    var message = "Cada dato es una pista para mirar el mundo con más criterio. Vuelve a intentarlo: las preguntas van por los 17 ODS.";
    if (ratio === 1) {
      title = "¡Pleno! Agenda 2030 dominada";
      message = "Doce de doce. Ya no hay curiosidad del cuestionario que se te escape: ahora toca contárselo a alguien.";
    } else if (ratio >= 0.75) {
      title = "Muy cerca del pleno";
      message = "Tienes muy buen ojo para los datos globales. Repasa las que fallaste y el siguiente intento es tuyo.";
    } else if (ratio >= 0.5) {
      title = "Buen ojo para los ODS";
      message = "Más de la mitad de los datos ya se te quedan. Cada curiosidad es un dato más que puedes usar en una conversación.";
    } else if (ratio >= 0.25) {
      title = "Despertaste la curiosidad";
      message = "Los ODS hablan de cifras enormes y de decisiones cercanas. Prueba otra vez y verás cómo suben los aciertos.";
    }

    if (els.endKicker) els.endKicker.textContent = record ? "Nuevo récord" : "Resultado final";
    if (els.endTitle) els.endTitle.textContent = title;
    if (els.endScore) els.endScore.textContent = String(state.score);
    if (els.endStars) els.endStars.innerHTML = starsFor(state.score);
    if (els.endMsg) els.endMsg.textContent = message;
    if (els.endBest) {
      els.endBest.textContent = record
        ? "Guardado tu mejor resultado: " + state.score + " de " + TOTAL + " aciertos."
        : "Récord actual: " + best.score + " de " + TOTAL + " aciertos.";
    }

    if (els.play) els.play.hidden = true;
    if (els.end) els.end.hidden = false;
    paintScore();
    paintTrack();
    announce("Fin del cuestionario. " + state.score + " de " + TOTAL + " aciertos.");
    if (els.again) els.again.focus({ preventScroll: true });
  }

  function startGame() {
    state.index = 0;
    state.score = 0;
    state.answered = false;
    state.playing = true;

    for (var i = 0; i < segments.length; i += 1) {
      segments[i].className = "quiz-seg";
    }

    if (els.start) els.start.hidden = true;
    if (els.end) els.end.hidden = true;
    if (els.play) els.play.hidden = false;
    if (els.restart) els.restart.blur();
    renderQuestion();
  }

  /* ---------------------------------------------------------------------
     Pantalla completa (nativa y modo inmersivo de reserva en iOS)
     --------------------------------------------------------------------- */
  function nativeFullscreen() {
    var fs = document.fullscreenElement || document.webkitFullscreenElement || null;
    return fs && (fs === root || root.contains(fs)) ? fs : null;
  }

  function isImmersive() {
    return root.classList.contains("is-immersive");
  }

  function isIOS() {
    var ua = navigator.userAgent || "";
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    return ua.indexOf("Macintosh") !== -1 && navigator.maxTouchPoints > 1;
  }

  function syncFullscreen() {
    var active = !!nativeFullscreen() || isImmersive();
    if (els.fullscreen) {
      els.fullscreen.setAttribute("aria-pressed", String(active));
      if (els.fullscreenLabel) {
        els.fullscreenLabel.textContent = active ? "Salir" : "Pantalla completa";
      }
    }
  }

  function enterImmersive() {
    root.classList.add("is-immersive");
    document.body.classList.add("is-locked");
    syncFullscreen();
    announce("Pantalla completa. Pulsa Escape para salir.");
  }

  function exitImmersive() {
    root.classList.remove("is-immersive");
    document.body.classList.remove("is-locked");
    syncFullscreen();
  }

  function requestFullscreen() {
    if (isIOS()) {
      enterImmersive();
      return;
    }
    var request = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!request) {
      enterImmersive();
      return;
    }
    try {
      var result = request.call(root, { navigationUI: "hide" });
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
    if (nativeFullscreen()) {
      var exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) {
        try {
          exit.call(document);
        } catch (error) {}
      }
    }
    if (isImmersive()) exitImmersive();
    syncFullscreen();
  }

  function onKeyDown(event) {
    if (!state.playing || event.altKey || event.ctrlKey || event.metaKey) return;
    var tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select") return;

    if (!state.answered) {
      var key = String(event.key || "").toLowerCase();
      var idx = -1;
      if (key >= "1" && key <= "4") idx = Number(key) - 1;
      else if (key.length === 1 && key >= "a" && key <= "d") idx = key.charCodeAt(0) - 97;
      if (idx >= 0 && idx < QUESTIONS[state.index].options.length) {
        event.preventDefault();
        choose(idx);
      }
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      var targetTag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : "";
      if (targetTag === "button" || targetTag === "a") return;
      event.preventDefault();
      nextQuestion();
    }
  }

  buildDecor();
  paintBest();
  paintScore();
  paintTrack();

  if (els.begin) els.begin.addEventListener("click", startGame);
  if (els.restart) els.restart.addEventListener("click", startGame);
  if (els.again) els.again.addEventListener("click", startGame);
  if (els.next) els.next.addEventListener("click", nextQuestion);

  if (els.fullscreen) {
    els.fullscreen.addEventListener("click", function () {
      if (nativeFullscreen() || isImmersive()) exitFullscreen();
      else requestFullscreen();
    });
  }

  document.addEventListener("fullscreenchange", syncFullscreen);
  document.addEventListener("webkitfullscreenchange", syncFullscreen);
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (isImmersive()) {
      exitImmersive();
      return;
    }
    if (nativeFullscreen()) exitFullscreen();
  });
  document.addEventListener("keydown", onKeyDown);

  window.DAKARA_QUIZ_READY = true;
})();
