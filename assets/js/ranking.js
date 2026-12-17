/* DAKARA Entertainment — Arcade web: ranking local top 5
   Guarda las 5 mejores marcas de cada juego o nivel en localStorage y
   ofrece al jugador registrar sus tres letras al terminar la partida. */
(function () {
  "use strict";

  var MAX = 5;
  var PREFIX = "dakara-ranking-v1:";
  var VALID = /^[A-ZÑ]{3}$/;

  function cleanLetters(value) {
    var text = String(value == null ? "" : value).toUpperCase();
    return text.replace(/[^A-ZÑ]/g, "").slice(0, 3);
  }

  function readBoard(boardId, fields) {
    var names = fields || [];
    var list = [];
    try {
      var raw = window.localStorage.getItem(PREFIX + boardId);
      var data = raw ? JSON.parse(raw) : null;
      if (!Array.isArray(data)) return [];
      for (var i = 0; i < data.length && list.length < MAX; i += 1) {
        var item = data[i];
        if (!item || typeof item !== "object") continue;
        var initials = typeof item.initials === "string" ? item.initials.toUpperCase() : "";
        if (!VALID.test(initials)) continue;
        if (!item.data || typeof item.data !== "object") continue;
        var clean = {};
        var ok = true;
        for (var f = 0; f < names.length; f += 1) {
          var value = Number(item.data[names[f]]);
          if (!isFinite(value)) {
            ok = false;
            break;
          }
          clean[names[f]] = value;
        }
        if (!ok) continue;
        list.push({ initials: initials, data: clean });
      }
    } catch (error) {
      return [];
    }
    return list;
  }

  function writeBoard(boardId, entries) {
    try {
      window.localStorage.setItem(PREFIX + boardId, JSON.stringify(entries.slice(0, MAX)));
    } catch (error) {}
  }

  function insertionIndex(entries, compare, data) {
    var i = 0;
    while (i < entries.length && compare(data, entries[i].data) >= 0) i += 1;
    return i;
  }

  function wouldQualify(boardId, fields, compare, data) {
    var cmp = typeof compare === "function" ? compare : function () { return 0; };
    var entries = readBoard(boardId, fields);
    var position = insertionIndex(entries, cmp, data);
    return { entries: entries, position: position, qualifies: position < MAX };
  }

  function saveEntry(boardId, fields, compare, entry) {
    var cmp = typeof compare === "function" ? compare : function () { return 0; };
    var names = fields || [];
    var entries = readBoard(boardId, fields);
    var data = entry && entry.data && typeof entry.data === "object" ? entry.data : {};
    var initials = cleanLetters(entry && entry.initials);
    var position = insertionIndex(entries, cmp, data);
    if (!VALID.test(initials) || position >= MAX) {
      return { entries: entries, position: position, saved: false };
    }
    var clean = {};
    for (var f = 0; f < names.length; f += 1) {
      var value = Number(data[names[f]]);
      if (!isFinite(value)) {
        return { entries: entries, position: position, saved: false };
      }
      clean[names[f]] = value;
    }
    entries.splice(position, 0, { initials: initials, data: clean });
    entries = entries.slice(0, MAX);
    writeBoard(boardId, entries);
    return { entries: entries, position: position, saved: true };
  }

  function mount(root, options) {
    if (!root) return null;
    var opts = options || {};
    var boardId = String(opts.board || "");
    var fields = opts.fields || [];
    var compare = typeof opts.compare === "function" ? opts.compare : function () { return 0; };
    var format = typeof opts.format === "function" ? opts.format : function () { return ""; };
    var title = opts.title || "Ranking";
    var inputId = "ranking-input-" + (boardId.replace(/[^a-z0-9]+/gi, "-") || "board");
    var entries = [];
    var pending = null;
    var savedIndex = -1;
    var note = "";
    var formInput = null;
    var formError = null;
    var pendingInitials = null;

    function focusNote() {
      var node = root.querySelector(".ranking__msg");
      if (node && node.focus) node.focus({ preventScroll: true });
    }

    function save() {
      if (!pending || !formInput) return;
      var initials = cleanLetters(formInput.value);
      formInput.value = initials;
      if (!VALID.test(initials)) {
        if (formError) {
          formError.textContent = "Escribe 3 letras (A-Z).";
          formError.hidden = false;
        }
        formInput.focus();
        return;
      }
      var result = saveEntry(boardId, fields, compare, { initials: initials, data: pending.data });
      entries = result.entries;
      pending = null;
      if (result.saved) {
        savedIndex = result.position;
        note = "¡Guardado! " + initials + " entra en el puesto " + (result.position + 1) + ".";
      } else {
        savedIndex = -1;
        note = "No entras en el top 5 esta vez.";
      }
      render();
      focusNote();
    }

    function skip() {
      pending = null;
      savedIndex = -1;
      note = "Marca no guardada.";
      render();
      focusNote();
    }

    function render() {
      root.innerHTML = "";
      formInput = null;
      formError = null;
      pendingInitials = null;

      var box = document.createElement("section");
      box.className = "ranking";
      box.setAttribute("aria-label", title);

      var heading = document.createElement("p");
      heading.className = "ranking__title";
      heading.textContent = title;
      box.appendChild(heading);

      var rows = [];
      for (var e = 0; e < entries.length; e += 1) {
        rows.push({ initials: entries[e].initials, data: entries[e].data, pending: false });
      }
      if (pending) {
        rows.splice(pending.position, 0, { initials: "", data: pending.data, pending: true });
        rows = rows.slice(0, MAX);
      }

      var list = document.createElement("ol");
      list.className = "ranking__list";
      for (var i = 0; i < MAX; i += 1) {
        var item = rows[i];
        var li = document.createElement("li");
        li.className = "ranking__row";
        var pos = document.createElement("span");
        pos.className = "ranking__pos";
        pos.textContent = String(i + 1);
        var initials = document.createElement("b");
        initials.className = "ranking__initials";
        var score = document.createElement("span");
        score.className = "ranking__score";
        if (item && item.pending) {
          li.classList.add("is-pending");
          initials.textContent = "___";
          pendingInitials = initials;
          score.textContent = format(item.data);
        } else if (item) {
          initials.textContent = item.initials;
          score.textContent = format(item.data);
          if (i === savedIndex) li.classList.add("is-new");
        } else {
          li.classList.add("is-empty");
          li.setAttribute("aria-hidden", "true");
          initials.textContent = "---";
        }
        li.appendChild(pos);
        li.appendChild(initials);
        li.appendChild(score);
        list.appendChild(li);
      }
      box.appendChild(list);

      if (pending) {
        var form = document.createElement("form");
        form.className = "ranking__form";
        form.setAttribute("novalidate", "");

        var promptId = inputId + "-prompt";
        var prompt = document.createElement("p");
        prompt.className = "ranking__prompt";
        prompt.id = promptId;
        prompt.textContent = "¡Entras en el top 5! Escribe tus 3 letras:";
        form.appendChild(prompt);

        var entryRow = document.createElement("div");
        entryRow.className = "ranking__entry";

        var input = document.createElement("input");
        input.className = "ranking__input";
        input.type = "text";
        input.id = inputId;
        input.setAttribute("maxlength", "3");
        input.setAttribute("autocomplete", "off");
        input.setAttribute("autocorrect", "off");
        input.setAttribute("autocapitalize", "characters");
        input.setAttribute("spellcheck", "false");
        input.setAttribute("inputmode", "text");
        input.setAttribute("enterkeyhint", "done");
        input.setAttribute("aria-label", "Tus tres letras para el ranking");
        input.setAttribute("aria-describedby", promptId);
        input.placeholder = "AAA";
        input.addEventListener("input", function () {
          var clean = cleanLetters(input.value);
          if (input.value !== clean) input.value = clean;
          if (pendingInitials) pendingInitials.textContent = clean || "___";
          if (formError) formError.hidden = true;
        });
        formInput = input;
        entryRow.appendChild(input);

        var saveButton = document.createElement("button");
        saveButton.type = "submit";
        saveButton.className = "btn ranking__save";
        saveButton.textContent = opts.submitLabel || "Guardar";
        entryRow.appendChild(saveButton);

        var skipButton = document.createElement("button");
        skipButton.type = "button";
        skipButton.className = "btn btn--ghost ranking__skip";
        skipButton.textContent = opts.skipLabel || "Ahora no";
        skipButton.addEventListener("click", skip);
        entryRow.appendChild(skipButton);

        form.appendChild(entryRow);

        formError = document.createElement("p");
        formError.className = "ranking__error";
        formError.setAttribute("role", "alert");
        formError.hidden = true;
        form.appendChild(formError);

        form.addEventListener("submit", function (event) {
          event.preventDefault();
          save();
        });

        box.appendChild(form);
      }

      var msg = document.createElement("p");
      msg.className = "ranking__msg";
      msg.setAttribute("role", "status");
      msg.setAttribute("aria-live", "polite");
      msg.setAttribute("tabindex", "-1");
      msg.textContent = note;
      box.appendChild(msg);

      root.appendChild(box);
    }

    function show(data) {
      var verdict = wouldQualify(boardId, fields, compare, data);
      entries = verdict.entries;
      savedIndex = -1;
      note = "";
      if (verdict.qualifies) {
        pending = { data: data, position: verdict.position };
      } else {
        pending = null;
        note = "No entras en el top 5 esta vez.";
      }
      render();
      return verdict.qualifies;
    }

    function reset() {
      entries = [];
      pending = null;
      savedIndex = -1;
      note = "";
      root.innerHTML = "";
    }

    return { show: show, reset: reset };
  }

  window.DAKARA_RANKING = {
    MAX: MAX,
    cleanLetters: cleanLetters,
    read: readBoard,
    wouldQualify: wouldQualify,
    saveEntry: saveEntry,
    mount: mount
  };
})();
