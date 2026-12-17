/* DAKARA Entertainment — Arcade web: Reto Verde
   Cuestionario sobre los ODS con packs temáticos y una curiosidad tras cada
   respuesta. Datos: Informe de los Objetivos de Desarrollo Sostenible 2026
   (ONU, julio de 2026) y umbral de pobreza del Banco Mundial (2025). */
(function () {
  "use strict";

  var root = document.querySelector("[data-quiz-game]");
  if (!root) return;

  var fx = window.DAKARA_FX || {
    play: function () {},
    burst: function () {},
    confetti: function () {},
    callout: function () {},
    trapFocus: function () {}
  };

  var STORE_KEY = "dakara-reto-verde-best-v2";
  var LEGACY_KEY = "dakara-reto-verde-best-v1";

  var ODS_COLORS = [
    "#e5243b", "#dda63a", "#4c9f38", "#c5192d", "#ff3a21", "#26bde2",
    "#fcc30b", "#a21942", "#fd6925", "#dd1367", "#fd9d24", "#bf8b2e",
    "#3f7e44", "#0a97d9", "#56c02b", "#00689d", "#19486a"
  ];

  var QUESTIONS = {
    poverty: {
      ods: 1,
      name: "Fin de la pobreza",
      color: "#e5243b",
      question: "¿Qué proporción de la población mundial vive todavía en pobreza extrema?",
      options: ["1 de cada 100 personas", "1 de cada 10 personas", "1 de cada 3 personas", "1 de cada 2 personas"],
      correct: 1,
      fact: "El umbral internacional de pobreza extrema se elevó en junio de 2025 de 2,15 a 3 dólares al día (PPA 2021). Bajo esa nueva línea, unos 808 millones de personas —el 9,9 % del mundo— vivían en pobreza extrema en 2025. Más de tres cuartas partes se concentran en África Subsahariana o en países frágiles y afectados por conflictos.",
      source: "Informes ODS 2025 y 2026 · Naciones Unidas"
    },
    "food-insecurity": {
      ods: 2,
      name: "Hambre cero",
      color: "#dda63a",
      question: "¿Cuántas personas sufrieron inseguridad alimentaria moderada o grave en 2024?",
      options: ["Unos 230 millones", "Unos 800 millones", "Unos 2.300 millones", "Unos 5.100 millones"],
      correct: 2,
      fact: "Son casi 3 de cada 10 personas en el mundo. El hambre bajó al 8,2 % de la población en 2024 (entre 638 y 720 millones de personas), pero la inseguridad alimentaria sigue muy por encima de 2015, cuando afectaba a unos 1.600 millones.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    education: {
      ods: 4,
      name: "Educación de calidad",
      color: "#c5192d",
      question: "¿Cuántos niños y jóvenes siguen fuera de la escuela en el mundo?",
      options: ["273 millones", "73 millones", "27 millones", "573 millones"],
      correct: 0,
      fact: "Además, una de cada cinco personas de entre 15 y 24 años ni estudia, ni trabaja, ni se forma. Y los jóvenes tienen casi cuatro veces más probabilidades de estar desempleados que los adultos.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    gender: {
      ods: 5,
      name: "Igualdad de género",
      color: "#ff3a21",
      question: "¿Qué porcentaje de los escaños parlamentarios del mundo ocupan mujeres?",
      options: ["17,4 %", "37,4 %", "27,4 %", "47,4 %"],
      correct: 2,
      fact: "En 2015 era el 22,3 %: el avance existe, pero es lento. El informe de 2026 advierte de que ninguna de las metas de igualdad de género va camino de cumplirse en 2030, y una de cada cinco personas sigue sufriendo discriminación a diario.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "water-safe": {
      ods: 6,
      name: "Agua limpia y saneamiento",
      color: "#26bde2",
      question: "¿Qué porcentaje de la población mundial tenía acceso a agua potable gestionada de forma segura en 2024?",
      options: ["54 %", "64 %", "94 %", "74 %"],
      correct: 3,
      fact: "Entre 2015 y 2024, 961 millones de personas ganaron acceso a agua potable segura, pero unos 2.100 millones siguen sin ella. Ese mismo año, el 58 % tenía saneamiento gestionado de forma segura y el 80 % servicios básicos de higiene.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "water-agri": {
      ods: 6,
      name: "Agua limpia y saneamiento",
      color: "#26bde2",
      question: "¿Qué sector se lleva la mayor parte de las extracciones de agua dulce del mundo?",
      options: ["La industria", "La agricultura", "Los hogares", "La producción de energía"],
      correct: 1,
      fact: "La agricultura concentra el 72 % de las extracciones de agua dulce y es también el sector menos eficiente: genera 0,7 dólares por metro cúbico, frente a 115,5 del sector servicios. Aun así, es el que más ha mejorado su eficiencia hídrica desde 2015 (+39 %).",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "water-stress": {
      ods: 6,
      name: "Agua limpia y saneamiento",
      color: "#26bde2",
      question: "¿Qué porcentaje de los recursos de agua dulce del mundo se extrae cada año?",
      options: ["8 %", "18 %", "38 %", "58 %"],
      correct: 1,
      fact: "El promedio global es del 18 %, pero supera el 75 % en el norte de África y Asia occidental y en Asia central y meridional. Alrededor del 10 % de la población vive en países con estrés hídrico alto o crítico, y en casi la mitad de los países los caudales mínimos de los ríos han disminuido.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "energy-electricity": {
      ods: 7,
      name: "Energía asequible y no contaminante",
      color: "#fcc30b",
      question: "¿Qué porcentaje de la población mundial tiene acceso a la electricidad?",
      options: ["92 %", "82 %", "72 %", "99 %"],
      correct: 0,
      fact: "En 2024 la electricidad llegaba al 92 % del mundo, pero 655 millones de personas seguían sin acceso. El 86 % de ellas vive en África Subsahariana. Además, más del 30 % de la electricidad consumida en 2023 procedía de renovables.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "energy-renewables": {
      ods: 7,
      name: "Energía asequible y no contaminante",
      color: "#fcc30b",
      question: "¿Qué porcentaje del consumo final de energía del mundo vino de renovables en 2023?",
      options: ["8 %", "18 %", "28 %", "48 %"],
      correct: 1,
      fact: "La electricidad es el sector más avanzado: más del 30 % de la electricidad consumida en 2023 fue renovable. La calefacción llegó al 21,4 % y el transporte solo al 4,3 %. La capacidad renovable instalada alcanzó los 544 vatios por persona en 2024.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "energy-cooking": {
      ods: 7,
      name: "Energía asequible y no contaminante",
      color: "#fcc30b",
      question: "¿Qué porcentaje de la población mundial cocinaba con combustibles y tecnologías limpias en 2024?",
      options: ["45 %", "55 %", "75 %", "95 %"],
      correct: 2,
      fact: "El acceso subió 11 puntos desde 2015 y hay 1.000 millones de personas menos que en 2010 dependiendo de combustibles contaminantes. Aun así, en África Subsahariana solo el 22 % tiene acceso, y se prevé que 1.800 millones de personas sigan sin él en 2030.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    slums: {
      ods: 11,
      name: "Ciudades y comunidades sostenibles",
      color: "#fd9d24",
      question: "¿Cuántas personas viven en barrios marginales o asentamientos informales?",
      options: ["160 millones", "1.160 millones", "560 millones", "2.160 millones"],
      correct: 1,
      fact: "Es aproximadamente una de cada cuatro personas que vive en zonas urbanas del planeta: unos 1.160 millones de personas comparten ciudades pensadas para muchas menos.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    ewaste: {
      ods: 12,
      name: "Producción y consumo responsables",
      color: "#bf8b2e",
      question: "¿Cuántos residuos electrónicos se generaron en el mundo en 2023?",
      options: ["6,5 millones de toneladas", "19,5 millones de toneladas", "65 millones de toneladas", "165 millones de toneladas"],
      correct: 2,
      fact: "Equivale a 8,1 kg por habitante y es uno de los flujos de residuos que más rápido crece. Solo 15,5 millones de toneladas se reciclaron formalmente: menos de una cuarta parte.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "food-waste": {
      ods: 12,
      name: "Producción y consumo responsables",
      color: "#bf8b2e",
      question: "¿Qué porcentaje de los alimentos disponibles en el mundo se desperdició en comercio, restauración y hogares en 2022?",
      options: ["5 %", "10 %", "40 %", "19 %"],
      correct: 3,
      fact: "Fueron 1.050 millones de toneladas, unos 132 kg por persona, mientras el hambre afectaba al 8,2 % de la población en 2024. Sumado a las pérdidas de la cadena de suministro, la comida que no se consume genera hasta un 10 % de las emisiones mundiales de gases de efecto invernadero.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "material-footprint": {
      ods: 12,
      name: "Producción y consumo responsables",
      color: "#bf8b2e",
      question: "¿Cuántos materiales consumió la economía mundial en 2022?",
      options: ["15.100 millones de toneladas", "45.100 millones de toneladas", "115.100 millones de toneladas", "315.100 millones de toneladas"],
      correct: 2,
      fact: "El consumo mundial de materiales pasó de 92.100 a 115.100 millones de toneladas entre 2015 y 2022, un 25 % más, y el consumo por persona subió de 12,3 a 14,4 toneladas. Desacoplar el crecimiento económico del uso de recursos sigue siendo una asignatura pendiente.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "materials-inequality": {
      ods: 12,
      name: "Producción y consumo responsables",
      color: "#bf8b2e",
      question: "¿Qué parte de los materiales del mundo consume la mitad más rica de la población?",
      options: ["20 %", "50 %", "65 %", "80 %"],
      correct: 3,
      fact: "La mitad de la población mundial que vive en países de renta alta consume el 80 % de todos los materiales del planeta. El consumo total no deja de crecer: un 25 % entre 2015 y 2022.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "food-loss": {
      ods: 12,
      name: "Producción y consumo responsables",
      color: "#bf8b2e",
      question: "¿Qué porcentaje de los alimentos producidos se perdió entre la cosecha y el comercio minorista en 2023?",
      options: ["3,3 %", "13,3 %", "33,3 %", "53,3 %"],
      correct: 1,
      fact: "A esa pérdida se suma el desperdicio en comercio, restauración y hogares, equivalente al 19 % de los alimentos disponibles en 2022. Juntos generan hasta un 10 % de las emisiones mundiales de gases de efecto invernadero y casi un billón de dólares de pérdidas al año.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "fossil-subsidies": {
      ods: 12,
      name: "Producción y consumo responsables",
      color: "#bf8b2e",
      question: "¿A cuánto ascendieron los subsidios mundiales a los combustibles fósiles en 2024?",
      options: ["92.000 millones de dólares", "421.000 millones de dólares", "921.000 millones de dólares", "1,66 billones de dólares"],
      correct: 2,
      fact: "Cayeron un 10 % respecto a 2023, el segundo descenso consecutivo desde el máximo de 1,66 billones de 2022, pero siguen muy por encima del mínimo prepandemia de 402.000 millones en 2020. La ONU los considera una barrera estructural para la transición energética.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "climate-temp": {
      ods: 13,
      name: "Acción por el clima",
      color: "#3f7e44",
      question: "¿Cuánto se calentó el planeta en 2025 respecto a los niveles preindustriales?",
      options: ["1,43 °C", "0,43 °C", "2,43 °C", "3,43 °C"],
      correct: 0,
      fact: "2025 fue el segundo o tercer año más cálido jamás registrado, con unos 1,43 °C por encima de la era preindustrial. El récord sigue en 2024, con 1,55 °C: fue el primer año que superó el umbral de 1,5 °C. La década 2015-2025 fue la más calurosa de la historia.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "climate-emissions": {
      ods: 13,
      name: "Acción por el clima",
      color: "#3f7e44",
      question: "¿Cuántos gases de efecto invernadero emitió el mundo en 2024?",
      options: ["37,7 gigatoneladas de CO₂ equivalente", "47,7 gigatoneladas de CO₂ equivalente", "57,7 gigatoneladas de CO₂ equivalente", "77,7 gigatoneladas de CO₂ equivalente"],
      correct: 2,
      fact: "Las emisiones globales marcaron un récord de 57,7 gigatoneladas de CO₂ equivalente en 2024, un 2,3 % más que en 2023. Si todos los países cumplen sus promesas actuales, el calentamiento llegaría a 2,3-2,5 °C este siglo; con las políticas vigentes, a 2,8 °C.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "ocean-protected": {
      ods: 14,
      name: "Vida submarina",
      color: "#0a97d9",
      question: "¿Qué porcentaje del océano estaba protegido en abril de 2026?",
      options: ["8,4 %", "10 %", "18,4 %", "30 %"],
      correct: 1,
      fact: "La cobertura superó el 10 % en abril de 2026, seis años después del plazo fijado para 2020. La meta es proteger el 30 % del océano en 2030, así que la superficie protegida tendría que triplicarse en cuatro años. En alta mar solo está protegido el 1,66 %.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    coral: {
      ods: 14,
      name: "Vida submarina",
      color: "#0a97d9",
      question: "¿Qué porcentaje de los corales formadores de arrecifes de aguas cálidas está en alto riesgo de extinción?",
      options: ["14 %", "24 %", "44 %", "64 %"],
      correct: 2,
      fact: "El riesgo pasó del 33 % en 2008 al 44 % en 2025. El cuarto episodio mundial de blanqueamiento de corales, que afectó al 84 % de los arrecifes de 83 países y territorios, probablemente terminó a mediados de 2025. Casi 1.000 millones de personas dependen de los arrecifes.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "forest-loss": {
      ods: 15,
      name: "Vida de ecosistemas terrestres",
      color: "#56c02b",
      question: "¿Cuánta superficie forestal ha perdido el mundo desde 2015?",
      options: ["41.000 hectáreas", "410.000 hectáreas", "4,1 millones de hectáreas", "41 millones de hectáreas"],
      correct: 3,
      fact: "Los bosques cubren hoy el 31,8 % de la tierra firme, frente al 33,3 % en 1990, aunque el ritmo de pérdida neta se ha reducido a más de la mitad desde los años noventa. El 55 % de la superficie forestal está bajo planes de gestión a largo plazo.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    species: {
      ods: 15,
      name: "Vida de ecosistemas terrestres",
      color: "#56c02b",
      question: "¿Cuántas especies están amenazadas de extinción en el mundo?",
      options: ["4.860", "48.600", "148.600", "486.000"],
      correct: 1,
      fact: "Más de 48.600 especies están en peligro de extinción y el Índice de la Lista Roja cayó de 0,80 en 1993 a menos de 0,75 en 2025. Los corales son el grupo que más rápido se deteriora. América Latina, África Subsahariana y el Sudeste Asiático han perdido cada una más del 14 % de sus bosques desde 1990.",
      source: "Informe ODS 2026 · Naciones Unidas"
    },
    "youth-neet": {
      ods: 8,
      name: "Trabajo decente y crecimiento económico",
      color: "#a21942",
      question: "¿Qué proporción de jóvenes de 15 a 24 años ni estudia, ni trabaja, ni se forma?",
      options: ["1 de cada 20", "1 de cada 10", "1 de cada 5", "1 de cada 2"],
      correct: 2,
      fact: "Una de cada cinco personas jóvenes está fuera del empleo, la educación y la formación, y los jóvenes tienen casi cuatro veces más probabilidades de estar desempleados que los adultos. El desempleo global, en cambio, estaba en un mínimo histórico del 4,9 % en 2025.",
      source: "Informe ODS 2026 · Naciones Unidas"
    }
  };

  var PACKS = [
    {
      id: "agenda",
      name: "Agenda 2030",
      meta: "12 preguntas · todos los ODS",
      colors: ODS_COLORS,
      ids: [
        "poverty", "food-insecurity", "education", "gender", "water-safe",
        "energy-electricity", "slums", "ewaste", "food-waste",
        "climate-temp", "ocean-protected", "forest-loss"
      ]
    },
    {
      id: "agua",
      name: "Agua y energía",
      meta: "6 preguntas · ODS 6 y 7",
      colors: ["#26bde2", "#0a97d9", "#fcc30b", "#ffd84d"],
      ids: [
        "water-safe", "water-agri", "water-stress",
        "energy-electricity", "energy-renewables", "energy-cooking"
      ]
    },
    {
      id: "consumo",
      name: "Consumo y residuos",
      meta: "6 preguntas · ODS 12",
      colors: ["#bf8b2e", "#dda63a", "#ff6b5e"],
      ids: [
        "material-footprint", "materials-inequality", "ewaste",
        "food-loss", "food-waste", "fossil-subsidies"
      ]
    },
    {
      id: "clima",
      name: "Clima y naturaleza",
      meta: "6 preguntas · ODS 13, 14 y 15",
      colors: ["#3f7e44", "#0a97d9", "#56c02b", "#79e2ff"],
      ids: [
        "climate-temp", "climate-emissions", "ocean-protected",
        "coral", "forest-loss", "species"
      ]
    },
    {
      id: "personas",
      name: "Personas y sociedad",
      meta: "6 preguntas · derechos y bienestar",
      colors: ["#e5243b", "#dda63a", "#c5192d", "#ff3a21", "#a21942", "#fd9d24"],
      ids: [
        "poverty", "food-insecurity", "education", "gender",
        "slums", "youth-neet"
      ]
    }
  ];

  var LETTERS = ["A", "B", "C", "D"];

  var els = {
    stage: root.querySelector("[data-quiz-stage]"),
    start: root.querySelector("[data-quiz-start]"),
    begin: root.querySelector("[data-quiz-begin]"),
    packs: root.querySelector("[data-quiz-packs]"),
    introMeta: root.querySelector("[data-quiz-intro-meta]"),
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
    endTotal: root.querySelector("[data-quiz-end-total]"),
    endStars: root.querySelector("[data-quiz-end-stars]"),
    endMsg: root.querySelector("[data-quiz-end-msg]"),
    endBest: root.querySelector("[data-quiz-end-best]"),
    again: root.querySelector("[data-quiz-again]"),
    progress: root.querySelector("[data-quiz-progress]"),
    score: root.querySelector("[data-quiz-score]"),
    best: root.querySelector("[data-quiz-best]"),
    endRing: root.querySelector("[data-quiz-end-ring]"),
    endRingText: root.querySelector("[data-quiz-end-ring-text]"),
    reviewOpen: root.querySelector("[data-quiz-review-open]"),
    review: root.querySelector("[data-quiz-review]"),
    reviewTitle: root.querySelector("[data-quiz-review-title]"),
    reviewList: root.querySelector("[data-quiz-review-list]"),
    reviewBack: root.querySelector("[data-quiz-review-back]"),
    reviewPacks: root.querySelector("[data-quiz-review-packs]"),
    track: root.querySelector("[data-quiz-track]"),
    status: root.querySelector("[data-quiz-status]"),
    fullscreen: root.querySelector("[data-quiz-fullscreen]"),
    fullscreenLabel: root.querySelector("[data-quiz-fullscreen-label]")
  };
  var packsButtons = Array.prototype.slice.call(root.querySelectorAll("[data-quiz-packs-button]"));

  if (!els.stage || !els.play || !els.options) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var state = {
    packId: PACKS[0].id,
    index: 0,
    score: 0,
    answered: false,
    playing: false,
    order: [],
    optOrder: [0, 1, 2, 3],
    wrong: [],
    streak: 0
  };
  var best = readBest();
  var segments = [];

  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  function packById(id) {
    for (var i = 0; i < PACKS.length; i += 1) {
      if (PACKS[i].id === id) return PACKS[i];
    }
    return PACKS[0];
  }

  function currentPack() {
    return packById(state.packId);
  }

  function runIds() {
    return state.order && state.order.length ? state.order : currentPack().ids;
  }

  function currentQuestions() {
    return runIds().map(function (id) {
      return QUESTIONS[id];
    });
  }

  function totalFor(pack) {
    return pack.ids.length;
  }

  function readBest() {
    var data = null;
    try {
      data = JSON.parse(window.localStorage.getItem(STORE_KEY) || "null");
    } catch (error) {}
    if (!data || typeof data !== "object" || Array.isArray(data)) data = {};
    if (!Object.keys(data).length) {
      try {
        var legacy = JSON.parse(window.localStorage.getItem(LEGACY_KEY) || "null");
        if (legacy && isFinite(legacy.score)) {
          data.agenda = Number(legacy.score);
        }
      } catch (error) {}
    }
    return data;
  }

  function bestFor(pack) {
    var value = Number(best[pack.id]);
    if (!isFinite(value)) value = 0;
    return Math.max(0, Math.min(totalFor(pack), value));
  }

  function saveBest(pack, score) {
    var record = score > bestFor(pack);
    if (record) {
      best[pack.id] = score;
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(best));
      } catch (error) {}
    }
    paintBest();
    return record;
  }

  function paintBest() {
    var pack = currentPack();
    if (els.best) els.best.textContent = bestFor(pack) + "/" + totalFor(pack);
  }

  function announce(message) {
    if (els.status) els.status.textContent = message;
  }

  function packGradient(pack) {
    var list = pack.colors && pack.colors.length ? pack.colors : [pack.colors || "#c8ff3e"];
    if (list.length === 1) return "linear-gradient(90deg," + list[0] + "," + list[0] + ")";
    return "linear-gradient(90deg," + list.join(",") + ")";
  }

  function buildPacks() {
    if (!els.packs) return;
    var html = "";
    for (var i = 0; i < PACKS.length; i += 1) {
      var pack = PACKS[i];
      html +=
        '<button class="quiz-pack' + (i === 0 ? " quiz-pack--wide" : "") + '" type="button" ' +
        'data-quiz-pack="' + pack.id + '" aria-pressed="' +
        (pack.id === state.packId ? "true" : "false") + '" ' +
        'style="--pack-gradient:' + packGradient(pack) + '">' +
        '<span class="quiz-pack__bar" aria-hidden="true"></span>' +
        '<span class="quiz-pack__body">' +
        '<span class="quiz-pack__name">' + pack.name + "</span>" +
        '<span class="quiz-pack__meta">' + pack.meta + "</span>" +
        "</span></button>";
    }
    els.packs.innerHTML = html;
    Array.prototype.forEach.call(els.packs.querySelectorAll("[data-quiz-pack]"), function (btn) {
      btn.addEventListener("click", function () {
        selectPack(btn.getAttribute("data-quiz-pack"));
      });
    });
  }

  function paintPacks() {
    var pack = currentPack();
    if (els.packs) {
      Array.prototype.forEach.call(els.packs.querySelectorAll("[data-quiz-pack]"), function (btn) {
        btn.setAttribute("aria-pressed", String(btn.getAttribute("data-quiz-pack") === pack.id));
      });
    }
    if (els.introMeta) {
      els.introMeta.textContent =
        totalFor(pack) + " preguntas · Datos: Informe ODS 2026 · Naciones Unidas";
    }
  }

  function selectPack(id) {
    state.packId = packById(id).id;
    state.order = [];
    paintPacks();
    paintBest();
    if (!state.playing) {
      buildTrack();
      paintTrack();
    }
  }

  function buildTrack() {
    if (!els.track) return;
    var ids = runIds();
    var html = "";
    for (var i = 0; i < ids.length; i += 1) {
      var item = QUESTIONS[ids[i]];
      html += '<span class="quiz-seg" style="--seg:' + item.color + '"></span>';
    }
    els.track.innerHTML = html;
    segments = Array.prototype.slice.call(els.track.children);
  }

  function paintScore() {
    var total = totalFor(currentPack());
    var shown = state.playing || state.index > 0 ? state.index + 1 : 0;
    if (els.progress) els.progress.textContent = Math.min(shown, total) + "/" + total;
    if (els.score) els.score.textContent = String(state.score);
  }

  function paintTrack() {
    for (var i = 0; i < segments.length; i += 1) {
      segments[i].classList.toggle("is-current", state.playing && i === state.index);
    }
  }

  function renderQuestion() {
    var questions = currentQuestions();
    var item = questions[state.index];
    var total = questions.length;
    var pack = currentPack();
    state.answered = false;
    var optOrder = shuffle(
      item.options.map(function (_, index) {
        return index;
      })
    );
    state.optOrder = optOrder;

    els.stage.style.setProperty("--quiz-accent", item.color);
    if (els.goal) {
      els.goal.textContent = "ODS " + item.ods + " · " + item.name;
      els.goal.style.setProperty("--quiz-accent", item.color);
    }
    if (els.count) {
      els.count.textContent = pack.name + " · Pregunta " + (state.index + 1) + " de " + total;
    }
    if (els.question) els.question.textContent = item.question;

    var html = "";
    for (var i = 0; i < item.options.length; i += 1) {
      html +=
        '<button class="quiz-option" type="button" data-quiz-option="' + i + '" style="--opt-i:' + i + '">' +
        '<span class="quiz-option__key" aria-hidden="true">' + LETTERS[i] + "</span>" +
        '<span class="quiz-option__text">' + item.options[optOrder[i]] + "</span>" +
        '<span class="quiz-option__mark" aria-hidden="true"></span>' +
        "</button>";
    }
    els.options.innerHTML = html;
    Array.prototype.forEach.call(els.options.querySelectorAll("[data-quiz-option]"), function (btn) {
      btn.addEventListener("click", function () {
        choose(Number(btn.getAttribute("data-quiz-option")));
      });
    });

    var card = els.stage.querySelector(".quiz-card");
    if (card && !reduceMotion) {
      card.classList.remove("is-entering");
      void card.offsetWidth;
      card.classList.add("is-entering");
    }

    if (els.fact) els.fact.hidden = true;
    if (els.next) {
      els.next.textContent = state.index === total - 1 ? "Ver resultado" : "Siguiente pregunta";
    }
    paintScore();
    paintBest();
    paintTrack();
    announce("Pregunta " + (state.index + 1) + " de " + total + ".");

    var first = els.options.querySelector(".quiz-option");
    if (first) first.focus({ preventScroll: true });
  }

  function choose(picked) {
    if (!state.playing || state.answered) return;
    var questions = currentQuestions();
    var item = questions[state.index];
    var order = state.optOrder;
    state.answered = true;
    var correct = order[picked] === item.correct;
    if (correct) state.score += 1;
    state.streak = correct ? state.streak + 1 : 0;

    var buttons = els.options.querySelectorAll(".quiz-option");
    Array.prototype.forEach.call(buttons, function (btn, idx) {
      var original = order[idx];
      btn.disabled = true;
      var mark = btn.querySelector(".quiz-option__mark");
      if (original === item.correct) {
        btn.classList.add("is-correct");
        if (mark) mark.textContent = "✓";
      } else if (idx === picked) {
        btn.classList.add("is-wrong");
        if (mark) mark.textContent = "✕";
      } else {
        btn.classList.add("is-dim");
      }
    });

    if (!correct) {
      state.wrong.push({
        id: runIds()[state.index],
        question: item.question,
        correct: item.options[item.correct],
        fact: item.fact,
        source: item.source
      });
    }

    if (segments[state.index]) {
      segments[state.index].classList.add(correct ? "is-correct" : "is-wrong");
    }

    if (correct) {
      fx.play("correct");
      var chosenBtn = buttons[picked];
      if (chosenBtn) {
        var rect = chosenBtn.getBoundingClientRect();
        fx.burst(els.stage, rect.left + rect.width / 2, rect.top + rect.height / 2, {
          colors: [item.color, "#c8ff3e", "#fff6e8"],
          count: 18
        });
      }
      if (state.streak >= 2) {
        fx.callout(els.stage, "¡Racha ×" + state.streak + "!", { color: item.color, top: 16 });
      }
    } else {
      fx.play("wrong");
    }

    if (els.factText) els.factText.textContent = item.fact;
    if (els.factSource) els.factSource.textContent = "Fuente: " + item.source;
    if (els.fact) els.fact.hidden = false;

    paintScore();
    announce(
      correct
        ? "¡Correcto! Sumas un acierto." + (state.streak >= 2 ? " Racha de " + state.streak + "." : "")
        : "Incorrecto. La respuesta correcta es «" + item.options[item.correct] + "»."
    );

    if (els.next) els.next.focus({ preventScroll: true });
  }

  function nextQuestion() {
    if (!state.playing || !state.answered) return;
    var total = totalFor(currentPack());
    if (state.index >= total - 1) {
      finish();
      return;
    }
    state.index += 1;
    renderQuestion();
  }

  function starsFor(score, total) {
    var ratio = total > 0 ? score / total : 0;
    var earned = ratio === 1 ? 3 : ratio >= 0.75 ? 2 : ratio >= 0.5 ? 1 : 0;
    var out = "";
    for (var i = 0; i < 3; i += 1) {
      out += '<span class="' + (i < earned ? "" : "is-off") + '">★</span>';
    }
    return out;
  }

  function finish() {
    state.playing = false;
    var pack = currentPack();
    var total = totalFor(pack);
    var record = saveBest(pack, state.score);
    var ratio = state.score / total;
    var title = "Toca repasar la Agenda 2030";
    var message = "Cada dato es una pista para mirar el mundo con más criterio. Prueba otro pack o repite este para subir los aciertos.";
    if (ratio === 1) {
      title = "¡Pack completado!";
      message = "Pleno al pack «" + pack.name + "». Ya no hay curiosidad que se te escape: ahora toca contárselo a alguien.";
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

    if (els.endKicker) els.endKicker.textContent = record ? "Nuevo récord del pack" : "Resultado del pack";
    if (els.endTitle) els.endTitle.textContent = title;
    if (els.endScore) els.endScore.textContent = String(state.score);
    if (els.endTotal) els.endTotal.textContent = "/ " + total + " aciertos";
    if (els.endStars) els.endStars.innerHTML = starsFor(state.score, total);
    if (els.endMsg) els.endMsg.textContent = message;
    if (els.endBest) {
      els.endBest.textContent = record
        ? "Guardado tu mejor resultado de «" + pack.name + "»: " + state.score + " de " + total + "."
        : "Récord de «" + pack.name + "»: " + bestFor(pack) + " de " + total + ".";
    }

    if (els.endRing) {
      els.endRing.style.setProperty("--ratio", String(ratio));
      els.endRing.style.setProperty("--ring-color", (pack.colors && pack.colors[0]) || "#c8ff3e");
    }
    if (els.endRingText) els.endRingText.textContent = Math.round(ratio * 100) + "%";
    if (els.reviewOpen) els.reviewOpen.hidden = state.wrong.length === 0;
    if (els.review) els.review.hidden = true;

    if (els.play) els.play.hidden = true;
    if (els.end) els.end.hidden = false;
    paintScore();
    paintBest();
    paintTrack();
    announce("Fin del pack " + pack.name + ". " + state.score + " de " + total + " aciertos.");
    if (els.again) els.again.focus({ preventScroll: true });
    fx.play("win");
    fx.confetti(els.stage, { colors: pack.colors });
  }

  function startGame() {
    state.index = 0;
    state.score = 0;
    state.answered = false;
    state.playing = true;
    state.order = shuffle(currentPack().ids.slice());
    state.optOrder = [0, 1, 2, 3];
    state.wrong = [];
    state.streak = 0;

    buildTrack();
    if (els.start) els.start.hidden = true;
    if (els.end) els.end.hidden = true;
    if (els.review) els.review.hidden = true;
    if (els.play) els.play.hidden = false;
    paintBest();
    renderQuestion();
  }

  function showIntro() {
    state.playing = false;
    state.index = 0;
    state.score = 0;
    state.answered = false;
    state.order = [];
    state.wrong = [];
    state.streak = 0;
    buildTrack();
    if (els.play) els.play.hidden = true;
    if (els.end) els.end.hidden = true;
    if (els.review) els.review.hidden = true;
    if (els.start) els.start.hidden = false;
    els.stage.style.removeProperty("--quiz-accent");
    paintPacks();
    paintScore();
    paintBest();
    paintTrack();
    announce("Elige un pack de preguntas.");
    var selected = els.packs && els.packs.querySelector('[aria-pressed="true"]');
    if (selected) selected.focus({ preventScroll: true });
  }

  function openReview() {
    if (!els.review) return;
    if (els.reviewList) {
      els.reviewList.innerHTML = "";
      state.wrong.forEach(function (item, index) {
        var li = document.createElement("li");
        li.className = "quiz-review__item";
        var num = document.createElement("span");
        num.className = "quiz-review__num";
        num.setAttribute("aria-hidden", "true");
        num.textContent = String(index + 1);
        var q = document.createElement("p");
        q.className = "quiz-review__q";
        q.textContent = item.question;
        var a = document.createElement("p");
        a.className = "quiz-review__a";
        var tag = document.createElement("span");
        tag.textContent = "Respuesta correcta";
        var b = document.createElement("b");
        b.textContent = item.correct;
        a.appendChild(tag);
        a.appendChild(b);
        var fact = document.createElement("p");
        fact.className = "quiz-review__fact";
        fact.textContent = item.fact;
        var src = document.createElement("p");
        src.className = "quiz-review__src";
        src.textContent = "Fuente: " + item.source;
        li.appendChild(num);
        li.appendChild(q);
        li.appendChild(a);
        li.appendChild(fact);
        li.appendChild(src);
        els.reviewList.appendChild(li);
      });
    }
    if (els.reviewTitle) {
      els.reviewTitle.textContent =
        "Falladas: " + state.wrong.length + " de " + totalFor(currentPack());
    }
    if (els.end) els.end.hidden = true;
    els.review.hidden = false;
    fx.play("click");
    if (els.reviewBack) els.reviewBack.focus({ preventScroll: true });
  }

  function closeReview() {
    if (!els.review) return;
    els.review.hidden = true;
    if (els.end) els.end.hidden = false;
    if (els.reviewOpen && !els.reviewOpen.hidden) els.reviewOpen.focus({ preventScroll: true });
    else if (els.again) els.again.focus({ preventScroll: true });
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
      if (idx >= 0 && idx < currentQuestions()[state.index].options.length) {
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

  buildPacks();
  paintPacks();
  paintBest();
  paintScore();
  buildTrack();
  paintTrack();

  if (els.begin) els.begin.addEventListener("click", startGame);
  if (els.again) els.again.addEventListener("click", startGame);
  if (els.next) els.next.addEventListener("click", nextQuestion);
  if (els.reviewOpen) els.reviewOpen.addEventListener("click", openReview);
  if (els.reviewBack) els.reviewBack.addEventListener("click", closeReview);
  if (els.reviewPacks) els.reviewPacks.addEventListener("click", showIntro);
  packsButtons.forEach(function (btn) {
    btn.addEventListener("click", showIntro);
  });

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
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Tab") return;
    var box = null;
    if (els.review && !els.review.hidden) box = els.review.querySelector('[role="dialog"]');
    else if (els.end && !els.end.hidden) box = els.end.querySelector('[role="dialog"]');
    else if (els.start && !els.start.hidden) box = els.start.querySelector('[role="dialog"]');
    if (box) fx.trapFocus(box, event);
  });
  document.addEventListener("keydown", onKeyDown);

  window.DAKARA_QUIZ_READY = true;
})();
