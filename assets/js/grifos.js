/* DAKARA Entertainment — Arcade web: Cierra el Grifo
   Supervivencia: una cuadrícula de grifos se abre sola y el agua inunda la
   pantalla. El modelo de agua es una cadena de columnas con inercia y una
   superficie inclinable (giroscopio o flechas); el resto es dibujo en canvas. */
(function (root) {
  "use strict";

  var COLS = 84;
  var FAUCET_COUNT = 8;
  var FILL_SECONDS = 58;
  var STORE_KEY = "dakara-grifos-best-v1";

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function formatTime(seconds) {
    var total = Math.max(0, Math.floor(seconds));
    var rest = total % 60;
    return Math.floor(total / 60) + ":" + (rest < 10 ? "0" : "") + rest;
  }

  function countLabel(count, singular, plural) {
    return count + " " + (count === 1 ? singular : plural);
  }

  function spawnDelay(seconds) {
    return Math.max(0.38, 1.65 - Math.max(0, seconds) * 0.015);
  }

  function gridFor(width, height) {
    return { cols: 4, rows: 2, portrait: height > width * 1.02 };
  }

  /* Convierte beta/gamma del sensor a una inclinación relativa a la pantalla. */
  function normalizeTilt(gamma, beta, angle) {
    var normalized = (((Number(angle) || 0) % 360) + 360) % 360;
    var raw;
    if (normalized === 90) {
      raw = beta === null || beta === undefined ? null : -beta;
    } else if (normalized === 270) {
      raw = beta;
    } else if (normalized === 180) {
      raw = gamma === null || gamma === undefined ? null : -gamma;
    } else {
      raw = gamma;
    }
    if (raw === null || raw === undefined || isNaN(raw)) return 0;
    return clamp(Number(raw) / 38, -1, 1);
  }

  function createWater() {
    var cols = COLS;
    var heights = new Float32Array(cols);
    var velocities = new Float32Array(cols);
    var level = 0;
    var width = 800;
    var height = 500;
    var tilt = 0;
    var time = 0;

    function reset() {
      for (var i = 0; i < cols; i += 1) {
        heights[i] = 0;
        velocities[i] = 0;
      }
      level = 0;
      tilt = 0;
      time = 0;
    }

    function resize(nextWidth, nextHeight) {
      if (nextWidth > 1) width = nextWidth;
      if (nextHeight > 1) {
        var ratio = height > 0 ? level / height : 0;
        height = nextHeight;
        level = clamp(ratio * height, 0, height);
        for (var i = 0; i < cols; i += 1) {
          heights[i] = 0;
          velocities[i] = 0;
        }
      }
    }

    function setTilt(value) {
      tilt = clamp(value, -1, 1);
    }

    function addWater(px) {
      level = clamp(level + px, 0, height);
    }

    function splash(index, force) {
      var i = clamp(Math.round(index), 0, cols - 1);
      velocities[i] += force;
      if (i > 0) velocities[i - 1] += force * 0.35;
      if (i < cols - 1) velocities[i + 1] += force * 0.35;
    }

    function update(dt) {
      if (!(dt > 0)) return;
      dt = Math.min(dt, 0.05);
      time += dt;
      var steps = 2;
      var step = dt / steps;
      var edge = width * 0.15;
      var center = (cols - 1) / 2;
      var limit = height * 0.6;
      for (var s = 0; s < steps; s += 1) {
        var i;
        for (i = 0; i < cols; i += 1) {
          var left = heights[i > 0 ? i - 1 : 0];
          var right = heights[i < cols - 1 ? i + 1 : cols - 1];
          var wave = (left + right) * 0.5 - heights[i];
          var desired = tilt * ((i - center) / center) * edge;
          var accel = wave * 42 + (desired - heights[i]) * 6;
          velocities[i] += accel * step;
          velocities[i] *= Math.exp(-1.1 * step);
          heights[i] += velocities[i] * step;
        }
        var sum = 0;
        for (i = 0; i < cols; i += 1) sum += heights[i];
        var mean = sum / cols;
        for (i = 0; i < cols; i += 1) {
          heights[i] -= mean;
          if (heights[i] > limit) {
            heights[i] = limit;
            velocities[i] = 0;
          } else if (heights[i] < -limit) {
            heights[i] = -limit;
            velocities[i] = 0;
          }
        }
      }
    }

    function surfaceAt(index) {
      var i = clamp(Math.round(index), 0, cols - 1);
      return clamp(level + heights[i], 0, height);
    }

    function fillRatio() {
      return height > 0 ? level / height : 0;
    }

    return {
      reset: reset,
      resize: resize,
      setTilt: setTilt,
      addWater: addWater,
      splash: splash,
      update: update,
      surfaceAt: surfaceAt,
      fillRatio: fillRatio,
      getLevel: function () {
        return level;
      },
      getHeight: function () {
        return height;
      },
      getWidth: function () {
        return width;
      },
      getTime: function () {
        return time;
      },
      getCols: function () {
        return cols;
      },
      getTilt: function () {
        return tilt;
      }
    };
  }

  /* -----------------------------------------------------------------------
     Juego en navegador
     ----------------------------------------------------------------------- */

  function init() {
    var rootEl = document.querySelector("[data-faucet-game]");
    if (!rootEl) return;

    var board = rootEl.querySelector("[data-fg-board]");
    var canvas = rootEl.querySelector("[data-fg-canvas]");
    if (!board || !canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var els = {
      time: rootEl.querySelector("[data-fg-time]"),
      open: rootEl.querySelector("[data-fg-open]"),
      closed: rootEl.querySelector("[data-fg-closed]"),
      best: rootEl.querySelector("[data-fg-best]"),
      meter: rootEl.querySelector("[data-fg-meter]"),
      meterFill: rootEl.querySelector("[data-fg-meter-fill]"),
      percent: rootEl.querySelector("[data-fg-percent]"),
      status: rootEl.querySelector("[data-fg-status]"),
      start: rootEl.querySelector("[data-fg-start]"),
      begin: rootEl.querySelector("[data-fg-begin]"),
      end: rootEl.querySelector("[data-fg-end]"),
      endKicker: rootEl.querySelector("[data-fg-end-kicker]"),
      endTitle: rootEl.querySelector("[data-fg-end-title]"),
      endTime: rootEl.querySelector("[data-fg-end-time]"),
      endClosed: rootEl.querySelector("[data-fg-end-closed]"),
      endBest: rootEl.querySelector("[data-fg-end-best]"),
      again: rootEl.querySelector("[data-fg-again]"),
      grid: rootEl.querySelector("[data-fg-grid]"),
      restart: rootEl.querySelector("[data-fg-restart]"),
      fullscreen: rootEl.querySelector("[data-fg-fullscreen]"),
      fullscreenLabel: rootEl.querySelector("[data-fg-fullscreen-label]")
    };

    var TAP_SVG =
      '<svg class="faucet__svg" viewBox="16 2 34 50" fill="none" stroke="currentColor" ' +
      'stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      '<path d="M23 7h18v10H23z" fill="currentColor" fill-opacity=".14"/>' +
      '<path d="M28 17h8v17h-8z" fill="currentColor" fill-opacity=".1"/>' +
      '<path d="M22 30h20l-2.5 9h-15z" fill="currentColor" fill-opacity=".18"/>' +
      '<path d="M28 39h8v8h-8z" fill="currentColor" fill-opacity=".18"/>' +
      '<path d="M25 47h14"/>' +
      '<path d="M25 32.5v5" stroke-width="1.6" opacity=".5"/>' +
      '<g class="faucet__lever">' +
      '<circle cx="32" cy="17" r="6.5" fill="currentColor" fill-opacity=".22"/>' +
      '<path d="M32 17h13" stroke-width="4"/>' +
      "</g>" +
      "</svg>";

    var TAP_VIEW = { x: 16, y: 2, w: 34, h: 50, mouthX: 32, mouthY: 47 };

    var W = 1;
    var H = 1;
    var DPR = 1;
    var model = createWater();
    var faucets = [];
    var running = false;
    var gameTime = 0;
    var closedCount = 0;
    var nextSpawnAt = 0.6;
    var hudClock = 0;
    var lastFrame = 0;
    var raf = 0;
    var visible = true;
    var particles = [];
    var bubbles = [];
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var best = readBest();
    var gyroSeen = false;
    var gyroBound = false;
    var gyroInitiated = false;
    var gyroTilt = 0;
    var keyTilt = 0;
    var keyDirection = 0;

    function readBest() {
      try {
        var raw = window.localStorage.getItem(STORE_KEY);
        var data = raw ? JSON.parse(raw) : null;
        if (data && typeof data === "object" && isFinite(data.seconds)) {
          return {
            seconds: Math.max(0, Number(data.seconds)),
            closed: Math.max(0, Number(data.closed) || 0)
          };
        }
      } catch (error) {}
      return { seconds: 0, closed: 0 };
    }

    function saveBest(seconds, closed) {
      var result = { seconds: Math.round(seconds), closed: closed };
      var record =
        !best.seconds ||
        result.seconds > best.seconds ||
        (result.seconds === best.seconds && result.closed > best.closed);
      if (record) {
        best = result;
        try {
          window.localStorage.setItem(STORE_KEY, JSON.stringify(best));
        } catch (error) {}
      }
      return record;
    }

    function announce(text) {
      if (!els.status) return;
      els.status.textContent = text;
    }

    function countOpen() {
      var count = 0;
      for (var i = 0; i < faucets.length; i += 1) {
        if (faucets[i].open) count += 1;
      }
      return count;
    }

    function paintHud() {
      var percent = Math.round(model.fillRatio() * 100);
      var open = countOpen();
      if (els.time) els.time.textContent = formatTime(gameTime);
      if (els.open) els.open.textContent = String(open);
      if (els.closed) els.closed.textContent = String(closedCount);
      if (els.best) els.best.textContent = formatTime(best.seconds);
      if (els.meterFill) els.meterFill.style.width = Math.min(100, percent) + "%";
      if (els.percent) els.percent.textContent = percent + "%";
      if (els.meter) els.meter.classList.toggle("is-high", percent >= 70);
      canvas.setAttribute(
        "aria-label",
        "Tanque de agua al " + percent + " por ciento. " + open + " grifos abiertos."
      );
    }

    function buildFaucets() {
      if (!els.grid) return;
      els.grid.innerHTML = "";
      for (var i = 0; i < FAUCET_COUNT; i += 1) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "faucet is-closed";
        button.setAttribute("data-faucet-index", String(i));
        button.setAttribute("aria-pressed", "false");
        button.setAttribute("aria-label", "Grifo " + (i + 1) + " cerrado");
        button.innerHTML = TAP_SVG;
        button.addEventListener("click", onFaucetClick);
        els.grid.appendChild(button);
        faucets.push({
          el: button,
          index: i,
          open: false,
          openAt: 0,
          closedUntil: 0,
          nextSplash: 0,
          spoutX: 0,
          spoutY: 0
        });
      }
      els.grid.inert = true;
    }

    function onFaucetClick(event) {
      var index = Number(event.currentTarget.getAttribute("data-faucet-index"));
      var f = faucets[index];
      if (!f || !running) return;
      if (f.open) {
        closeFaucet(index);
      } else {
        openFaucet(f);
        paintHud();
        announce("Grifo abierto. Toca otra vez para cerrarlo.");
      }
    }

    function applyOpen(faucet, open) {
      faucet.open = open;
      faucet.el.classList.toggle("is-open", open);
      faucet.el.classList.toggle("is-closed", !open);
      faucet.el.setAttribute("aria-pressed", String(open));
      faucet.el.setAttribute(
        "aria-label",
        open
          ? "Grifo " + (faucet.index + 1) + " abierto. Tocar para cerrar."
          : "Grifo " + (faucet.index + 1) + " cerrado"
      );
    }

    function openFaucet(faucet) {
      applyOpen(faucet, true);
      faucet.openAt = gameTime;
      faucet.nextSplash = 0;
    }

    function closeFaucet(index) {
      var f = faucets[index];
      if (!f || !f.open || !running) return;
      applyOpen(f, false);
      f.closedUntil = gameTime + 0.3;
      closedCount += 1;
      if (navigator.vibrate) navigator.vibrate(18);
      paintHud();
      var remaining = countOpen();
      announce(
        "Grifo cerrado. " +
          (remaining === 0
            ? "Todos los grifos cerrados."
            : remaining === 1
              ? "Queda 1 abierto."
              : "Quedan " + remaining + " abiertos.")
      );
    }

    function openRandom() {
      var candidates = [];
      for (var i = 0; i < faucets.length; i += 1) {
        var f = faucets[i];
        if (!f.open && gameTime >= f.closedUntil) candidates.push(f);
      }
      if (!candidates.length) return false;
      var chosen = candidates[Math.floor(Math.random() * candidates.length)];
      openFaucet(chosen);
      return true;
    }

    function tickSpawn() {
      if (gameTime < nextSpawnAt) return;
      openRandom();
      if (gameTime > 22 && Math.random() < Math.min(0.38, (gameTime - 22) / 140)) {
        openRandom();
      }
      nextSpawnAt = gameTime + spawnDelay(gameTime) * (0.82 + Math.random() * 0.36);
    }

    function screenAngle() {
      var orientation = window.screen && window.screen.orientation;
      if (orientation && typeof orientation.angle === "number") return orientation.angle;
      if (typeof window.orientation === "number") return window.orientation;
      return 0;
    }

    function onOrientation(event) {
      if (event.gamma === null && event.beta === null) return;
      var next = normalizeTilt(event.gamma, event.beta, screenAngle());
      gyroSeen = true;
      gyroTilt += (next - gyroTilt) * 0.35;
    }

    function addOrientationListener() {
      if (gyroBound) return;
      gyroBound = true;
      window.addEventListener("deviceorientation", onOrientation, true);
    }

    function enableGyro() {
      if (gyroInitiated) return;
      gyroInitiated = true;
      var DOE = window.DeviceOrientationEvent;
      if (!DOE) return;
      if (typeof DOE.requestPermission === "function") {
        try {
          var request = DOE.requestPermission();
          if (request && typeof request.then === "function") {
            request
              .then(function (state) {
                if (state === "granted") addOrientationListener();
              })
              .catch(function () {});
            return;
          }
        } catch (error) {}
        return;
      }
      addOrientationListener();
    }

    function readTilt(dt) {
      if (gyroSeen) return gyroTilt;
      var target = keyDirection * 0.85;
      keyTilt += (target - keyTilt) * Math.min(1, dt * 5);
      return keyTilt;
    }

    function onKeyDown(event) {
      if (!running) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (gyroSeen) return;
      keyDirection = event.key === "ArrowLeft" ? -1 : 1;
      event.preventDefault();
    }

    function onKeyUp(event) {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") keyDirection = 0;
    }

    function resizeCanvas() {
      var rect = board.getBoundingClientRect();
      var nextW = Math.max(1, Math.round(rect.width));
      var nextH = Math.max(1, Math.round(rect.height));
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      if (nextW === W && nextH === H && dpr === DPR) return;
      W = nextW;
      H = nextH;
      DPR = dpr;
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      model.resize(W, H);
      layoutFaucets();
      if (!running) draw(performance.now());
    }

    function layoutFaucets() {
      if (!els.grid) return;
      var spec = gridFor(W, H);
      els.grid.style.setProperty("--fg-cols", String(spec.cols));
      els.grid.style.setProperty("--fg-rows", String(spec.rows));
      els.grid.style.setProperty("--fg-bottom", Math.round(H * 0.26) + "px");
      var gridStyle = window.getComputedStyle(els.grid);
      var padTop = parseFloat(gridStyle.paddingTop) || 0;
      var padRight = parseFloat(gridStyle.paddingRight) || 0;
      var padBottom = parseFloat(gridStyle.paddingBottom) || 0;
      var padLeft = parseFloat(gridStyle.paddingLeft) || 0;
      var gapX = parseFloat(gridStyle.columnGap) || 0;
      var gapY = parseFloat(gridStyle.rowGap) || 0;
      var cellW = (W - padLeft - padRight - gapX * (spec.cols - 1)) / spec.cols;
      var cellH = (H - padTop - padBottom - gapY * (spec.rows - 1)) / spec.rows;
      var size = Math.round(Math.max(44, Math.min(160, Math.min(cellW, cellH) * 0.86)));
      for (var s = 0; s < faucets.length; s += 1) {
        faucets[s].el.style.width = size + "px";
        faucets[s].el.style.height = size + "px";
      }
      var boardRect = board.getBoundingClientRect();
      for (var i = 0; i < faucets.length; i += 1) {
        var f = faucets[i];
        var rect = f.el.getBoundingClientRect();
        var scale = Math.min(rect.width / TAP_VIEW.w, rect.height / TAP_VIEW.h);
        var offsetX = (rect.width - TAP_VIEW.w * scale) / 2;
        var offsetY = (rect.height - TAP_VIEW.h * scale) / 2;
        f.spoutX =
          rect.left - boardRect.left + offsetX + (TAP_VIEW.mouthX - TAP_VIEW.x) * scale;
        f.spoutY =
          rect.top - boardRect.top + offsetY + (TAP_VIEW.mouthY - TAP_VIEW.y) * scale;
      }
    }

    function drawWall() {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#1b1133");
      g.addColorStop(0.55, "#140d28");
      g.addColorStop(1, "#0a0617");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = "rgba(255,255,255,0.045)";
      ctx.lineWidth = 1;
      var tile = 52;
      ctx.beginPath();
      for (var x = 0; x <= W; x += tile) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, H);
      }
      for (var y = 0; y <= H; y += tile) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(W, y + 0.5);
      }
      ctx.stroke();

      var glow = ctx.createLinearGradient(0, 0, 0, H * 0.42);
      glow.addColorStop(0, "rgba(121,226,255,0.1)");
      glow.addColorStop(1, "rgba(121,226,255,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H * 0.42);

      ctx.fillStyle = "rgba(255,107,94,0.38)";
      ctx.fillRect(0, 0, W, 3);
    }

    function drawWater(t) {
      var level = model.getLevel();
      if (level <= 0.4) return;
      var cols = model.getCols();
      var i;
      var top = H;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (i = 0; i < cols; i += 1) {
        var x = (i / (cols - 1)) * W;
        var y = H - model.surfaceAt(i);
        if (y < top) top = y;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      var g = ctx.createLinearGradient(0, Math.max(0, top - 6), 0, H);
      g.addColorStop(0, "rgba(159,240,255,0.96)");
      g.addColorStop(0.12, "rgba(91,196,255,0.95)");
      g.addColorStop(0.45, "rgba(47,124,246,0.94)");
      g.addColorStop(1, "rgba(14,32,118,0.97)");
      ctx.fillStyle = g;
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.lineWidth = 2;
      for (var c = 0; c < 3; c += 1) {
        var yy = top + (H - top) * (0.22 + c * 0.24);
        ctx.beginPath();
        for (var x2 = 0; x2 <= W; x2 += 12) {
          var wave = reduceMotion ? 0 : Math.sin(x2 * 0.018 + t * (0.7 + c * 0.2) + c) * 6;
          if (x2 === 0) ctx.moveTo(x2, yy + wave);
          else ctx.lineTo(x2, yy + wave);
        }
        ctx.stroke();
      }
      ctx.restore();

      ctx.beginPath();
      for (i = 0; i < cols; i += 1) {
        var sx = (i / (cols - 1)) * W;
        var sy = H - model.surfaceAt(i);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(121,226,255,0.18)";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = "rgba(230,255,255,0.92)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    function drawStreams(t) {
      for (var i = 0; i < faucets.length; i += 1) {
        var f = faucets[i];
        if (!f.open) continue;
        var x = f.spoutX;
        var y0 = f.spoutY;
        var cols = model.getCols();
        var col = clamp(Math.round((x / Math.max(1, W)) * (cols - 1)), 0, cols - 1);
        var surfaceY = H - model.surfaceAt(col);
        if (surfaceY <= y0 + 4) {
          if (!reduceMotion) {
            for (var b = 0; b < 2; b += 1) {
              var bx = x + Math.sin(t * 2.2 + b * 2 + i) * 5;
              var by = y0 - 2 - ((t * 14 + b * 17 + i * 9) % 18);
              ctx.beginPath();
              ctx.arc(bx, by, 1.6, 0, Math.PI * 2);
              ctx.fillStyle = "rgba(220,255,255,0.55)";
              ctx.fill();
            }
          }
          continue;
        }

        var steps = 7;
        ctx.beginPath();
        ctx.moveTo(x, y0);
        for (var s = 1; s <= steps; s += 1) {
          var p = s / steps;
          var y = y0 + (surfaceY - y0) * p;
          var wobble = reduceMotion
            ? 0
            : Math.sin(t * 9 + y * 0.06 + i * 1.7) * 2.2 * (1 - p * 0.35);
          ctx.lineTo(x + wobble, y);
        }
        ctx.strokeStyle = "rgba(169,243,255,0.72)";
        ctx.lineWidth = 2.2;
        ctx.lineCap = "round";
        ctx.stroke();

        ctx.fillStyle = "rgba(200,250,255,0.8)";
        for (var d = 1; d <= 2; d += 1) {
          var dp = (t * 0.8 + d * 0.37 + i * 0.21) % 1;
          var dy = y0 + (surfaceY - y0) * dp;
          ctx.beginPath();
          ctx.arc(x + Math.sin(t * 6 + d + i) * 2, dy, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }

        var ring = reduceMotion ? 0 : Math.sin(t * 10 + i) * 1.5;
        ctx.beginPath();
        ctx.ellipse(x, surfaceY, 7 + ring, 2.2, 0, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(220,255,255,0.55)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    function spawnDroplet(x, y) {
      if (reduceMotion) return;
      var count = 1 + Math.floor(Math.random() * 2);
      for (var i = 0; i < count; i += 1) {
        particles.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y - 2,
          vx: (Math.random() - 0.5) * 70,
          vy: -50 - Math.random() * 70,
          life: 0.45 + Math.random() * 0.35,
          r: 1 + Math.random() * 1.8
        });
      }
    }

    function updateEffects(dt) {
      var cols = model.getCols();
      for (var i = 0; i < faucets.length; i += 1) {
        var f = faucets[i];
        if (!f.open) continue;
        var col = clamp(
          Math.round((f.spoutX / Math.max(1, W)) * (cols - 1)),
          0,
          cols - 1
        );
        var surfaceY = H - model.surfaceAt(col);
        if (surfaceY <= f.spoutY + 4) continue;
        model.splash(col, -16 * dt);
        f.nextSplash -= dt;
        if (f.nextSplash <= 0) {
          f.nextSplash = 0.14 + Math.random() * 0.1;
          spawnDroplet(f.spoutX + (Math.random() - 0.5) * 10, surfaceY);
        }
      }

      for (var p = particles.length - 1; p >= 0; p -= 1) {
        var part = particles[p];
        part.life -= dt;
        if (part.life <= 0) {
          particles.splice(p, 1);
          continue;
        }
        part.vy += 420 * dt;
        part.x += part.vx * dt;
        part.y += part.vy * dt;
      }

      if (!reduceMotion && model.getLevel() > 10) {
        if (Math.random() < dt * 2.2 && bubbles.length < 26) {
          bubbles.push({
            x: Math.random() * W,
            y: H - Math.random() * model.getLevel() * 0.9,
            r: 1 + Math.random() * 2,
            vy: -(8 + Math.random() * 14),
            life: 2 + Math.random() * 2
          });
        }
      }
      for (var b = bubbles.length - 1; b >= 0; b -= 1) {
        var bubble = bubbles[b];
        bubble.life -= dt;
        bubble.y += bubble.vy * dt;
        if (bubble.life <= 0 || bubble.y < H - model.getLevel() - 10) {
          bubbles.splice(b, 1);
        }
      }

      if (particles.length > 90) particles.splice(0, particles.length - 90);
    }

    function drawParticles() {
      for (var i = 0; i < particles.length; i += 1) {
        var p = particles[i];
        ctx.globalAlpha = Math.min(1, p.life * 3);
        ctx.fillStyle = "rgba(200,250,255,0.9)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function drawBubbles() {
      ctx.fillStyle = "rgba(220,255,255,0.28)";
      for (var i = 0; i < bubbles.length; i += 1) {
        var b = bubbles[i];
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawWarning(t) {
      var alpha = 0.12 + Math.sin(t * 3) * 0.05;
      var g = ctx.createLinearGradient(0, 0, 0, 46);
      g.addColorStop(0, "rgba(255,107,94," + Math.max(0.04, alpha) + ")");
      g.addColorStop(1, "rgba(255,107,94,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, 46);
    }

    function draw(now) {
      var t = (now || 0) / 1000;
      ctx.clearRect(0, 0, W, H);
      drawWall();
      drawWater(t);
      drawStreams(t);
      drawParticles();
      drawBubbles();
      if (model.fillRatio() > 0.72) drawWarning(t);
    }

    function frame(now) {
      raf = 0;
      if (!running || !visible) return;
      raf = window.requestAnimationFrame(frame);
      if (!lastFrame) lastFrame = now;
      var dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
      lastFrame = now;

      gameTime += dt;
      var open = countOpen();
      model.addWater((H / FILL_SECONDS) * open * dt);
      model.setTilt(readTilt(dt));
      model.update(dt);
      updateEffects(dt);
      tickSpawn();

      hudClock += dt;
      if (hudClock >= 0.1) {
        hudClock = 0;
        paintHud();
      }

      if (model.getLevel() >= H - 0.5) {
        endGame();
        return;
      }
      draw(now);
    }

    function startLoop() {
      if (raf || !running || !visible) return;
      lastFrame = 0;
      raf = window.requestAnimationFrame(frame);
    }

    function stopLoop() {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
      lastFrame = 0;
    }

    function startGame() {
      enableGyro();
      if (els.start) els.start.hidden = true;
      if (els.end) els.end.hidden = true;
      if (els.grid) els.grid.inert = false;
      if (els.fullscreen) els.fullscreen.blur();
      model.reset();
      model.resize(W, H);
      for (var i = 0; i < faucets.length; i += 1) {
        faucets[i].closedUntil = 0;
        faucets[i].openAt = 0;
        applyOpen(faucets[i], false);
      }
      particles.length = 0;
      bubbles.length = 0;
      closedCount = 0;
      gameTime = 0;
      nextSpawnAt = 0.6;
      hudClock = 0;
      lastFrame = 0;
      running = true;
      paintHud();
      announce("Partida en marcha. Cierra los grifos abiertos antes de que el agua llegue arriba.");
      startLoop();
      draw(performance.now());
      if (faucets[0]) faucets[0].el.focus({ preventScroll: true });
    }

    function endGame() {
      if (!running) return;
      running = false;
      stopLoop();
      var seconds = Math.round(gameTime);
      var record = saveBest(seconds, closedCount);
      model.addWater(H);
      model.resize(W, H);
      paintHud();
      if (els.endKicker) {
        els.endKicker.textContent = record ? "Nuevo récord" : "Inundación total";
      }
      if (els.endTitle) {
        els.endTitle.textContent = record ? "Aguantaste más que nadie" : "El agua llegó arriba";
      }
      if (els.endTime) els.endTime.textContent = formatTime(seconds);
      if (els.endClosed) els.endClosed.textContent = String(closedCount);
      if (els.endBest) {
        els.endBest.textContent =
          "Récord: " +
          formatTime(best.seconds) +
          " · " +
          countLabel(best.closed, "grifo cerrado", "grifos cerrados");
      }
      if (els.end) els.end.hidden = false;
      if (els.grid) els.grid.inert = true;
      announce(
        "Fin: el agua ha llenado la pantalla. " +
          formatTime(seconds) +
          " y " +
          countLabel(closedCount, "grifo cerrado", "grifos cerrados") +
          "."
      );
      if (navigator.vibrate) navigator.vibrate([60, 50, 90]);
      draw(performance.now());
      if (els.again) els.again.focus({ preventScroll: true });
    }

    function nativeFullscreen() {
      var fs = document.fullscreenElement || document.webkitFullscreenElement || null;
      return fs && (fs === rootEl || rootEl.contains(fs)) ? fs : null;
    }

    function isImmersive() {
      return rootEl.classList.contains("is-immersive");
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
      window.setTimeout(function () {
        resizeCanvas();
        layoutFaucets();
        if (!running) draw(performance.now());
      }, 70);
    }

    function enterImmersive() {
      rootEl.classList.add("is-immersive");
      document.body.classList.add("is-locked");
      syncFullscreen();
      announce("Pantalla completa. Pulsa Escape para salir.");
    }

    function exitImmersive() {
      rootEl.classList.remove("is-immersive");
      document.body.classList.remove("is-locked");
      syncFullscreen();
    }

    function requestFullscreen() {
      if (isIOS()) {
        enterImmersive();
        return;
      }
      var request = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen;
      if (!request) {
        enterImmersive();
        return;
      }
      try {
        var result = request.call(rootEl, { navigationUI: "hide" });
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

    buildFaucets();
    resizeCanvas();
    model.reset();
    model.resize(W, H);
    model.addWater(H * 0.07);
    paintHud();
    draw(performance.now());

    if (els.begin) els.begin.addEventListener("click", startGame);
    if (els.restart) els.restart.addEventListener("click", startGame);
    if (els.again) els.again.addEventListener("click", startGame);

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
    document.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", function () {
      keyDirection = 0;
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stopLoop();
      } else if (running && visible) {
        startLoop();
      }
    });

    if ("ResizeObserver" in window) {
      var resizeObserver = new ResizeObserver(function () {
        resizeCanvas();
      });
      resizeObserver.observe(board);
    } else {
      window.addEventListener("resize", resizeCanvas);
    }

    window.addEventListener("orientationchange", function () {
      window.setTimeout(resizeCanvas, 150);
      window.setTimeout(layoutFaucets, 180);
    });

    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          visible = entries[0].isIntersecting;
          if (!visible) {
            stopLoop();
          } else if (running) {
            startLoop();
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(board);
    }
  }

  if (typeof document !== "undefined") init();

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      createWater: createWater,
      spawnDelay: spawnDelay,
      gridFor: gridFor,
      normalizeTilt: normalizeTilt,
      formatTime: formatTime
    };
  }
})(typeof window !== "undefined" ? window : globalThis);
