/* DAKARA Entertainment — Arcade web: Elige Verde
   Decisiones cotidianas con tres pilares (Planeta, Barrio y Bolsillo).
   Se juega deslizando la tarjeta, tocando una opción o con las flechas.
   Sin reloj: cada elección mueve los tres pilares; si uno llega a 0 se
   acaba la partida y si los tres llegan a 80 antes del día 15 se gana. */
(function () {
  "use strict";

  var root = document.querySelector("[data-ev-game]");
  if (!root) return;

  var fx = window.DAKARA_FX || {
    play: function () {},
    burst: function () {},
    confetti: function () {},
    callout: function () {},
    trapFocus: function () {}
  };

  var STORE_KEY = "dakara-elige-verde-best-v1";
  var START_VALUE = 50;
  var WIN_TARGET = 80;
  var DAY_LIMIT = 15;
  var LOW_VALUE = 25;

  var PILLARS = [
    { key: "planeta", name: "Planeta", icon: "🌱" },
    { key: "barrio", name: "Barrio", icon: "🏘️" },
    { key: "bolsillo", name: "Bolsillo", icon: "💸" }
  ];

  var TAG_COLORS = {
    "En casa": "#c8ff3e",
    "De compras": "#ffd84d",
    "En el barrio": "#79e2ff",
    "Movilidad": "#b9a8ff",
    "En el trabajo": "#ffb86b",
    "Con amigos": "#ff9ec4",
    "De viaje": "#8fe6c9"
  };

  /* CARDS:START */
  var CARDS = [
    {
      id: "mochila",
      tag: "De compras",
      emoji: "🎒",
      text: "Se rompió la cremallera de tu mochila. ¿La llevas a arreglar o compras una nueva?",
      options: [
        {
          label: "La llevo a arreglar",
          outcome: "La costurera del barrio la deja como nueva por unos pocos euros.",
          fact: "Según la ONU, la moda genera entre el 2 % y el 8 % de las emisiones mundiales de gases de efecto invernadero.",
          d: [13, 6, -10]
        },
        {
          label: "Compro una nueva",
          outcome: "Estrenas mochila hoy mismo; la vieja se queda en el armario.",
          fact: "Cada año se fabrican más de 100.000 millones de prendas en el mundo.",
          d: [-11, 0, -5]
        }
      ]
    },
    {
      id: "ducha",
      tag: "En casa",
      emoji: "🚿",
      text: "Después de un día largo, ¿baño de inmersión o ducha de cinco minutos?",
      options: [
        {
          label: "Ducha corta",
          outcome: "Cinco minutos bastan para salir como nuevo.",
          fact: "Una ducha de cinco minutos gasta unos 50 litros; llenar la bañera, entre 150 y 250.",
          d: [10, 0, 6]
        },
        {
          label: "Baño largo",
          outcome: "Sales como nuevo, con el agua y el gas por las nubes.",
          fact: "Calentar toda esa agua también consume energía, casi siempre de gas.",
          d: [-10, 0, -6]
        }
      ]
    },
    {
      id: "bombilla",
      tag: "En casa",
      emoji: "💡",
      text: "Se fundió la bombilla del pasillo. En la tienda hay dos: LED o halógena.",
      options: [
        {
          label: "LED",
          outcome: "Cuesta más hoy, pero dura años y gasta una quinta parte.",
          fact: "Una bombilla LED consume hasta un 80 % menos y dura hasta 25 veces más que una halógena.",
          d: [10, 0, 6]
        },
        {
          label: "Halógena",
          outcome: "La pagas por muy poco y la luz vuelve enseguida.",
          fact: "Las halógenas aprovechan peor la electricidad: gran parte se escapa como calor.",
          d: [-8, 0, 4]
        }
      ]
    },
    {
      id: "espera",
      tag: "En casa",
      emoji: "🔌",
      text: "Te vas de fin de semana. ¿Desenchufas los aparatos o los dejas en modo espera?",
      options: [
        {
          label: "Los desenchufo",
          outcome: "Un minuto por casa y te vas tranquilo.",
          fact: "Los aparatos en modo espera pueden suponer hasta un 10 % del consumo eléctrico de un hogar.",
          d: [8, 0, 6]
        },
        {
          label: "Los dejo así",
          outcome: "Total, por dos días no será tanto.",
          fact: "La tele, la consola o el router siguen gastando aunque parezcan apagados.",
          d: [-8, 0, -2]
        }
      ]
    },
    {
      id: "armario",
      tag: "De compras",
      emoji: "👕",
      text: "Hay rebajas de ropa. ¿Tres camisetas baratas o un repaso a tu armario?",
      options: [
        {
          label: "Repaso mi armario",
          outcome: "Aparecen camisetas que ni recordabas, y combinan.",
          fact: "Cada persona en la Unión Europea compra de media 26 kilos de ropa al año y tira 11.",
          d: [8, 0, 8]
        },
        {
          label: "Tres camisetas",
          outcome: "Estrenas look por poco dinero, aunque el armario revienta.",
          fact: "Fabricar una sola camiseta de algodón puede necesitar unos 2.700 litros de agua.",
          d: [-11, 0, -6]
        }
      ]
    },
    {
      id: "organica",
      tag: "En casa",
      emoji: "🍌",
      text: "Cáscaras, restos de comida y posos de café. ¿Van al contenedor marrón o todos al gris?",
      options: [
        {
          label: "Al marrón",
          outcome: "Separar los restos orgánicos llena menos la bolsa y da compost para los parques.",
          fact: "La materia orgánica enterrada en un vertedero genera metano, un gas que calienta mucho más que el CO₂.",
          d: [10, 3, 0]
        },
        {
          label: "Todo al gris",
          outcome: "Una sola bolsa, rápido y sin manchar la cocina.",
          fact: "En torno al 40 % de la basura de un hogar es materia orgánica que se puede aprovechar.",
          d: [-8, -3, 0]
        }
      ]
    },
    {
      id: "feos",
      tag: "De compras",
      emoji: "🍅",
      text: "El puesto del mercado vende tomates «feos», igual de buenos y más baratos. ¿Te llevas?",
      options: [
        {
          label: "Me llevo los feos",
          outcome: "Mismo sabor, menos precio y un tomate que no acaba en la basura.",
          fact: "En España se tiran más de 1.000 millones de kilos de comida al año.",
          d: [8, 2, 6]
        },
        {
          label: "Los perfectos",
          outcome: "La ensalada queda de foto.",
          fact: "En la Unión Europea se desperdician unos 59 millones de toneladas de alimentos al año.",
          d: [-6, 0, -3]
        }
      ]
    },
    {
      id: "bolsa",
      tag: "De compras",
      emoji: "🛍️",
      text: "Vas a hacer la compra sin bolsas. ¿Cargas con las de tela o compras de usar y tirar?",
      options: [
        {
          label: "Bolsas de tela",
          outcome: "Llenas el carro con las de tela que ya tienes en casa.",
          fact: "Una bolsa de tela tiene que usarse decenas de veces para tener menos impacto que una de plástico.",
          d: [10, 0, 2]
        },
        {
          label: "De usar y tirar",
          outcome: "Total, cuestan diez céntimos al final de la caja.",
          fact: "Millones de toneladas de plástico acaban cada año en los océanos; las bolsas ligeras son uno de los residuos más comunes.",
          d: [-8, 0, 0]
        }
      ]
    },
    {
      id: "agua-mesa",
      tag: "En el trabajo",
      emoji: "💧",
      text: "Reunión en la oficina: hay una fuente y una caja de botellines. ¿Qué llevas a la mesa?",
      options: [
        {
          label: "Vaso de la fuente",
          outcome: "Te sirves del grifo, en un vaso de verdad.",
          fact: "En España el agua de grifo es potable en la práctica totalidad de los municipios.",
          d: [10, 2, 6]
        },
        {
          label: "Botellín",
          outcome: "Cómodo, ya frío y sin levantarse.",
          fact: "Cada botellín suma envase, transporte y residuos que hay que gestionar.",
          d: [-8, 0, -5]
        }
      ]
    },
    {
      id: "trayecto",
      tag: "Movilidad",
      emoji: "🚲",
      text: "Tu trabajo está a tres kilómetros. ¿Cómo vas?",
      options: [
        {
          label: "Bici o a pie",
          outcome: "Sales con margen; llegas con el cuerpo despierto.",
          fact: "El transporte produce alrededor de una cuarta parte de las emisiones de gases de efecto invernadero de la Unión Europea.",
          d: [11, 5, 4]
        },
        {
          label: "En coche",
          outcome: "Diez minutos con música y calefacción.",
          fact: "Un coche particular emite mucho más CO₂ por pasajero que el bus, la bici o el tren.",
          d: [-13, -3, -6]
        }
      ]
    },
    {
      id: "lluvia",
      tag: "Movilidad",
      emoji: "🌧️",
      text: "El autobús pasa en diez minutos y llueve. ¿Esperas o pides un coche?",
      options: [
        {
          label: "Espero bajo techo",
          outcome: "Llegas algo más tarde, pero en el bus cabe mucha gente.",
          fact: "Un autobús urbano lleno lleva a decenas de personas con la huella de un solo viaje.",
          d: [10, 5, -2]
        },
        {
          label: "Pido un coche",
          outcome: "Cómodo y a la puerta, por unos euros más.",
          fact: "La mayoría de los coches que ves en hora punta llevan un solo ocupante.",
          d: [-10, -3, -3]
        }
      ]
    },
    {
      id: "solar",
      tag: "En el barrio",
      emoji: "🌳",
      text: "Hay un solar lleno de escombros en tu calle. El ayuntamiento pide ideas para gastar un presupuesto.",
      options: [
        {
          label: "Parque con huerto",
          outcome: "Lo cuidan entre todos los sábados; los críos ya tienen dónde jugar.",
          fact: "Los árboles y las zonas verdes bajan varios grados la temperatura de las calles en verano.",
          d: [14, 13, -12]
        },
        {
          label: "Parking de pago",
          outcome: "Deja ingresos cada mes y sitio para aparcar.",
          fact: "Un coche pasa de media más del 90 % del tiempo aparcado.",
          d: [-10, 2, 15]
        }
      ]
    },
    {
      id: "escaparate",
      tag: "En el barrio",
      emoji: "🏪",
      text: "El escaparate de la esquina puede cerrar. ¿Compras allí o ahorras pidiendo online?",
      options: [
        {
          label: "Compro en el barrio",
          outcome: "Pagas un poco más, pero la tienda sigue abierta y conoces a quien te atiende.",
          fact: "Cuando cierra el comercio de barrio, los vecinos pierden también un lugar de encuentro.",
          d: [3, 11, -10]
        },
        {
          label: "Pido online",
          outcome: "Más barato y te lo dejan en casa mañana.",
          fact: "Las devoluciones de compras online generan viajes de ida y vuelta que casi nadie ve.",
          d: [-6, -10, 13]
        }
      ]
    },
    {
      id: "fiesta",
      tag: "En el barrio",
      emoji: "🎉",
      text: "Cumpleaños en casa hasta tarde. Los vecinos de abajo madrugan.",
      options: [
        {
          label: "Aviso y bajo la música",
          outcome: "Invitas a los vecinos a una copa y a las doce, todos contentos.",
          fact: "La Organización Mundial de la Salud relaciona el ruido de noche con el estrés y el mal descanso.",
          d: [0, 11, -3]
        },
        {
          label: "La fiesta sigue",
          outcome: "Nadie te quita el cumpleaños, y que aguanten los de abajo.",
          fact: "Unas horas de música alta a las tantas pueden arruinar el sueño de toda una escalera.",
          d: [0, -11, 2]
        }
      ]
    },
    {
      id: "vecina",
      tag: "En el barrio",
      emoji: "👵",
      text: "La vecina del cuarto lleva dos días sin bajar la persiana.",
      options: [
        {
          label: "Llamo a su puerta",
          outcome: "Te pide que le compres pan; charláis un rato en el rellano.",
          fact: "La soledad no deseada afecta sobre todo a las personas mayores: un vecino atento puede ser su única red de apoyo.",
          d: [0, 11, -4]
        },
        {
          label: "Habrá salido",
          outcome: "No es asunto tuyo; bastante tienes con lo tuyo.",
          fact: "Un portal donde nadie se conoce es más frío y más inseguro para todos.",
          d: [0, -10, 0]
        }
      ]
    },
    {
      id: "libro",
      tag: "En el barrio",
      emoji: "📚",
      text: "El club de lectura necesita el libro del mes. ¿Lo compras o lo sacas de la biblioteca?",
      options: [
        {
          label: "De la biblioteca",
          outcome: "Reservas, esperas tu turno, lo devuelves y no ocupa sitio.",
          fact: "Un libro de biblioteca pasa por muchas manos sin fabricar un ejemplar nuevo para cada persona.",
          d: [6, 6, 6]
        },
        {
          label: "Lo compro",
          outcome: "Es tuyo para siempre y lo subrayas a gusto.",
          fact: "Fabricar papel nuevo consume madera, agua y energía.",
          d: [-6, 0, -8]
        }
      ]
    },
    {
      id: "movil",
      tag: "De compras",
      emoji: "📱",
      text: "La batería del móvil ya no llega a la tarde. Hay una oferta de un modelo nuevo.",
      options: [
        {
          label: "Cambio la batería",
          outcome: "Por una fracción del precio, el móvil aguanta otro tanto.",
          fact: "Un móvil reúne decenas de materiales distintos, como oro, cobre, cobalto o litio.",
          d: [11, 0, 8]
        },
        {
          label: "Móvil nuevo",
          outcome: "Estrenas cámara; el viejo se queda en un cajón.",
          fact: "En el mundo se generan más de 60 millones de toneladas de basura electrónica al año.",
          d: [-13, 0, -10]
        }
      ]
    },
    {
      id: "cafetera",
      tag: "En casa",
      emoji: "☕",
      text: "La cafetera hace un ruido raro. ¿La llevas al taller o compras una nueva?",
      options: [
        {
          label: "Al taller",
          outcome: "La reparación cuesta casi como una nueva, pero evita residuos y da trabajo al barrio.",
          fact: "Alargar la vida de un aparato ahorra todos los materiales y la energía que ya lleva dentro.",
          d: [10, 6, -8]
        },
        {
          label: "Una nueva",
          outcome: "Está en casa mañana y con garantía.",
          fact: "Muchos aparatos se estropean antes de lo que podrían durar; la ONU pide más derecho a reparar.",
          d: [-10, -2, 0]
        }
      ]
    },
    {
      id: "temporada",
      tag: "De compras",
      emoji: "🥬",
      text: "En el mercado hay fresas de temporada y otras que llegan en avión de la otra punta del mundo.",
      options: [
        {
          label: "De temporada",
          outcome: "Dulces, cercanas y sin dar la vuelta al mundo.",
          fact: "Comer de temporada evita invernaderos y cámaras frigoríficas que gastan mucha energía.",
          d: [10, 3, 6]
        },
        {
          label: "Las de avión",
          outcome: "Antojo de fresa en cualquier mes del año.",
          fact: "El avión es, con diferencia, el transporte que más emisiones genera por pasajero y kilómetro.",
          d: [-10, 0, -5]
        }
      ]
    },
    {
      id: "cena",
      tag: "Con amigos",
      emoji: "🍔",
      text: "Cena del grupo. ¿Menú con mucha carne o una opción con más vegetales?",
      options: [
        {
          label: "Más vegetales",
          outcome: "Lentejas, verduras y postre: nadie echa de menos la carne.",
          fact: "La ganadería ocupa la mayor parte de las tierras agrícolas del planeta, según la FAO.",
          d: [11, -2, 6]
        },
        {
          label: "Mucha carne",
          outcome: "Parrillada para todos, como siempre.",
          fact: "La carne de vacuno es uno de los alimentos que más emisiones genera por kilo.",
          d: [-11, 3, -3]
        }
      ]
    },
    {
      id: "regalo",
      tag: "Con amigos",
      emoji: "🎁",
      text: "Cumple de un amigo. ¿Le compras algo envuelto o le regalas una experiencia?",
      options: [
        {
          label: "Una experiencia",
          outcome: "Dos entradas para el cine y una tarde juntos.",
          fact: "Regalar tiempo compartido genera menos residuos que casi cualquier objeto.",
          d: [5, 10, -8]
        },
        {
          label: "Un regalo envuelto",
          outcome: "Papel de regalo, caja y un objeto que igual no necesitaba.",
          fact: "El envoltorio de un regalo dura minutos y acaba en la basura; puede volver a usarse.",
          d: [-5, 0, -2]
        }
      ]
    },
    {
      id: "ac",
      tag: "En casa",
      emoji: "❄️",
      text: "Hace un día de agosto terrible. ¿Aire acondicionado a tope o persianas y ventilador?",
      options: [
        {
          label: "Persianas y ventilador",
          outcome: "Bajas las persianas a mediodía y por la noche corre el aire.",
          fact: "Cada grado menos en el aire acondicionado puede encarecer la factura alrededor de un 7 %.",
          d: [10, -2, 6]
        },
        {
          label: "Aire a tope",
          outcome: "Se está de lujo, aunque las calles echen fuego.",
          fact: "El aire acondicionado calienta la calle y dispara el consumo eléctrico en verano.",
          d: [-10, 2, -6]
        }
      ]
    },
    {
      id: "tendedero",
      tag: "En casa",
      emoji: "🧺",
      text: "Acabas de lavar la ropa. ¿Al tendedero o a la secadora?",
      options: [
        {
          label: "Al tendedero",
          outcome: "Tarda más en secar, pero huele a aire y a sol.",
          fact: "La secadora es uno de los aparatos que más electricidad consume por uso en un hogar.",
          d: [8, 0, 6]
        },
        {
          label: "A la secadora",
          outcome: "Lista en una hora y sin tender.",
          fact: "Tender la ropa en vez de secarla con calor ahorra energía en cada colada.",
          d: [-8, 0, -5]
        }
      ]
    },
    {
      id: "termo",
      tag: "En el trabajo",
      emoji: "☕",
      text: "Vas a la cafetería a por un café para llevar. ¿Te llevas tu termo o coges un vaso de usar y tirar?",
      options: [
        {
          label: "Mi termo",
          outcome: "Te lo preparan en tu vaso reutilizable, sin vaso de papel.",
          fact: "Los vasos de papel llevan un recubrimiento de plástico que hace difícil reciclarlos.",
          d: [10, 2, 0]
        },
        {
          label: "Vaso desechable",
          outcome: "Lo tiras al terminar y andando.",
          fact: "Un vaso de usar y tirar puede tardar décadas en descomponerse por su recubrimiento plástico.",
          d: [-8, 0, 0]
        }
      ]
    },
    {
      id: "reparto",
      tag: "En el barrio",
      emoji: "🛵",
      text: "Pides comida a domicilio. ¿El restaurante de la esquina que reparte en bici o la app que te lo trae en moto?",
      options: [
        {
          label: "El de la esquina",
          outcome: "Tarda veinte minutos más, pero apoya al negocio de tu calle.",
          fact: "Elegir un restaurante cercano también acorta los kilómetros del reparto.",
          d: [6, 10, -6]
        },
        {
          label: "La app",
          outcome: "Lo que te apetezca, de donde sea, en media hora.",
          fact: "Las entregas motorizadas en ciudad suman millones de desplazamientos cada día.",
          d: [-6, -5, 9]
        }
      ]
    },
    {
      id: "tarifa",
      tag: "En casa",
      emoji: "⚡",
      text: "Toca renovar la tarifa de la luz. ¿Pagas un poco más por una tarifa renovable o eliges la más barata?",
      options: [
        {
          label: "Tarifa renovable",
          outcome: "Pagas un poco más y la electricidad viene del sol y del viento.",
          fact: "En España ya se genera más de la mitad de la electricidad con fuentes renovables.",
          d: [11, 0, -5]
        },
        {
          label: "La más barata",
          outcome: "Ahorras unos euros al mes sin mirar de dónde viene.",
          fact: "La etiqueta de la tarifa dice de dónde viene la electricidad que consumes.",
          d: [-8, 0, 9]
        }
      ]
    },
    {
      id: "mercadillo",
      tag: "En el barrio",
      emoji: "♻️",
      text: "El mercadillo de segunda mano del colegio busca voluntarios para el sábado.",
      options: [
        {
          label: "Voy a echar una mano",
          outcome: "Clasificas juguetes y libros que tendrán otra vida.",
          fact: "Cada objeto de segunda mano evita fabricar uno nuevo desde cero.",
          d: [6, 10, -5]
        },
        {
          label: "Me quedo en casa",
          outcome: "El sábado es para descansar.",
          fact: "En el mercadillo del barrio, un libro usado puede cambiar de manos muchas veces.",
          d: [0, -8, 2]
        }
      ]
    },
    {
      id: "vacaciones",
      tag: "De viaje",
      emoji: "🚆",
      text: "Este verano sueñas con la playa. ¿Avión a una isla lejana o tren a la costa más cercana?",
      options: [
        {
          label: "Tren a la costa",
          outcome: "Tres horas de tren y una playa preciosa al llegar.",
          fact: "Viajar en tren emite, por pasajero y kilómetro, alrededor de 14 veces menos CO₂ que viajar en avión en Europa.",
          d: [11, 0, -2]
        },
        {
          label: "Avión a la isla",
          outcome: "Una cala increíble y una semana de fotos.",
          fact: "La aviación emite alrededor del 2 % del CO₂ mundial, pero es uno de los sectores que más crece.",
          d: [-11, 0, -8]
        }
      ]
    },
    {
      id: "nevera",
      tag: "En casa",
      emoji: "🧊",
      text: "La nevera cumple quince años y consume mucha más luz que una nueva. ¿La cambias o aguantas?",
      options: [
        {
          label: "Nevera nueva",
          outcome: "Gastas más hoy, pero la factura de la luz baja cada mes.",
          fact: "Un electrodoméstico de hace quince años puede consumir hasta el doble que uno eficiente.",
          d: [10, 0, -7]
        },
        {
          label: "Aguanta otro año",
          outcome: "Te ahorras la compra y aprietas los dientes con la factura.",
          fact: "La nevera está encendida las 24 horas: es uno de los aparatos que más electricidad gasta en casa.",
          d: [-8, 0, 7]
        }
      ]
    }
  ];
  /* CARDS:END */

  var ENDINGS = {
    planeta: {
      icon: "🌱",
      kicker: "Se agotó el Planeta",
      title: "El planeta dijo basta",
      message: "Sin aire limpio, agua ni verde no hay barrio que aguante. Las decisiones de cada día también cuentan: prueba a repartir mejor tus elecciones."
    },
    barrio: {
      icon: "🏘️",
      kicker: "Se vació el Barrio",
      title: "El barrio se apagó",
      message: "Sin comunidad ni comercio de proximidad, hasta las mejores ideas se caen solas. Cuidar a los vecinos también es sostenibilidad."
    },
    bolsillo: {
      icon: "💸",
      kicker: "Se acabó el Bolsillo",
      title: "No llega para fin de mes",
      message: "La sostenibilidad también tiene que ser asequible para todos. Busca opciones que cuiden el planeta sin vaciar el bolsillo."
    }
  };

  var els = {
    day: root.querySelector("[data-ev-day]"),
    bestStat: root.querySelector("[data-ev-best]"),
    stage: root.querySelector("[data-ev-stage]"),
    start: root.querySelector("[data-ev-start]"),
    startMeta: root.querySelector("[data-ev-start-meta]"),
    begin: root.querySelector("[data-ev-begin]"),
    play: root.querySelector("[data-ev-play]"),
    deck: root.querySelector("[data-ev-deck]"),
    card: root.querySelector("[data-ev-card]"),
    cardTag: root.querySelector("[data-ev-card-tag]"),
    cardEmoji: root.querySelector("[data-ev-card-emoji]"),
    cardText: root.querySelector("[data-ev-card-text]"),
    result: root.querySelector("[data-ev-result]"),
    resultDay: root.querySelector("[data-ev-result-day]"),
    resultLabel: root.querySelector("[data-ev-result-label]"),
    resultText: root.querySelector("[data-ev-result-text]"),
    resultDeltas: root.querySelector("[data-ev-result-deltas]"),
    resultFact: root.querySelector("[data-ev-result-fact]"),
    resultFactText: root.querySelector("[data-ev-result-fact-text]"),
    next: root.querySelector("[data-ev-next]"),
    options: root.querySelector("[data-ev-options]"),
    end: root.querySelector("[data-ev-end]"),
    endIcon: root.querySelector("[data-ev-end-icon]"),
    endKicker: root.querySelector("[data-ev-end-kicker]"),
    endTitle: root.querySelector("[data-ev-end-title]"),
    endMsg: root.querySelector("[data-ev-end-msg]"),
    endRecord: root.querySelector("[data-ev-end-record]"),
    endDays: root.querySelector("[data-ev-end-days]"),
    endBest: root.querySelector("[data-ev-end-best]"),
    endWins: root.querySelector("[data-ev-end-wins]"),
    again: root.querySelector("[data-ev-again]"),
    status: root.querySelector("[data-ev-status]"),
    fullscreen: root.querySelector("[data-ev-fullscreen]"),
    fullscreenLabel: root.querySelector("[data-ev-fullscreen-label]")
  };
  var hubBest = document.querySelector("[data-hub-elige-best]");
  var optionButtons = Array.prototype.slice.call(root.querySelectorAll("[data-ev-option]"));
  var stamps = Array.prototype.slice.call(root.querySelectorAll("[data-ev-stamp]"));
  var meterEls = Array.prototype.slice.call(root.querySelectorAll("[data-ev-meter]")).map(function (el) {
    return {
      root: el,
      value: el.querySelector("[data-ev-meter-value]"),
      fill: el.querySelector("[data-ev-meter-fill]"),
      track: el.querySelector("[data-ev-meter-track]")
    };
  });

  if (!els.stage || !els.card || !els.result || !els.options || optionButtons.length < 2 || meterEls.length < 3) return;

  var reduceMotion = false;
  try {
    reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (error) {}

  var state = {
    playing: false,
    resultVisible: false,
    lock: false,
    days: 0,
    dayNumber: 1,
    meters: [START_VALUE, START_VALUE, START_VALUE],
    deck: [],
    cursor: 0,
    lastId: "",
    current: null,
    optOrder: [0, 1],
    pendingEnd: null
  };

  var best = readBest();

  /* ---------------------------------------------------------------------
     Utilidades
     --------------------------------------------------------------------- */

  function clampValue(value) {
    return Math.max(0, Math.min(100, Math.round(value)));
  }

  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  function announce(message) {
    if (els.status) els.status.textContent = message;
  }

  function vibrate(ms) {
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (error) {}
  }

  /* ---------------------------------------------------------------------
     Récords (localStorage)
     --------------------------------------------------------------------- */

  function readBest() {
    var data = null;
    try {
      data = JSON.parse(window.localStorage.getItem(STORE_KEY) || "null");
    } catch (error) {}
    var out = { wins: 0, days: 0 };
    if (data && typeof data === "object") {
      var wins = Number(data.wins);
      var days = Number(data.days);
      if (isFinite(wins) && wins > 0) out.wins = Math.min(9999, Math.floor(wins));
      if (isFinite(days) && days > 0) out.days = Math.floor(days);
    }
    if (!out.wins) out.days = 0;
    return out;
  }

  function saveBest() {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(best));
    } catch (error) {}
  }

  function recordText() {
    if (!best.wins) return "Sin récord todavía";
    return (
      "Récord: barrio sostenible en " +
      best.days +
      (best.days === 1 ? " día" : " días") +
      " · " +
      best.wins +
      (best.wins === 1 ? " victoria" : " victorias")
    );
  }

  function paintBest() {
    if (els.bestStat) els.bestStat.textContent = best.wins ? String(best.days) : "—";
    if (els.startMeta) els.startMeta.textContent = recordText();
    if (hubBest) hubBest.textContent = recordText();
  }

  /* ---------------------------------------------------------------------
     Medidores
     --------------------------------------------------------------------- */

  function paintMeters(before) {
    for (var i = 0; i < 3; i += 1) {
      var m = meterEls[i];
      var value = state.meters[i];
      if (m.value) m.value.textContent = String(value);
      if (m.fill) m.fill.style.width = Math.max(0, Math.min(100, value)) + "%";
      if (m.track) m.track.setAttribute("aria-valuenow", String(value));
      if (m.root) {
        m.root.classList.toggle("is-low", value <= LOW_VALUE && value > 0);
        m.root.classList.toggle("is-zero", value <= 0);
        m.root.classList.remove("is-up", "is-down");
        if (before) {
          var diff = value - before[i];
          if (diff) {
            void m.root.offsetWidth;
            m.root.classList.add(diff > 0 ? "is-up" : "is-down");
          }
        }
      }
    }
  }

  /* ---------------------------------------------------------------------
     Barajar y sacar tarjetas
     --------------------------------------------------------------------- */

  function refillDeck(avoidId) {
    var ids = [];
    for (var i = 0; i < CARDS.length; i += 1) ids.push(i);
    shuffle(ids);
    if (ids.length > 1 && CARDS[ids[0]].id === avoidId) {
      var j = 1 + Math.floor(Math.random() * (ids.length - 1));
      var tmp = ids[0];
      ids[0] = ids[j];
      ids[j] = tmp;
    }
    state.deck = ids;
    state.cursor = 0;
  }

  function drawCard() {
    if (state.cursor >= state.deck.length) refillDeck(state.lastId);
    var card = CARDS[state.deck[state.cursor]];
    state.cursor += 1;
    state.lastId = card.id;
    return card;
  }

  /* ---------------------------------------------------------------------
     Tarjeta y opciones
     --------------------------------------------------------------------- */

  function resetCardStyles() {
    els.card.style.transition = "";
    els.card.style.transform = "";
    els.card.style.opacity = "";
    els.card.classList.remove(
      "is-out",
      "is-leaning-left",
      "is-leaning-right",
      "is-grabbed",
      "is-dragging",
      "is-entering"
    );
    if (els.deck) els.deck.style.setProperty("--ev-progress", "0");
    for (var i = 0; i < optionButtons.length; i += 1) {
      optionButtons[i].classList.remove("is-active");
      optionButtons[i].disabled = false;
    }
  }

  function renderCard() {
    var card = drawCard();
    state.current = card;
    state.resultVisible = false;
    state.lock = false;
    state.optOrder = Math.random() < 0.5 ? [0, 1] : [1, 0];

    resetCardStyles();
    els.card.hidden = false;
    els.result.hidden = true;
    els.options.hidden = false;

    if (els.cardTag) els.cardTag.textContent = card.tag;
    if (els.cardEmoji) els.cardEmoji.textContent = card.emoji;
    if (els.cardText) els.cardText.textContent = card.text;
    var tagColor = TAG_COLORS[card.tag] || "#c8ff3e";
    els.card.style.setProperty("--ev-tag-color", tagColor);
    if (els.result) els.result.style.setProperty("--ev-tag-color", tagColor);

    for (var pos = 0; pos < 2; pos += 1) {
      var opt = card.options[state.optOrder[pos]];
      var label = optionButtons[pos].querySelector("[data-ev-option-label]");
      if (label) label.textContent = opt.label;
      if (stamps[pos]) stamps[pos].textContent = opt.label;
    }

    if (els.day) els.day.textContent = String(state.dayNumber);
    paintMeters();
    announce("Día " + state.dayNumber + " de " + DAY_LIMIT + ".");

    if (!reduceMotion) {
      void els.card.offsetWidth;
      els.card.classList.add("is-entering");
    }

    optionButtons[0].focus({ preventScroll: true });
  }

  /* ---------------------------------------------------------------------
     Elegir
     --------------------------------------------------------------------- */

  function buildDeltas(before, after) {
    if (!els.resultDeltas) return "";
    var html = "";
    for (var i = 0; i < 3; i += 1) {
      var diff = after[i] - before[i];
      if (!diff) continue;
      var dir = diff > 0 ? "up" : "down";
      html +=
        '<li class="ev-delta ev-delta--' +
        PILLARS[i].key +
        " ev-delta--" +
        dir +
        '">' +
        '<span class="ev-delta__icon" aria-hidden="true">' +
        PILLARS[i].icon +
        "</span>" +
        PILLARS[i].name +
        ' <b>' +
        (diff > 0 ? "+" : "−") +
        Math.abs(diff) +
        "</b></li>";
    }
    return html;
  }

  function choose(position) {
    if (!state.playing || state.lock || state.resultVisible || !state.current) return;
    var card = state.current;
    var opt = card.options[state.optOrder[position]];
    if (!opt) return;
    state.lock = true;

    var dir = position === 0 ? -1 : 1;
    var dayNumber = state.days + 1;

    // La tarjeta sale volando hacia el lado elegido.
    els.card.style.transition = reduceMotion
      ? "none"
      : "transform 0.24s ease-in, opacity 0.24s ease-in";
    var distance = (els.deck && els.deck.offsetWidth ? els.deck.offsetWidth : 320) + 180;
    els.card.style.transform =
      "translate(" + dir * distance + "px, -24px) rotate(" + dir * 18 + "deg)";
    els.card.style.opacity = "0";
    els.card.classList.remove("is-leaning-left", "is-leaning-right");
    fx.play("flip");

    // Aplica los cambios de los tres pilares.
    var before = state.meters.slice();
    var after = state.meters.slice();
    for (var i = 0; i < 3; i += 1) {
      after[i] = clampValue(before[i] + opt.d[i]);
    }
    state.meters = after;
    state.days = dayNumber;
    paintMeters(before);

    var fallen = -1;
    for (var j = 0; j < 3; j += 1) {
      if (after[j] <= 0) fallen = j;
    }
    var won = false;
    if (fallen < 0) {
      won = after[0] >= WIN_TARGET && after[1] >= WIN_TARGET && after[2] >= WIN_TARGET;
    }
    if (fallen >= 0) state.pendingEnd = { type: "lose", pillar: PILLARS[fallen].key };
    else if (won) state.pendingEnd = { type: "win" };
    else if (dayNumber >= DAY_LIMIT) state.pendingEnd = { type: "timeout" };
    else state.pendingEnd = null;

    // Rellena el panel de resultado.
    if (els.resultDay) els.resultDay.textContent = "Día " + dayNumber;
    if (els.resultLabel) els.resultLabel.textContent = opt.label;
    if (els.resultText) els.resultText.textContent = opt.outcome;
    if (els.resultDeltas) els.resultDeltas.innerHTML = buildDeltas(before, after);
    if (els.resultFact) {
      if (opt.fact) {
        if (els.resultFactText) els.resultFactText.textContent = opt.fact;
        els.resultFact.hidden = false;
      } else {
        els.resultFact.hidden = true;
      }
    }
    if (els.next) {
      els.next.textContent = state.pendingEnd ? "Ver resultado" : "Siguiente día";
    }

    var parts = [];
    for (var k = 0; k < 3; k += 1) {
      var diff = after[k] - before[k];
      if (diff) parts.push(PILLARS[k].name + (diff > 0 ? " sube " : " baja ") + Math.abs(diff));
    }
    var message = "Elegiste «" + opt.label + "». " + (parts.length ? parts.join(", ") + "." : "");
    var lowPillar = -1;
    for (var q = 0; q < 3; q += 1) {
      if (after[q] <= LOW_VALUE && after[q] > 0) lowPillar = q;
    }
    if (lowPillar >= 0) {
      message += " Cuidado: " + PILLARS[lowPillar].name + " está en " + after[lowPillar] + ".";
    }
    announce(message);
    vibrate(14);

    var showResult = function () {
      els.card.hidden = true;
      els.options.hidden = true;
      els.result.hidden = false;
      if (!reduceMotion) {
        els.result.classList.remove("is-entering");
        void els.result.offsetWidth;
        els.result.classList.add("is-entering");
      }
      state.resultVisible = true;
      state.lock = false;
      if (lowPillar >= 0 && !state.pendingEnd) {
        fx.callout(els.stage, "⚠ " + PILLARS[lowPillar].name + " " + after[lowPillar], {
          color: "#ff6b5e",
          top: 12
        });
      }
      if (lowPillar >= 0 && !state.pendingEnd) fx.play("warn");
      if (els.next) els.next.focus({ preventScroll: true });
    };

    if (reduceMotion) showResult();
    else window.setTimeout(showResult, 240);
  }

  /* ---------------------------------------------------------------------
     Avanzar y terminar
     --------------------------------------------------------------------- */

  function proceed() {
    if (!state.playing || !state.resultVisible || state.lock) return;
    if (state.pendingEnd) {
      endGame(state.pendingEnd);
      return;
    }
    state.dayNumber = state.days + 1;
    renderCard();
  }

  function endGame(end) {
    state.playing = false;
    state.resultVisible = false;
    state.lock = false;
    var won = end.type === "win";
    var record = false;

    if (won) {
      record = !best.wins || state.days < best.days;
      if (record) best.days = state.days;
      best.wins += 1;
      saveBest();
    }

    var kicker = "";
    var title = "";
    var message = "";
    var icon = "🌳";

    if (won) {
      kicker = "Equilibrio sostenible";
      title = "¡Barrio sostenible!";
      message =
        "Planeta, Barrio y Bolsillo a 80 o más en " +
        state.days +
        (state.days === 1 ? " día" : " días") +
        ". Así se ve la sostenibilidad de verdad: las tres patas aguantan a la vez.";
      icon = "🌳";
    } else if (end.type === "timeout") {
      var reached = 0;
      for (var i = 0; i < 3; i += 1) {
        if (state.meters[i] >= WIN_TARGET) reached += 1;
      }
      kicker = "Día " + DAY_LIMIT + " · fin del plazo";
      title = "Te faltó un empujón";
      if (reached === 0) {
        message = "Aguantaste los quince días con los tres pilares en pie, pero ninguno llegó a 80. Mira cuál se quedó atrás y vuelve a probar.";
      } else if (reached === 1) {
        message = "Aguantaste los quince días con los tres pilares en pie, pero solo 1 llegó a 80. Mira cuál se quedó atrás y vuelve a probar.";
      } else {
        message = "Aguantaste los quince días con los tres pilares en pie, pero " + reached + " de 3 llegaron a 80. Mira cuál se quedó atrás y vuelve a probar.";
      }
      icon = "⏳";
    } else {
      var ending = ENDINGS[end.pillar] || ENDINGS.planeta;
      kicker = ending.kicker;
      title = ending.title;
      message = ending.message;
      icon = ending.icon;
    }

    if (els.endIcon) els.endIcon.textContent = icon;
    if (els.endKicker) els.endKicker.textContent = kicker;
    if (els.endTitle) els.endTitle.textContent = title;
    if (els.endMsg) els.endMsg.textContent = message;
    if (els.endRecord) els.endRecord.hidden = !record;
    if (els.endDays) els.endDays.textContent = String(state.days);
    if (els.endBest) els.endBest.textContent = best.wins ? String(best.days) : "—";
    if (els.endWins) els.endWins.textContent = String(best.wins);

    els.play.hidden = true;
    els.start.hidden = true;
    els.end.hidden = false;
    paintBest();

    if (won) {
      fx.play("win");
      fx.confetti(els.stage, { colors: ["#c8ff3e", "#79e2ff", "#ffd84d", "#fff6e8"] });
    } else {
      fx.play("wrong");
      if (!reduceMotion) {
        els.stage.classList.remove("is-shake");
        void els.stage.offsetWidth;
        els.stage.classList.add("is-shake");
        window.setTimeout(function () {
          els.stage.classList.remove("is-shake");
        }, 520);
      }
    }

    announce(kicker + ". " + title + ".");
    if (els.again) els.again.focus({ preventScroll: true });
  }

  function startGame() {
    state.playing = true;
    state.resultVisible = false;
    state.lock = false;
    state.days = 0;
    state.dayNumber = 1;
    state.meters = [START_VALUE, START_VALUE, START_VALUE];
    state.deck = [];
    state.cursor = 0;
    state.lastId = "";
    state.current = null;
    state.pendingEnd = null;

    els.start.hidden = true;
    els.end.hidden = true;
    els.play.hidden = false;

    paintMeters();
    paintBest();
    renderCard();
  }

  /* ---------------------------------------------------------------------
     Deslizar la tarjeta (Pointer Events)
     --------------------------------------------------------------------- */

  var drag = null;

  function swipeThreshold() {
    var width = els.card.offsetWidth || 320;
    return Math.max(84, width * 0.34);
  }

  function applyDrag(dx, dy) {
    var threshold = swipeThreshold();
    var rot = Math.max(-16, Math.min(16, dx / 18));
    els.card.style.transform =
      "translate(" + dx + "px," + dy * 0.22 + "px) rotate(" + rot + "deg)";
    var progress = Math.min(1, Math.abs(dx) / threshold);
    if (els.deck) els.deck.style.setProperty("--ev-progress", progress.toFixed(2));
    var leaning = Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy);
    els.card.classList.toggle("is-leaning-left", leaning && dx < 0);
    els.card.classList.toggle("is-leaning-right", leaning && dx > 0);
    var side = leaning ? (dx < 0 ? 0 : 1) : -1;
    for (var i = 0; i < optionButtons.length; i += 1) {
      optionButtons[i].classList.toggle("is-active", i === side && progress > 0.25);
    }
  }

  function clearDragVisual() {
    els.card.classList.remove("is-leaning-left", "is-leaning-right", "is-grabbed", "is-dragging");
    if (els.deck) els.deck.style.setProperty("--ev-progress", "0");
    for (var i = 0; i < optionButtons.length; i += 1) {
      optionButtons[i].classList.remove("is-active");
    }
  }

  function onPointerDown(event) {
    if (!state.playing || state.resultVisible || state.lock || !state.current) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (drag) return;
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      dx: 0,
      dy: 0,
      engaged: false
    };
    try {
      els.card.setPointerCapture(event.pointerId);
    } catch (error) {}
    els.card.classList.add("is-grabbed");
  }

  function onPointerMove(event) {
    if (!drag || drag.id !== event.pointerId) return;
    var dx = event.clientX - drag.startX;
    var dy = event.clientY - drag.startY;
    if (!drag.engaged) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.15) {
        drag.engaged = true;
        els.card.classList.add("is-dragging");
      } else {
        drag.engaged = "v";
        return;
      }
    }
    if (drag.engaged !== true) return;
    if (event.cancelable) event.preventDefault();
    drag.dx = dx;
    drag.dy = dy;
    applyDrag(dx, dy);
  }

  function onPointerUp(event) {
    if (!drag || drag.id !== event.pointerId) return;
    var finished = drag;
    drag = null;
    try {
      els.card.releasePointerCapture(event.pointerId);
    } catch (error) {}
    if (finished.engaged === true) {
      var threshold = swipeThreshold();
      if (Math.abs(finished.dx) >= threshold && Math.abs(finished.dx) > Math.abs(finished.dy)) {
        clearDragVisual();
        choose(finished.dx < 0 ? 0 : 1);
        return;
      }
    }
    clearDragVisual();
    if (reduceMotion) {
      els.card.style.transition = "";
      els.card.style.transform = "";
      return;
    }
    els.card.style.transition = "transform 0.28s cubic-bezier(0.2, 0.9, 0.3, 1.15)";
    els.card.style.transform = "";
    window.setTimeout(function () {
      if (!drag) els.card.style.transition = "";
    }, 300);
  }

  function onPointerCancel(event) {
    if (!drag || drag.id !== event.pointerId) return;
    drag = null;
    clearDragVisual();
    els.card.style.transition = reduceMotion ? "" : "transform 0.28s cubic-bezier(0.2, 0.9, 0.3, 1.15)";
    els.card.style.transform = "";
    window.setTimeout(function () {
      if (!drag) els.card.style.transition = "";
    }, 300);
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

  /* ---------------------------------------------------------------------
     Teclado
     --------------------------------------------------------------------- */

  /* Solo responde al teclado cuando el panel está a la vista: así la barra
     espaciadora no arranca Elige Verde mientras se juega a otro juego. */
  function panelInView() {
    if (root.contains(document.activeElement)) return true;
    var rect = root.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    return rect.top < vh * 0.6 && rect.bottom > vh * 0.4;
  }

  function onKeyDown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (!panelInView()) return;
    var tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select") return;

    if (state.playing && !state.resultVisible) {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        choose(event.key === "ArrowLeft" ? 0 : 1);
      }
      return;
    }

    if (state.playing && state.resultVisible) {
      if (event.key === "Enter" || event.key === " ") {
        if (tag === "button" || tag === "a") return;
        event.preventDefault();
        proceed();
      }
      return;
    }

    if (!state.playing && (event.key === "Enter" || event.key === " ")) {
      if (tag === "button" || tag === "a") return;
      if (!els.start.hidden || !els.end.hidden) {
        event.preventDefault();
        startGame();
      }
    }
  }

  /* ---------------------------------------------------------------------
     Arranque
     --------------------------------------------------------------------- */

  paintMeters();
  paintBest();

  if (els.begin) els.begin.addEventListener("click", startGame);
  if (els.again) els.again.addEventListener("click", startGame);
  if (els.next) els.next.addEventListener("click", proceed);

  optionButtons.forEach(function (btn, position) {
    btn.addEventListener("click", function () {
      choose(position);
    });
  });

  els.card.addEventListener("pointerdown", onPointerDown);
  els.card.addEventListener("pointermove", onPointerMove);
  els.card.addEventListener("pointerup", onPointerUp);
  els.card.addEventListener("pointercancel", onPointerCancel);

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
    if (els.end && !els.end.hidden) box = els.end.querySelector('[role="dialog"]');
    else if (els.start && !els.start.hidden) box = els.start.querySelector('[role="dialog"]');
    if (box && fx.trapFocus) fx.trapFocus(box, event);
  });
  document.addEventListener("keydown", onKeyDown);

  window.DAKARA_EV_READY = true;
})();
