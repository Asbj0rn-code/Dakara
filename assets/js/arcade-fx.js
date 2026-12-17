/* DAKARA Entertainment — Arcade web: efectos compartidos.
   Sonido sintetizado con Web Audio (sin archivos), partículas en canvas y
   avisos flotantes. Respeta el silencio guardado y prefers-reduced-motion. */
(function (root) {
  "use strict";

  var SOUND_KEY = "dakara-arcade-sound";
  var audio = null;
  var master = null;
  var noiseBuf = null;

  function reducedMotion() {
    try {
      return !!(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (error) {
      return false;
    }
  }

  function soundOn() {
    try {
      return root.localStorage.getItem(SOUND_KEY) !== "off";
    } catch (error) {
      return true;
    }
  }

  function getCtx() {
    if (audio) {
      if (audio.state === "suspended" && typeof audio.resume === "function") {
        try {
          audio.resume();
        } catch (error) {}
      }
      return audio;
    }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    try {
      audio = new AC();
      master = audio.createGain();
      master.gain.value = 0.6;
      master.connect(audio.destination);
    } catch (error) {
      audio = null;
      master = null;
    }
    return audio;
  }

  function tone(freq, dur, opts) {
    var ctx = getCtx();
    if (!ctx || !master) return;
    opts = opts || {};
    var t0 = ctx.currentTime + (opts.delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = opts.type || "sine";
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t0 + dur);
    var vol = opts.vol == null ? 0.1 : opts.vol;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.min(0.02, dur * 0.35));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function noise(dur, opts) {
    var ctx = getCtx();
    if (!ctx || !master) return;
    opts = opts || {};
    if (!noiseBuf) {
      var len = Math.max(1, Math.floor(ctx.sampleRate * 0.8));
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    }
    var t0 = ctx.currentTime + (opts.delay || 0);
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    var filter = ctx.createBiquadFilter();
    filter.type = opts.type || "lowpass";
    filter.frequency.setValueAtTime(opts.freq || 1000, t0);
    if (opts.to) filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.to), t0 + dur);
    var gain = ctx.createGain();
    var vol = opts.vol == null ? 0.08 : opts.vol;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.min(0.03, dur * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  var SOUNDS = {
    click: function () {
      tone(340, 0.05, { type: "square", vol: 0.035, to: 260 });
    },
    flip: function () {
      tone(520, 0.07, { type: "triangle", vol: 0.06, to: 780 });
    },
    hint: function () {
      tone(440, 0.16, { type: "sine", vol: 0.07, to: 880 });
      tone(880, 0.12, { type: "sine", vol: 0.05, delay: 0.12 });
    },
    match: function () {
      tone(660, 0.1, { type: "triangle", vol: 0.09 });
      tone(990, 0.16, { type: "triangle", vol: 0.09, delay: 0.075 });
    },
    miss: function () {
      tone(220, 0.18, { type: "sawtooth", vol: 0.05, to: 120 });
    },
    correct: function () {
      tone(740, 0.09, { type: "triangle", vol: 0.085 });
      tone(1110, 0.16, { type: "triangle", vol: 0.085, delay: 0.07 });
    },
    wrong: function () {
      tone(240, 0.17, { type: "sawtooth", vol: 0.055, to: 125 });
    },
    win: function () {
      var notes = [523, 659, 784, 1047];
      for (var i = 0; i < notes.length; i += 1) {
        tone(notes[i], 0.3, { type: "triangle", vol: 0.085, delay: i * 0.095 });
      }
    },
    open: function () {
      tone(170, 0.1, { type: "triangle", vol: 0.07, to: 110 });
      noise(0.05, { type: "highpass", freq: 1400, vol: 0.025 });
    },
    close: function () {
      noise(0.07, { type: "bandpass", freq: 900, vol: 0.07 });
      tone(150, 0.08, { type: "square", vol: 0.05, to: 90 });
    },
    warn: function () {
      tone(880, 0.04, { type: "sine", vol: 0.03 });
    },
    drip: function () {
      tone(960, 0.06, { type: "sine", vol: 0.03, to: 640 });
    },
    splash: function () {
      noise(0.5, { type: "lowpass", freq: 1500, to: 260, vol: 0.14 });
      tone(110, 0.45, { type: "sine", vol: 0.1, to: 55 });
    }
  };

  function play(name) {
    if (!soundOn()) return;
    var fn = SOUNDS[name];
    if (!fn) return;
    try {
      fn();
    } catch (error) {}
  }

  function paintSound(btn) {
    var on = soundOn();
    btn.setAttribute("aria-pressed", String(on));
    btn.classList.toggle("is-off", !on);
    btn.title = on ? "Silenciar sonido" : "Activar sonido";
    var icon = btn.querySelector("[data-sound-icon]");
    if (icon) icon.textContent = on ? "🔊" : "🔇";
  }

  function bindSound(btn) {
    if (!btn || btn.__dakaraSound) return;
    btn.__dakaraSound = true;
    paintSound(btn);
    btn.addEventListener("click", function () {
      try {
        root.localStorage.setItem(SOUND_KEY, soundOn() ? "off" : "on");
      } catch (error) {}
      paintSound(btn);
      play("click");
    });
  }

  function bindSounds() {
    var list = document.querySelectorAll("[data-sound-toggle]");
    for (var i = 0; i < list.length; i += 1) bindSound(list[i]);
  }

  function unlock() {
    if (soundOn()) getCtx();
  }

  if (document && document.addEventListener) {
    document.addEventListener("pointerdown", unlock, true);
    document.addEventListener("keydown", unlock, true);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindSounds);
    } else {
      bindSounds();
    }
  }

  /* ---------------------------------------------------------------------
     Partículas en canvas (chispas y confeti)
     --------------------------------------------------------------------- */

  function makeLayer(host) {
    var canvas = document.createElement("canvas");
    canvas.className = "fx-layer";
    canvas.setAttribute("aria-hidden", "true");
    var w = Math.max(1, host.clientWidth || 300);
    var h = Math.max(1, host.clientHeight || 200);
    var dpr = Math.min(2, root.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    host.appendChild(canvas);
    return { canvas: canvas, ctx: ctx, w: w, h: h };
  }

  function run(host, particles, gravity, drag) {
    var layer = makeLayer(host);
    if (!layer) return;
    var ctx = layer.ctx;
    var start = 0;
    var last = 0;
    function step(now) {
      if (!start) {
        start = now;
        last = now;
      }
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      ctx.clearRect(0, 0, layer.w, layer.h);
      var alive = 0;
      for (var i = 0; i < particles.length; i += 1) {
        var p = particles[i];
        if (p.life <= 0) continue;
        alive += 1;
        p.life -= dt;
        p.vy += gravity * dt;
        p.vx *= 1 - drag * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        var alpha = Math.max(0, Math.min(1, p.life / p.fade));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === "rect") {
          ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (now - start > 4000 || alive === 0) {
        if (layer.canvas.parentNode) layer.canvas.parentNode.removeChild(layer.canvas);
        return;
      }
      root.requestAnimationFrame(step);
    }
    root.requestAnimationFrame(step);
  }

  function burst(host, x, y, opts) {
    if (!host || reducedMotion()) return;
    opts = opts || {};
    var colors = opts.colors && opts.colors.length ? opts.colors : ["#c8ff3e", "#f7f3e6", "#79e2ff"];
    var count = opts.count || 22;
    var rect = host.getBoundingClientRect();
    var px = x - rect.left;
    var py = y - rect.top;
    var list = [];
    for (var i = 0; i < count; i += 1) {
      var angle = Math.random() * Math.PI * 2;
      var speed = 70 + Math.random() * 190;
      list.push({
        x: px + (Math.random() - 0.5) * 10,
        y: py + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 70,
        size: 2.2 + Math.random() * 3.2,
        color: colors[i % colors.length],
        life: 0.5 + Math.random() * 0.35,
        fade: 0.45,
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 12,
        shape: Math.random() < 0.5 ? "rect" : "dot"
      });
    }
    run(host, list, 480, 1.4);
  }

  function confetti(host, opts) {
    if (!host || reducedMotion()) return;
    opts = opts || {};
    var colors =
      opts.colors && opts.colors.length
        ? opts.colors
        : ["#c8ff3e", "#ff6b5e", "#79e2ff", "#ffd84d", "#fff6e8"];
    var width = Math.max(1, host.clientWidth);
    var height = Math.max(1, host.clientHeight);
    var count = opts.count || 64;
    var list = [];
    for (var i = 0; i < count; i += 1) {
      list.push({
        x: Math.random() * width,
        y: -12 - Math.random() * height * 0.25,
        vx: (Math.random() - 0.5) * 70,
        vy: 90 + Math.random() * 160,
        size: 3 + Math.random() * 4,
        color: colors[i % colors.length],
        life: 1.4 + Math.random() * 0.9,
        fade: 0.6,
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 10,
        shape: Math.random() < 0.7 ? "rect" : "dot"
      });
    }
    run(host, list, 200, 0.5);
  }

  function callout(host, text, opts) {
    if (!host || !text) return;
    opts = opts || {};
    var node = document.createElement("span");
    node.className = "fx-callout";
    node.setAttribute("aria-hidden", "true");
    node.textContent = text;
    if (opts.color) node.style.setProperty("--fx-color", opts.color);
    if (opts.top != null) {
      node.style.setProperty("--fx-top", typeof opts.top === "number" ? opts.top + "%" : String(opts.top));
    }
    host.appendChild(node);
    root.setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 950);
  }

  /* ---------------------------------------------------------------------
     Foco atrapado en overlays modales
     --------------------------------------------------------------------- */

  function focusables(container) {
    var nodes = container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    var out = [];
    for (var i = 0; i < nodes.length; i += 1) {
      if (nodes[i].getClientRects().length && !(nodes[i].closest && nodes[i].closest("[inert]"))) {
        out.push(nodes[i]);
      }
    }
    return out;
  }

  function trapFocus(container, event) {
    if (!container || !event || event.key !== "Tab") return false;
    var list = focusables(container);
    if (!list.length) return false;
    var first = list[0];
    var last = list[list.length - 1];
    var active = document.activeElement;
    if (!container.contains(active)) {
      (event.shiftKey ? last : first).focus();
      event.preventDefault();
      return true;
    }
    if (event.shiftKey && active === first) {
      last.focus();
      event.preventDefault();
      return true;
    }
    if (!event.shiftKey && active === last) {
      first.focus();
      event.preventDefault();
      return true;
    }
    return false;
  }

  root.DAKARA_FX = {
    soundOn: soundOn,
    play: play,
    bindSound: bindSound,
    burst: burst,
    confetti: confetti,
    callout: callout,
    reducedMotion: reducedMotion,
    trapFocus: trapFocus
  };
})(window);
