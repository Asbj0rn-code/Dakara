/* DAKARA Entertainment — interacciones sin dependencias */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  /* ---------------------------------------------------------------------
     Navegación móvil
     --------------------------------------------------------------------- */
  var toggle = document.querySelector("[data-nav-toggle]");
  var nav = document.querySelector("[data-nav]");

  if (toggle && nav) {
    var closeNav = function () {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    };

    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeNav();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 1240) closeNav();
    });
  }

  /* ---------------------------------------------------------------------
     Tema claro / oscuro
     --------------------------------------------------------------------- */
  var themeButton = document.querySelector("[data-theme-toggle]");
  var root = document.documentElement;

  var themeOf = function () {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  };

  var paintTheme = function () {
    var dark = themeOf() === "dark";
    if (themeButton) {
      themeButton.setAttribute(
        "aria-label",
        dark ? "Activar modo claro" : "Activar modo oscuro"
      );
      themeButton.setAttribute("aria-pressed", String(dark));
      themeButton.setAttribute("title", dark ? "Modo claro" : "Modo oscuro");
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#0F0A1C" : "#FFF6E8");
  };

  paintTheme();

  if (themeButton) {
    themeButton.addEventListener("click", function () {
      var next = themeOf() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try {
        localStorage.setItem("dakara-theme", next);
      } catch (error) {}
      paintTheme();
    });
  }

  /* ---------------------------------------------------------------------
     Máquina de temáticas ODS (Game Jams)
     --------------------------------------------------------------------- */  var lever = document.querySelector("[data-ods-lever]");
  var slot = document.querySelector("[data-ods-theme]");

  if (lever && slot) {
    var themes = [
      { ods: "ODS 6", name: "Agua limpia y saneamiento", idea: "gestiona una red de agua en un pueblo en sequía" },
      { ods: "ODS 7", name: "Energía asequible y no contaminante", idea: "equilibra una microrred solar durante una ola de frío" },
      { ods: "ODS 11", name: "Ciudades y comunidades sostenibles", idea: "rediseña un barrio sin coches y con transporte público" },
      { ods: "ODS 12", name: "Producción y consumo responsables", idea: "dirige una fábrica sin generar residuos" },
      { ods: "ODS 13", name: "Acción por el clima", idea: "toma decisiones para reducir emisiones en 30 años" },
      { ods: "ODS 14", name: "Vida submarina", idea: "limpia un arrecife sin dañar la fauna" },
      { ods: "ODS 15", name: "Vida de ecosistemas terrestres", idea: "recupera un bosque tras un incendio" },
      { ods: "ODS 17", name: "Alianzas para lograr los objetivos", idea: "conecta actores locales para resolver una crisis" }
    ];

    var busy = false;
    var noise = ["#", "%", "&", "?", "0", "1", "X", "Z", "/", "*", "+"];

    var scramble = function () {
      var out = "";
      for (var i = 0; i < 18; i++) {
        out += noise[Math.floor(Math.random() * noise.length)];
      }
      slot.textContent = out;
      slot.classList.remove("is-revealed");
    };

    var pick = function () {
      if (busy) return;
      busy = true;
      slot.classList.remove("is-revealed");

      if (reduceMotion) {
        var chosen = themes[Math.floor(Math.random() * themes.length)];
        slot.textContent = chosen.ods + " · " + chosen.name;
        slot.classList.add("is-revealed");
        busy = false;
        return;
      }

      var ticks = 0;
      var timer = window.setInterval(function () {
        scramble();
        ticks++;
        if (ticks > 12) {
          window.clearInterval(timer);
          var chosen = themes[Math.floor(Math.random() * themes.length)];
          slot.textContent = chosen.ods + " · " + chosen.name;
          slot.classList.add("is-revealed");
          var hint = document.querySelector("[data-ods-hint]");
          if (hint) hint.textContent = "Reto: " + chosen.idea + ".";
          busy = false;
        }
      }, 70);
    };

    lever.addEventListener("click", pick);
  }

  /* ---------------------------------------------------------------------
     Formulario de contacto (cliente, sin backend)
     --------------------------------------------------------------------- */
  var form = document.querySelector("[data-contact-form]");

  if (form) {
    var success = document.querySelector("[data-form-success]");

    var motivo = form.querySelector("[name=motivo]");
    var wanted = new URLSearchParams(window.location.search).get("motivo");
    if (motivo && wanted) {
      Array.prototype.forEach.call(motivo.options, function (option) {
        if (option.value === wanted) motivo.value = wanted;
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var name = (form.querySelector("[name=nombre]") || {}).value || "";
      var greeting = success ? success.querySelector("[data-success-name]") : null;
      if (greeting) {
        greeting.textContent = name.trim() ? name.trim().split(" ")[0] : "hola";
      }

      form.hidden = true;
      if (success) {
        success.hidden = false;
        success.setAttribute("tabindex", "-1");
        success.focus();
      }
    });
  }

  /* ---------------------------------------------------------------------
     Año del pie
     --------------------------------------------------------------------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();

window.DAKARA_MAIN_READY = true;
