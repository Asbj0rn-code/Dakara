/* DAKARA Entertainment — Arcade web: Ruta Verde
   Runner de bicicleta por una ciudad que empieza gris y se vuelve verde.
   Un toque o espacio para saltar (mantener = más alto), botón o flecha
   abajo para agacharse; semillas y árboles cada 100 m o 5 semillas.
   El motor de simulación no toca el DOM y se exporta para probarlo en Node. */
(function (root) {
  "use strict";

  var CFG = {
    WORLD_W: 480,
    MIN_H: 270,
    ROAD_H: 58,
    PX_PER_METER: 18,
    PLAYER_X: 70,
    PLAYER_W: 34,
    PLAYER_H: 58,
    DUCK_W: 46,
    DUCK_H: 34,
    JUMP_V: 510,
    GRAVITY: 1750,
    HOLD_GRAVITY: 1000,
    FAST_FALL: 3.2,
    BASE_FACTOR: 0.52,
    MAX_FACTOR: 0.92,
    RAMP_METERS: 800,
    TREE_METERS: 100,
    SEEDS_PER_TREE: 5,
    FIRST_SPAWN: 1.35,
    SEED_FIRST: 1.9,
    SEED_MIN_H: 50,
    SEED_MAX_H: 118
  };

  var OBSTACLES = {
    cono: { w: 18, h: 26, fly: 0 },
    charco: { w: 44, h: 8, fly: 0 },
    auto: { w: 92, h: 46, fly: 0 },
    paloma: { w: 32, h: 22, fly: 46 }
  };

  var TAU = Math.PI * 2;

  /* ---------------------------------------------------------------------
     Motor de simulación (sin DOM)
     --------------------------------------------------------------------- */

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function speedFactor(meters) {
    return Math.min(
      CFG.MAX_FACTOR,
      CFG.BASE_FACTOR + ((CFG.MAX_FACTOR - CFG.BASE_FACTOR) * Math.max(0, meters)) / CFG.RAMP_METERS
    );
  }

  function kindsFor(meters) {
    var list = [{ type: "cono", weight: 3 }];
    if (meters >= 45) list.push({ type: "charco", weight: 2 });
    if (meters >= 75) list.push({ type: "auto", weight: 3 });
    if (meters >= 140) list.push({ type: "paloma", weight: 2 });
    return list;
  }

  function createWorld(opts) {
    opts = opts || {};
    var width = opts.width || CFG.WORLD_W;
    return {
      width: width,
      rng: makeRng(opts.seed == null ? 1 : opts.seed),
      time: 0,
      dist: 0,
      meters: 0,
      factor: CFG.BASE_FACTOR,
      speed: width * CFG.BASE_FACTOR,
      player: { x: CFG.PLAYER_X, y: 0, vy: 0, ducking: false, grounded: true },
      obstacles: [],
      seeds: [],
      seedCount: 0,
      trees: 0,
      green: 0.08,
      spawnIn: CFG.FIRST_SPAWN,
      seedIn: CFG.SEED_FIRST,
      lastType: "",
      over: false
    };
  }

  function spawnObstacle(world) {
    var list = kindsFor(world.meters);
    var total = 0;
    var i;
    for (i = 0; i < list.length; i += 1) total += list[i].weight;
    var roll = world.rng() * total;
    var chosen = list[0].type;
    for (i = 0; i < list.length; i += 1) {
      roll -= list[i].weight;
      if (roll <= 0) {
        chosen = list[i].type;
        break;
      }
    }
    if (chosen === world.lastType && (chosen === "paloma" || chosen === "auto")) {
      chosen = "cono";
    }
    var spawnX = world.width + 24;
    if (chosen === "paloma") {
      for (i = 0; i < world.seeds.length; i += 1) {
        var s = world.seeds[i];
        if (Math.abs(s.x - spawnX) < 90 && s.h > 32 && s.h < 76) {
          chosen = "cono";
          break;
        }
      }
    }
    var def = OBSTACLES[chosen];
    world.obstacles.push({ type: chosen, x: spawnX, w: def.w, h: def.h, fly: def.fly, seed: world.dist });
    world.lastType = chosen;
    var base = 1.28 - (world.factor - CFG.BASE_FACTOR) * 0.35;
    if (chosen === "auto") base += 0.14;
    world.spawnIn = base + world.rng() * 0.75;
  }

  function spawnSeed(world) {
    var x = world.width + 26;
    var i;
    for (i = 0; i < world.obstacles.length; i += 1) {
      var o = world.obstacles[i];
      if (o.fly > 0 && Math.abs(o.x + o.w / 2 - x) < 78) return false;
    }
    var h = CFG.SEED_MIN_H + world.rng() * (CFG.SEED_MAX_H - CFG.SEED_MIN_H);
    world.seeds.push({ x: x, h: h, phase: world.rng() * TAU });
    world.seedIn = 1.9 + world.rng() * 1.9;
    return true;
  }

  function hitsPlayer(player, obstacle) {
    var halfW = (player.ducking ? CFG.DUCK_W : CFG.PLAYER_W) / 2;
    var bodyH = player.ducking ? CFG.DUCK_H : CFG.PLAYER_H;
    var pLeft = player.x - halfW + 3;
    var pRight = player.x + halfW - 3;
    var oLeft = obstacle.x + 2;
    var oRight = obstacle.x + obstacle.w - 2;
    if (pRight <= oLeft || pLeft >= oRight) return false;
    var pBottom = player.y + 2;
    var pTop = player.y + bodyH - 3;
    var oBottom = obstacle.fly + 2;
    var oTop = obstacle.fly + obstacle.h - 3;
    return pTop > oBottom && pBottom < oTop;
  }

  function stepWorld(world, dt, input) {
    var events = [];
    if (world.over) return events;
    input = input || {};
    dt = clamp(dt, 0, 0.05);
    var p = world.player;
    var i;

    world.time += dt;
    world.factor = speedFactor(world.meters);
    world.speed = world.width * world.factor;
    world.dist += world.speed * dt;
    world.meters = Math.floor(world.dist / CFG.PX_PER_METER);

    if (p.grounded && input.jump) {
      p.vy = CFG.JUMP_V;
      p.grounded = false;
      events.push({ type: "jump" });
    }
    if (!p.grounded) {
      var g = CFG.GRAVITY;
      if (input.duck) g = CFG.GRAVITY * CFG.FAST_FALL;
      else if (input.hold && p.vy > 0) g = CFG.HOLD_GRAVITY;
      p.vy -= g * dt;
      p.y += p.vy * dt;
      if (p.y <= 0) {
        p.y = 0;
        p.vy = 0;
        p.grounded = true;
      }
    }
    p.ducking = !!input.duck;

    for (i = world.seeds.length - 1; i >= 0; i -= 1) {
      var s = world.seeds[i];
      s.x -= world.speed * dt;
      if (s.x < -30) {
        world.seeds.splice(i, 1);
        continue;
      }
      var halfW = (p.ducking ? CFG.DUCK_W : CFG.PLAYER_W) / 2;
      var bodyH = p.ducking ? CFG.DUCK_H : CFG.PLAYER_H;
      if (Math.abs(s.x - p.x) < halfW + 11 && s.h + 11 > p.y && s.h - 11 < p.y + bodyH) {
        world.seeds.splice(i, 1);
        world.seedCount += 1;
        events.push({ type: "seed", x: s.x, h: s.h });
      }
    }

    var trees = Math.floor(world.meters / CFG.TREE_METERS) + Math.floor(world.seedCount / CFG.SEEDS_PER_TREE);
    if (trees > world.trees) {
      world.trees = trees;
      events.push({ type: "tree", trees: trees });
    }
    world.green = clamp(0.08 + world.meters / 650 + world.seedCount / 90, 0, 1);

    var crashed = false;
    for (i = world.obstacles.length - 1; i >= 0; i -= 1) {
      var o = world.obstacles[i];
      o.x -= world.speed * dt;
      if (o.x + o.w < -40) {
        world.obstacles.splice(i, 1);
        continue;
      }
      if (!crashed && hitsPlayer(p, o)) {
        crashed = true;
        world.over = true;
        events.push({ type: "crash", obstacle: o.type });
      }
    }
    if (crashed) return events;

    world.spawnIn -= dt;
    if (world.spawnIn <= 0) spawnObstacle(world);
    world.seedIn -= dt;
    if (world.seedIn <= 0) {
      if (!spawnSeed(world)) world.seedIn = 0.45;
    }
    return events;
  }

  /* ---------------------------------------------------------------------
     Dibujo en canvas (coordenadas lógicas: ancho 480, alto variable)
     Estilo inspirado en Moebius: línea fina de tinta, color plano luminoso
     en tonos pastel (fucsia, turquesa, ocre) y sombras con tramado y
     punteado en lugar de masas oscuras.
     --------------------------------------------------------------------- */

  var INK = "#2a1c52";
  var PAPER = "#fff4e0";
  /* Tonos de verde para árboles y arbustos: [principal, claro, oscuro] */
  var TREE_TONES = [
    [[127, 227, 192], [169, 242, 214], [76, 199, 164]],
    [[168, 228, 104], [208, 244, 154], [116, 186, 78]],
    [[70, 196, 150], [124, 230, 188], [36, 150, 116]],
    [[92, 206, 214], [150, 236, 238], [48, 164, 176]],
    [[182, 226, 156], [214, 242, 190], [130, 190, 112]]
  ];

  function hash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function mixRgb(a, b, t) {
    t = clamp(t, 0, 1);
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    ];
  }

  function css(c, alpha) {
    var r = c[0] | 0;
    var g = c[1] | 0;
    var b = c[2] | 0;
    return alpha == null ? "rgb(" + r + "," + g + "," + b + ")" : "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
  }

  function inkLine(ctx, width, alpha) {
    ctx.strokeStyle = alpha == null ? INK : "rgba(42, 28, 82, " + alpha + ")";
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* Tramado (cross-hatching) de líneas diagonales dentro de un rectángulo */
  function hatchRect(ctx, x, y, w, h, gap, alpha) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    inkLine(ctx, 1, alpha);
    ctx.beginPath();
    var start = -h * 0.75;
    for (var i = start; i < w + h * 0.75; i += gap) {
      ctx.moveTo(x + i, y + h);
      ctx.lineTo(x + i + h * 0.75, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  /* Tramado cruzado (dos direcciones) para más densidad en los edificios */
  function crossHatchRect(ctx, x, y, w, h, gap, alpha) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    inkLine(ctx, 1, alpha);
    ctx.beginPath();
    for (var i = -h * 0.75; i < w + h * 0.75; i += gap) {
      ctx.moveTo(x + i, y + h);
      ctx.lineTo(x + i + h * 0.75, y);
      ctx.moveTo(x + i, y);
      ctx.lineTo(x + i + h * 0.75, y + h);
    }
    ctx.stroke();
    ctx.restore();
  }

  /* Punteado (stippling) determinista dentro de un rectángulo */
  function stipple(ctx, x, y, w, h, count, seed, color, alpha) {
    ctx.save();
    ctx.fillStyle = color || INK;
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.beginPath();
    for (var i = 0; i < count; i += 1) {
      var px = x + hash(seed + i * 3.17) * w;
      var py = y + hash(seed + i * 7.73 + 5.1) * h;
      var sr = 0.55 + hash(seed + i * 1.31) * 0.65;
      ctx.moveTo(px + sr, py);
      ctx.arc(px, py, sr, 0, TAU);
    }
    ctx.fill();
    ctx.restore();
  }

  /* Sombra de suelo a base de rayitas inclinadas, sin masas oscuras */
  function groundHatch(ctx, cx, gy, width, alpha) {
    inkLine(ctx, 1.1, alpha == null ? 0.5 : alpha);
    var half = width / 2;
    var n = 4;
    ctx.beginPath();
    for (var i = 0; i < n; i += 1) {
      var t = i / (n - 1);
      var x = cx - half + t * (width - 8);
      ctx.moveTo(x, gy + 9);
      ctx.lineTo(x + 6, gy + 3);
    }
    ctx.stroke();
  }

  /* Halo claro detrás de los obstáculos para despegarlos del fondo */
  function obstacleHalo(ctx, cx, cy, r) {
    var g = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r);
    g.addColorStop(0, "rgba(255, 248, 230, 0.6)");
    g.addColorStop(0.68, "rgba(255, 248, 230, 0.34)");
    g.addColorStop(1, "rgba(255, 248, 230, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
  }

  /* Copa de árbol estilo Moebius: nube lobulada de contorno limpio */
  function canopyPath(ctx, cx, cy, r) {
    ctx.beginPath();
    ctx.moveTo(cx - r * 1.25, cy + r * 0.35);
    ctx.quadraticCurveTo(cx - r * 1.5, cy - r * 0.15, cx - r * 0.95, cy - r * 0.3);
    ctx.quadraticCurveTo(cx - r * 0.92, cy - r * 1.0, cx - r * 0.25, cy - r * 0.82);
    ctx.quadraticCurveTo(cx + r * 0.15, cy - r * 1.4, cx + r * 0.72, cy - r * 0.78);
    ctx.quadraticCurveTo(cx + r * 1.32, cy - r * 0.68, cx + r * 1.2, cy - r * 0.05);
    ctx.quadraticCurveTo(cx + r * 1.06, cy + r * 0.48, cx + r * 0.5, cy + r * 0.4);
    ctx.quadraticCurveTo(cx - r * 0.3, cy + r * 0.75, cx - r * 1.25, cy + r * 0.35);
    ctx.closePath();
  }

  /* Nube lobulada: base plana y tres bultos, estilo Moebius */
  function cloudPath(ctx, cx, cy, w, h) {
    var x0 = cx - w / 2;
    var x1 = cx + w / 2;
    var base = cy + h * 0.32;
    ctx.beginPath();
    ctx.moveTo(x0 + w * 0.14, base);
    ctx.quadraticCurveTo(x0 - w * 0.03, base - h * 0.05, x0 + w * 0.06, base - h * 0.42);
    ctx.quadraticCurveTo(x0 + w * 0.12, base - h * 0.78, x0 + w * 0.3, base - h * 0.62);
    ctx.quadraticCurveTo(x0 + w * 0.36, base - h * 1.12, x0 + w * 0.55, base - h * 0.95);
    ctx.quadraticCurveTo(x0 + w * 0.7, base - h * 1.25, x0 + w * 0.8, base - h * 0.7);
    ctx.quadraticCurveTo(x0 + w * 1.0, base - h * 0.72, x1 - w * 0.05, base - h * 0.34);
    ctx.quadraticCurveTo(x1 - w * 0.02, base, x0 + w * 0.78, base);
    ctx.closePath();
  }

  /* Flores fucsia sobre copas y arbustos cuando hay semillas recogidas.
     La semilla (seed) es estable por árbol para que no se muevan al rodar. */
  function drawBlossoms(ctx, cx, cy, spread, count, seed, strength) {
    ctx.fillStyle = "#ff6fd0";
    for (var i = 0; i < count; i += 1) {
      if (hash(seed + i * 2.3) > strength) continue;
      var bx = cx + (hash(seed + i * 5.1) - 0.5) * spread;
      var by = cy + (hash(seed + i * 8.7 + 2) - 0.5) * spread * 0.7;
      var br = 1.7 + hash(seed + i) * 0.8;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, TAU);
      ctx.fill();
      inkLine(ctx, 0.9);
      ctx.stroke();
    }
  }

  function drawTree(ctx, x, gy, size, variant, bloom, key, night) {
    variant = variant || 0;
    bloom = bloom || 0;
    key = key || 1;
    night = night || 0;
    var trunkH = size * 0.44;
    var tone = TREE_TONES[Math.floor(hash(key * 2.37 + 5.1) * TREE_TONES.length) % TREE_TONES.length];
    var tt0 = mixRgb(tone[0], [22, 40, 68], night * 0.55);
    var tt1 = mixRgb(tone[1], [40, 64, 100], night * 0.55);
    var tt2 = mixRgb(tone[2], [14, 30, 56], night * 0.55);
    var trunkColor = css(mixRgb(mixRgb([232, 176, 90], [206, 150, 76], hash(key * 1.9 + 0.4)), [70, 60, 78], night * 0.5));
    if (variant === 2) {
      // ciprés alto y estrecho
      var hC = size * 1.28;
      ctx.beginPath();
      ctx.rect(x - 2.2, gy - 8, 4.4, 9);
      ctx.fillStyle = trunkColor;
      ctx.fill();
      inkLine(ctx, 1.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, gy - hC);
      ctx.quadraticCurveTo(x + size * 0.24, gy - hC * 0.62, x + size * 0.17, gy - 8);
      ctx.lineTo(x - size * 0.17, gy - 8);
      ctx.quadraticCurveTo(x - size * 0.24, gy - hC * 0.62, x, gy - hC);
      ctx.closePath();
      ctx.fillStyle = css(tt2);
      ctx.fill();
      inkLine(ctx, 1.6);
      ctx.stroke();
      inkLine(ctx, 1, 0.45);
      for (var cI = 0; cI < 4; cI += 1) {
        var cyy = gy - hC * (0.78 - cI * 0.16);
        ctx.beginPath();
        ctx.moveTo(x - size * 0.09, cyy);
        ctx.quadraticCurveTo(x, cyy - 5, x + size * 0.09, cyy + 2);
        ctx.stroke();
      }
      ctx.strokeStyle = css(tt1, 0.85);
      ctx.lineWidth = 1.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x - size * 0.06, gy - hC * 0.76);
      ctx.quadraticCurveTo(x - size * 0.12, gy - hC * 0.5, x - size * 0.08, gy - hC * 0.22);
      ctx.stroke();
      stipple(ctx, x - size * 0.05, gy - hC * 0.58, size * 0.16, hC * 0.4, 5, key * 1.7 + 1.3, INK, 0.45);
      return;
    }
    if (variant === 3) {
      // palmera estilizada
      var hP = size * 1.16;
      var topX = x + size * 0.2;
      var topY = gy - hP;
      ctx.beginPath();
      ctx.moveTo(x - 3.2, gy + 1);
      ctx.quadraticCurveTo(x - 1, gy - hP * 0.5, topX - 2, topY);
      ctx.lineTo(topX + 2, topY);
      ctx.quadraticCurveTo(x + 3.4, gy - hP * 0.5, x + 3.4, gy + 1);
      ctx.closePath();
      ctx.fillStyle = trunkColor;
      ctx.fill();
      inkLine(ctx, 1.5);
      ctx.stroke();
      inkLine(ctx, 0.9, 0.45);
      for (var pI = 1; pI <= 3; pI += 1) {
        var pt = pI / 4;
        var pxx = x + (topX - x) * Math.pow(pt, 1.6);
        var pyy = gy - hP * pt;
        ctx.beginPath();
        ctx.moveTo(pxx - 2.2, pyy);
        ctx.lineTo(pxx + 2.4, pyy);
        ctx.stroke();
      }
      var fronds = [-2.7, -2.15, -1.57, -1.0, -0.45];
      for (var fI = 0; fI < fronds.length; fI += 1) {
        var fa = fronds[fI];
        var fl = size * (fI === 2 ? 0.48 : 0.42);
        var tipX = topX + Math.cos(fa) * fl;
        var tipY = topY + Math.sin(fa) * fl + fl * 0.3;
        var midX = topX + Math.cos(fa) * fl * 0.55;
        var midY = topY + Math.sin(fa) * fl * 0.55;
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(midX, midY - fl * 0.22, tipX, tipY);
        ctx.quadraticCurveTo(midX, midY + fl * 0.2, topX, topY + 1.5);
        ctx.closePath();
        ctx.fillStyle = fI % 2 ? css(tt2) : css(tt0);
        ctx.fill();
        inkLine(ctx, 1.4);
        ctx.stroke();
        inkLine(ctx, 0.9, 0.5);
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(midX, midY, tipX, tipY);
        ctx.stroke();
      }
      if (bloom > 0.45 && hash(key * 3.7 + 0.5) < bloom) {
        ctx.fillStyle = "#ff6fd0";
        ctx.beginPath();
        ctx.arc(topX - 2.6, topY + 2.8, 2, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(topX + 2.6, topY + 2.6, 1.8, 0, TAU);
        ctx.fill();
        inkLine(ctx, 0.9);
        ctx.beginPath();
        ctx.arc(topX - 2.6, topY + 2.8, 2, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(topX + 2.6, topY + 2.6, 1.8, 0, TAU);
        ctx.stroke();
      }
      return;
    }
    // tronco común para el árbol frondoso (0) y el de copa redonda (1)
    inkLine(ctx, 1.6);
    ctx.fillStyle = trunkColor;
    ctx.beginPath();
    ctx.moveTo(x - 3, gy + 1);
    ctx.quadraticCurveTo(x - 1.5, gy - trunkH * 0.5, x - 2.2, gy - trunkH);
    ctx.lineTo(x + 2.2, gy - trunkH);
    ctx.quadraticCurveTo(x + 1.5, gy - trunkH * 0.5, x + 3.2, gy + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    var cy = gy - trunkH - size * 0.16;
    var r = size * 0.34;
    if (variant === 1) {
      ctx.beginPath();
      ctx.arc(x, cy - r * 0.1, r, 0, TAU);
      ctx.fillStyle = css(tt0);
      ctx.fill();
      inkLine(ctx, 1.6);
      ctx.stroke();
      ctx.fillStyle = css(tt1, 0.9);
      ctx.beginPath();
      ctx.arc(x - r * 0.24, cy - r * 0.32, r * 0.4, 0, TAU);
      ctx.fill();
      inkLine(ctx, 1, 0.45);
      ctx.beginPath();
      ctx.arc(x, cy - r * 0.1, r * 0.7, Math.PI * 0.15, Math.PI * 0.78);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, cy - r * 0.1, r * 0.7, Math.PI * 1.15, Math.PI * 1.6);
      ctx.stroke();
      stipple(ctx, x + r * 0.05, cy - r * 0.25, r * 0.7, r * 0.75, 6, key * 2.9 + 2.9, INK, 0.45);
      if (bloom > 0.25) drawBlossoms(ctx, x, cy - r * 0.1, r * 1.35, 4, key * 5.9 + 7, bloom);
      return;
    }
    canopyPath(ctx, x, cy, r);
    ctx.fillStyle = css(tt0);
    ctx.fill();
    inkLine(ctx, 1.6);
    ctx.stroke();
    canopyPath(ctx, x - r * 0.2, cy - r * 0.16, r * 0.5);
    ctx.fillStyle = css(tt1, 0.9);
    ctx.fill();
    inkLine(ctx, 1, 0.4);
    ctx.beginPath();
    ctx.arc(x - r * 0.22, cy - r * 0.12, r * 0.52, Math.PI * 0.9, Math.PI * 1.72);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + r * 0.42, cy + r * 0.24, r * 0.42, Math.PI * 1.6, Math.PI * 2.3);
    ctx.stroke();
    stipple(ctx, x + r * 0.12, cy + r * 0.02, r * 0.62, r * 0.5, 5, key * 7.3 + 3, INK, 0.5);
    if (bloom > 0.25) drawBlossoms(ctx, x, cy, r * 1.5, 5, key * 5.9 + 3, bloom);
  }

  function drawBush(ctx, x, gy, size, green, bloom, key, night) {
    bloom = bloom || 0;
    key = key || 1;
    night = night || 0;
    var r = size * 0.55;
    var tone = TREE_TONES[Math.floor(hash(key * 2.37 + 5.1) * TREE_TONES.length) % TREE_TONES.length];
    var bt0 = mixRgb(tone[0], [22, 40, 68], night * 0.55);
    canopyPath(ctx, x, gy - r * 0.55, r);
    ctx.fillStyle = css(mixRgb([128, 200, 172], bt0, 0.45 + green * 0.55));
    ctx.fill();
    inkLine(ctx, 1.4);
    ctx.stroke();
    inkLine(ctx, 1, 0.42);
    ctx.beginPath();
    ctx.arc(x - r * 0.15, gy - r * 0.68, r * 0.45, Math.PI * 1.1, Math.PI * 1.75);
    ctx.stroke();
    stipple(ctx, x - r * 0.2, gy - r * 0.95, r * 0.95, r * 0.62, 4, key * 4.1 + 0.37, INK, 0.45);
    if (bloom > 0.3) drawBlossoms(ctx, x, gy - r * 0.65, r * 1.5, 3, key * 5.9 + 4.1, bloom);
  }

  /* Farola alta del plano cercano (entre los árboles y el ciclista) */
  function drawLamp(ctx, x, gy, green, night) {
    night = night || 0;
    if (night > 0.08) {
      ctx.fillStyle = "rgba(255, 230, 163, " + (night * 0.2).toFixed(3) + ")";
      ctx.beginPath();
      ctx.ellipse(x + 12, gy + 12, 42, 8, 0, 0, TAU);
      ctx.fill();
    }
    inkLine(ctx, 1.8, 0.95);
    ctx.fillStyle = css(mixRgb([58, 46, 100], [30, 56, 112], green));
    ctx.beginPath();
    ctx.moveTo(x - 5.5, gy + 2);
    ctx.lineTo(x - 3, gy - 8);
    ctx.lineTo(x + 3, gy - 8);
    ctx.lineTo(x + 5.5, gy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    inkLine(ctx, 3.2, 0.95);
    ctx.beginPath();
    ctx.moveTo(x, gy - 8);
    ctx.lineTo(x, gy - 112);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 244, 224, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 1.1, gy - 12);
    ctx.lineTo(x - 1.1, gy - 108);
    ctx.stroke();
    inkLine(ctx, 3.2, 0.95);
    ctx.beginPath();
    ctx.moveTo(x, gy - 112);
    ctx.quadraticCurveTo(x + 1, gy - 120, x + 10, gy - 120);
    ctx.lineTo(x + 20, gy - 120);
    ctx.lineTo(x + 20, gy - 116);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 230, 163, " + (0.16 + night * 0.3).toFixed(3) + ")";
    ctx.beginPath();
    ctx.arc(x + 20, gy - 110, 17 + night * 4, 0, TAU);
    ctx.fill();
    inkLine(ctx, 1.1, 0.35 + night * 0.25);
    ctx.beginPath();
    ctx.arc(x + 20, gy - 110, 15 + night * 3, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 20, gy - 110, 6.5, 0, TAU);
    ctx.fillStyle = night > 0.3 ? "#fff4cf" : "#ffe6a3";
    ctx.fill();
    inkLine(ctx, 1.6, 0.95);
    ctx.stroke();
    inkLine(ctx, 1, 0.45);
    ctx.beginPath();
    ctx.moveTo(x + 20, gy - 129);
    ctx.lineTo(x + 20, gy - 133);
    ctx.moveTo(x + 33, gy - 121);
    ctx.lineTo(x + 36, gy - 123);
    ctx.moveTo(x + 7, gy - 121);
    ctx.lineTo(x + 4, gy - 123);
    ctx.stroke();
  }

  function drawLeaf(ctx, cx, cy, rot) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-6.5, 0);
    ctx.quadraticCurveTo(0, -4.6, 6.5, 0);
    ctx.quadraticCurveTo(0, 4.6, -6.5, 0);
    ctx.closePath();
    ctx.fillStyle = "#d8ff6a";
    ctx.fill();
    inkLine(ctx, 1.4);
    ctx.stroke();
    inkLine(ctx, 0.9, 0.5);
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(4, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawSeed(ctx, s, gy, ambient, reduce) {
    var bob = reduce ? 0 : Math.sin(ambient * 4 + s.phase) * 3;
    var y = gy - s.h + bob;
    inkLine(ctx, 1, 0.32);
    ctx.beginPath();
    ctx.arc(s.x, y, 15, 0, TAU);
    ctx.stroke();
    inkLine(ctx, 1, 0.18);
    ctx.beginPath();
    ctx.arc(s.x, y, 20, 0, TAU);
    ctx.stroke();
    inkLine(ctx, 1.8);
    ctx.beginPath();
    ctx.moveTo(s.x, y + 9);
    ctx.quadraticCurveTo(s.x - 1.5, y + 4, s.x, y - 2);
    ctx.stroke();
    drawLeaf(ctx, s.x - 6.5, y - 4, -0.55);
    drawLeaf(ctx, s.x + 6.5, y - 6, 0.55);
  }

  function drawCone(ctx, o, gy) {
    var x = o.x;
    var baseY = gy + 2;
    var cx = x + o.w / 2;
    obstacleHalo(ctx, cx, baseY - 13, 30);
    groundHatch(ctx, cx, gy, o.w + 8, 0.7);
    inkLine(ctx, 2.3);
    ctx.beginPath();
    ctx.moveTo(x + 1, baseY - 3);
    ctx.quadraticCurveTo(x + 6, baseY - 12, cx, baseY - o.h);
    ctx.quadraticCurveTo(x + o.w - 6, baseY - 12, x + o.w - 1, baseY - 3);
    ctx.closePath();
    ctx.fillStyle = "#ff9f43";
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 3.4, baseY - 16.5);
    ctx.lineTo(cx + 3.4, baseY - 16.5);
    ctx.lineTo(cx + 2, baseY - 20.5);
    ctx.lineTo(cx - 2, baseY - 20.5);
    ctx.closePath();
    ctx.fillStyle = PAPER;
    ctx.fill();
    inkLine(ctx, 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 5.4, baseY - 10.5);
    ctx.lineTo(cx + 5.4, baseY - 10.5);
    ctx.lineTo(cx + 3.9, baseY - 15);
    ctx.lineTo(cx - 3.9, baseY - 15);
    ctx.closePath();
    ctx.fillStyle = "#ff3fa8";
    ctx.fill();
    inkLine(ctx, 1.2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 244, 224, 0.95)";
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 5.6, baseY - 6.5);
    ctx.lineTo(cx - 2.4, baseY - 18);
    ctx.stroke();
    inkLine(ctx, 2.6);
    ctx.beginPath();
    ctx.moveTo(x - 2.5, baseY - 3);
    ctx.lineTo(x + o.w + 2.5, baseY - 3);
    ctx.stroke();
    stipple(ctx, x + o.w * 0.58, baseY - 12, o.w * 0.3, 8, 4, 4.2, INK, 0.5);
  }

  /* Contorno irregular de mancha de aceite (blob suave y lobulado) */
  function puddlePath(ctx, cx, cy, rx, ry, seed) {
    var n = 10;
    var pts = [];
    var i;
    for (i = 0; i < n; i += 1) {
      var a = (i / n) * TAU + (hash(seed * 0.61 + i * 2.17) - 0.5) * 0.32;
      var wob = 0.78 + hash(seed * 0.37 + i * 3.71) * 0.4;
      pts.push({ x: cx + Math.cos(a) * rx * wob, y: cy + Math.sin(a) * ry * wob });
    }
    var last = pts[n - 1];
    ctx.beginPath();
    ctx.moveTo((last.x + pts[0].x) / 2, (last.y + pts[0].y) / 2);
    for (i = 0; i < n; i += 1) {
      var p = pts[i];
      var nx = pts[(i + 1) % n];
      ctx.quadraticCurveTo(p.x, p.y, (p.x + nx.x) / 2, (p.y + nx.y) / 2);
    }
    ctx.closePath();
  }

  function drawCharco(ctx, o, gy) {
    var cx = o.x + o.w / 2;
    var cy = gy + 5;
    var seed = o.seed || 7;
    var rx = o.w / 2 - 3.2;
    var ry = 5.4;
    var i;
    // gotas y salpicaduras alrededor de la mancha principal
    var drops = [
      { dx: -rx - 1.6 + hash(seed * 1.3) * 1.4, dy: 1.4 + hash(seed * 2.1) * 1.8, r: 1.6 + hash(seed * 3.3) * 0.9 },
      { dx: rx + 0.4 + hash(seed * 2.7) * 1.6, dy: -0.4 + hash(seed * 4.1) * 1.8, r: 1.4 + hash(seed * 5.3) * 1 },
      { dx: (hash(seed * 6.1) - 0.5) * rx * 1.3, dy: -ry - 1.2 - hash(seed * 7.7) * 1.4, r: 0.9 + hash(seed * 8.3) * 0.6 }
    ];
    inkLine(ctx, 1.5);
    ctx.fillStyle = "#33235c";
    for (i = 0; i < drops.length; i += 1) {
      var d = drops[i];
      ctx.beginPath();
      ctx.ellipse(cx + d.dx, cy + d.dy, d.r * 1.3, d.r * 0.72, (hash(seed * i + 1.1) - 0.5) * 0.5, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    // mancha principal: forma irregular con lóbulos
    puddlePath(ctx, cx, cy, rx, ry, seed);
    ctx.fillStyle = "#33235c";
    ctx.fill();
    inkLine(ctx, 2.3);
    ctx.stroke();
    ctx.save();
    puddlePath(ctx, cx, cy, rx, ry, seed);
    ctx.clip();
    // zona interior más densa (sin ser uniforme)
    ctx.fillStyle = "#281b4a";
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.16, cy + 0.8, rx * 0.62, ry * 0.74, 0.1, 0, TAU);
    ctx.fill();
    // vetas iridiscentes de aceite
    ctx.lineCap = "round";
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = "rgba(255, 95, 210, 0.95)";
    ctx.beginPath();
    ctx.ellipse(cx - 5.5, cy + 0.6, rx * 0.44, 2.4, -0.1, Math.PI * 1.02, Math.PI * 1.72);
    ctx.stroke();
    ctx.strokeStyle = "rgba(47, 230, 212, 0.95)";
    ctx.beginPath();
    ctx.ellipse(cx + 6, cy - 0.5, rx * 0.38, 2.2, 0.08, Math.PI * 1.25, Math.PI * 1.95);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 209, 102, 0.95)";
    ctx.beginPath();
    ctx.ellipse(cx - 1, cy - 1.7, rx * 0.24, 1.5, 0, Math.PI * 1.08, Math.PI * 1.6);
    ctx.stroke();
    ctx.restore();
    // brillo crema y punteado claro
    ctx.strokeStyle = "rgba(255, 244, 224, 0.9)";
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.62, cy - 0.8);
    ctx.lineTo(cx - rx * 0.36, cy - 1.8);
    ctx.stroke();
    stipple(ctx, cx - o.w * 0.3, cy - 2.6, o.w * 0.6, 5, 4, 6.1, PAPER, 0.5);
  }

  function drawAuto(ctx, o, gy, ambient, green, reduce) {
    var x = o.x;
    var baseY = gy + 2;
    var k;
    // Halo solo por delante del coche: haz de luz del faro hacia la izquierda
    var cs = o.w / 58;
    var hx = x + 4 * cs;
    var hy = baseY - 11 * cs;
    ctx.save();
    var beam = ctx.createLinearGradient(hx, 0, hx - 40 * cs, 0);
    beam.addColorStop(0, "rgba(255, 248, 230, 0.46)");
    beam.addColorStop(0.55, "rgba(255, 248, 230, 0.2)");
    beam.addColorStop(1, "rgba(255, 248, 230, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(hx, hy - 2);
    ctx.lineTo(hx - 40 * cs, hy - 13 * cs);
    ctx.lineTo(hx - 40 * cs, hy + 12 * cs);
    ctx.lineTo(hx, hy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    if (green < 0.96) {
      var smokeA = 0.7 * (1 - green * 0.6);
      for (k = 0; k < 3; k += 1) {
        var age = (ambient * 0.7 + k * 0.33 + o.x * 0.01) % 1;
        if (age < 0) age += 1;
        var sx = x + o.w - 1 + age * 12;
        var sy = baseY - 10 - age * 16;
        var rr = 2.4 + age * 4.2;
        inkLine(ctx, 1.4, smokeA * (1 - age));
        ctx.beginPath();
        ctx.arc(sx, sy, rr, 0.4, Math.PI * 1.7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(sx + rr * 0.5, sy - rr * 0.4, rr * 0.55, Math.PI * 0.8, Math.PI * 2.1);
        ctx.stroke();
      }
    }
    groundHatch(ctx, x + o.w / 2, gy, o.w + 4, 0.7);

    // Coche dibujado a partir de su diseño base de 58 uds, escalado a o.w
    // (su base queda apoyada en el suelo)
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(o.w / 58, o.w / 58);
    ctx.translate(-x, -baseY);
    inkLine(ctx, 2.3);
    ctx.beginPath();
    ctx.moveTo(x + 4, baseY - 5);
    ctx.lineTo(x + 4, baseY - 11);
    ctx.quadraticCurveTo(x + 6, baseY - 15, x + 14, baseY - 16);
    ctx.quadraticCurveTo(x + 18, baseY - 29, x + 31, baseY - 29);
    ctx.quadraticCurveTo(x + 43, baseY - 29, x + 47, baseY - 16);
    ctx.quadraticCurveTo(x + 56, baseY - 15, x + 56, baseY - 10);
    ctx.lineTo(x + 56, baseY - 5);
    ctx.closePath();
    ctx.fillStyle = "#ff4fa8";
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 214, 240, 0.95)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x + 21, baseY - 24.4);
    ctx.quadraticCurveTo(x + 31, baseY - 27.6, x + 41, baseY - 23.6);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + 18, baseY - 18);
    ctx.quadraticCurveTo(x + 21, baseY - 25.5, x + 30, baseY - 25.5);
    ctx.quadraticCurveTo(x + 39, baseY - 25.5, x + 42, baseY - 18);
    ctx.closePath();
    ctx.fillStyle = PAPER;
    ctx.fill();
    inkLine(ctx, 1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 30, baseY - 25.5);
    ctx.lineTo(x + 30, baseY - 18);
    ctx.stroke();

    hatchRect(ctx, x + 6, baseY - 14, 12, 8, 3, 0.5);
    stipple(ctx, x + 36, baseY - 14, 16, 7, 5, 8.3, INK, 0.5);

    var wheels = [14, 44];
    for (k = 0; k < 2; k += 1) {
      var wx = x + wheels[k];
      var wy = baseY - 4.5;
      ctx.beginPath();
      ctx.arc(wx, wy, 6.2, 0, TAU);
      ctx.fillStyle = PAPER;
      ctx.fill();
      inkLine(ctx, 2.4);
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(wx, wy, 2, 0, TAU);
      ctx.fill();
      inkLine(ctx, 1, 0.6);
      ctx.beginPath();
      ctx.moveTo(wx - 4.4, wy);
      ctx.lineTo(wx + 4.4, wy);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(x + 4, baseY - 11, 2.8, 0, TAU);
    ctx.fillStyle = "#ffe06a";
    ctx.fill();
    inkLine(ctx, 1.2);
    ctx.stroke();
    inkLine(ctx, 1.2, 0.8);
    ctx.beginPath();
    ctx.moveTo(x - 2, baseY - 13.4);
    ctx.lineTo(x - 0.4, baseY - 12.4);
    ctx.moveTo(x - 2.4, baseY - 9);
    ctx.lineTo(x - 0.4, baseY - 9.8);
    ctx.stroke();
    ctx.restore();
  }

  function drawPaloma(ctx, o, gy, ambient, reduce) {
    var cx = o.x + o.w / 2;
    var cy = gy - o.fly - o.h / 2;
    var flap = reduce ? 0.4 : Math.sin(ambient * 15 + o.x * 0.08);
    obstacleHalo(ctx, cx, cy, 27);
    inkLine(ctx, 2);
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy);
    ctx.lineTo(cx + 17, cy - 3.4);
    ctx.moveTo(cx + 8, cy + 1.2);
    ctx.lineTo(cx + 16, cy + 3.4);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, cy, 11.5, 6.2, 0, 0, TAU);
    ctx.fillStyle = "#fffaf0";
    ctx.fill();
    inkLine(ctx, 2.3);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx - 10, cy - 2, 4.8, 0, TAU);
    ctx.fillStyle = "#fffaf0";
    ctx.fill();
    inkLine(ctx, 2.3);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 14.2, cy - 2.6);
    ctx.lineTo(cx - 19.8, cy - 1);
    ctx.lineTo(cx - 14.2, cy + 0.6);
    ctx.closePath();
    ctx.fillStyle = "#ff3fa8";
    ctx.fill();
    inkLine(ctx, 1.2);
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(cx - 11.2, cy - 3, 1.3, 0, TAU);
    ctx.fill();

    var tipY = cy - 4 - 12 - flap * 9;
    ctx.beginPath();
    ctx.moveTo(cx - 4.5, cy - 1.5);
    ctx.quadraticCurveTo(cx + 1, tipY + 4, cx + 11, tipY);
    ctx.quadraticCurveTo(cx + 7, cy - 2, cx + 2.5, cy + 2.4);
    ctx.closePath();
    ctx.fillStyle = "#20e0d0";
    ctx.fill();
    inkLine(ctx, 1.9);
    ctx.stroke();
    inkLine(ctx, 1.1, 0.6);
    ctx.beginPath();
    ctx.moveTo(cx + 0.5, cy - 0.5);
    ctx.lineTo(cx + 6.5, tipY + 4.5);
    ctx.stroke();
    ctx.strokeStyle = "#ff3fa8";
    ctx.lineWidth = 1.7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx + 5.6, tipY + 5.4);
    ctx.lineTo(cx + 9.6, tipY + 1.8);
    ctx.stroke();
    stipple(ctx, cx - 2, cy + 0.5, 4.5, 2.6, 3, 9.7, INK, 0.55);
  }

  /* Mata pequeña de primer plano, asomando por el borde inferior.
     Va muy oscura, como en sombra por estar tan cerca de la cámara. */
  function drawFrontBush(ctx, x, bottomY, size, green, bloom, key) {
    var r = size * 0.5;
    var base = bottomY + 3;
    canopyPath(ctx, x, base - r * 0.55, r);
    ctx.fillStyle = css(mixRgb([46, 40, 78], [17, 38, 60], green));
    ctx.fill();
    inkLine(ctx, 1.6, 0.95);
    ctx.stroke();
    ctx.strokeStyle = "rgba(150, 215, 210, 0.5)";
    ctx.lineWidth = 1.7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(x - r * 0.18, base - r * 0.62, r * 0.72, Math.PI * 1.05, Math.PI * 1.65);
    ctx.stroke();
    ctx.strokeStyle = "rgba(120, 190, 190, 0.28)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(x + r * 0.25, base - r * 0.5, r * 0.5, Math.PI * 1.75, Math.PI * 2.2);
    ctx.stroke();
    stipple(ctx, x - r * 0.2, base - r * 0.8, r * 0.85, r * 0.45, 3, key * 3.3 + 0.7, PAPER, 0.28);
    if (bloom > 0.3) drawBlossoms(ctx, x, base - r * 0.62, r * 1.15, 3, key * 6.1 + 2.3, bloom);
    ctx.strokeStyle = css(mixRgb([42, 36, 72], [15, 34, 54], green));
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - r * 1.1, base);
    ctx.quadraticCurveTo(x - r * 1.25, base - r * 0.35, x - r * 1.52, base - r * 0.58);
    ctx.moveTo(x + r * 1.05, base);
    ctx.quadraticCurveTo(x + r * 1.2, base - r * 0.4, x + r * 1.48, base - r * 0.5);
    ctx.stroke();
  }

  function drawLeg(ctx, hipX, hipY, pedal, color) {
    var kneeX = (hipX + pedal.x) / 2 + 5;
    var kneeY = (hipY + pedal.y) / 2 - 1;
    function legPath() {
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(pedal.x, pedal.y);
    }
    legPath();
    inkLine(ctx, 6.4);
    ctx.stroke();
    legPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pedal.x, pedal.y, 2.3, 0, TAU);
    ctx.fillStyle = PAPER;
    ctx.fill();
    inkLine(ctx, 1.2);
    ctx.stroke();
  }

  function drawRider(ctx, opts) {
    var ducking = opts.ducking;
    var wheelAngle = opts.wheelAngle || 0;
    var crashRot = opts.crashRot || 0;
    var tilt = opts.tilt || 0;
    var t = opts.t || 0;
    var reduce = !!opts.reduce;
    ctx.save();
    if (tilt) {
      // inclinación de salto: gira sobre la rueda trasera (levanta la delantera)
      ctx.translate(opts.x - 18, opts.gy);
      ctx.rotate(tilt);
      ctx.translate(18, 0);
    } else {
      ctx.translate(opts.x, opts.gy);
    }
    if (crashRot) ctx.rotate(crashRot);

    var i;
    for (i = 0; i < 2; i += 1) {
      var wx = i === 0 ? -18 : 18;
      var wy = -11;
      ctx.beginPath();
      ctx.arc(wx, wy, 11, 0, TAU);
      ctx.fillStyle = "rgba(255, 244, 224, 0.55)";
      ctx.fill();
      inkLine(ctx, 2.2);
      ctx.stroke();
      inkLine(ctx, 1, 0.75);
      ctx.beginPath();
      ctx.arc(wx, wy, 8.4, 0, TAU);
      ctx.stroke();
      for (var k = 0; k < 3; k += 1) {
        var a = wheelAngle + (k * Math.PI) / 3;
        inkLine(ctx, 1.1, 0.9);
        ctx.beginPath();
        ctx.moveTo(wx + Math.cos(a) * 8, wy + Math.sin(a) * 8);
        ctx.lineTo(wx - Math.cos(a) * 8, wy - Math.sin(a) * 8);
        ctx.stroke();
      }
    }

    function frameStroke() {
      ctx.beginPath();
      ctx.moveTo(-18, -11);
      ctx.lineTo(-2, -11);
      ctx.lineTo(-9, -28);
      ctx.lineTo(-18, -11);
      ctx.moveTo(-9, -28);
      ctx.lineTo(11, -30);
      ctx.lineTo(-2, -11);
      ctx.moveTo(11, -30);
      ctx.lineTo(18, -11);
      ctx.moveTo(11, -30);
      ctx.lineTo(18, -32);
    }
    frameStroke();
    inkLine(ctx, 5.6);
    ctx.stroke();
    frameStroke();
    ctx.strokeStyle = "#f0b24a";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();

    var crank = wheelAngle * 1.15;
    var cx = -2;
    var cy = -11;
    var hipX = ducking ? -6 : -8;
    var hipY = ducking ? -24 : -30;
    var pedA = { x: cx + Math.cos(crank) * 6, y: cy + Math.sin(crank) * 6 };
    var pedB = { x: cx - Math.cos(crank) * 6, y: cy - Math.sin(crank) * 6 };

    drawLeg(ctx, hipX, hipY, pedB, "#3a2f7a");

    var shX = ducking ? 10 : 4;
    var shY = ducking ? -30 : -45;

    // bufanda turquesa ondeando hacia atrás
    var scarfX = shX - 3;
    var scarfY = shY - 3;
    var wave = reduce ? 0 : Math.sin(t * 9) * 3.2;
    var wave2 = reduce ? 0 : Math.sin(t * 9 + 1.2) * 3.2;
    function scarfPath() {
      ctx.beginPath();
      ctx.moveTo(scarfX, scarfY);
      ctx.quadraticCurveTo(scarfX - 9, scarfY - 5 + wave, scarfX - 17, scarfY - 1 + wave);
      ctx.quadraticCurveTo(scarfX - 24, scarfY + 2 - wave2, scarfX - 30, scarfY - 3 + wave2);
    }
    scarfPath();
    inkLine(ctx, 6.2);
    ctx.stroke();
    scarfPath();
    ctx.strokeStyle = "#5fe0d8";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.stroke();

    function torsoPath() {
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(shX, shY);
    }
    torsoPath();
    inkLine(ctx, 10.6);
    ctx.stroke();
    torsoPath();
    ctx.strokeStyle = "#ff5fd2";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.stroke();

    drawLeg(ctx, hipX, hipY, pedA, "#4a3d9a");

    function armPath() {
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(14, ducking ? -32 : -35);
      ctx.lineTo(17, -32);
    }
    armPath();
    inkLine(ctx, 6.4);
    ctx.stroke();
    armPath();
    ctx.strokeStyle = "#ff7ad9";
    ctx.lineWidth = 3.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();

    var hx = ducking ? 15 : 8;
    var hy = ducking ? -34 : -52;
    ctx.beginPath();
    ctx.arc(hx, hy, 6.4, 0, TAU);
    ctx.fillStyle = "#ffe0c2";
    ctx.fill();
    inkLine(ctx, 1.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx, hy - 0.6, 7.2, Math.PI * 0.95, Math.PI * 2.05);
    ctx.closePath();
    ctx.fillStyle = "#ffd166";
    ctx.fill();
    inkLine(ctx, 1.5);
    ctx.stroke();
    inkLine(ctx, 1.4);
    ctx.beginPath();
    ctx.moveTo(hx + 2, hy - 1.6);
    ctx.lineTo(hx + 6.8, hy - 1.8);
    ctx.stroke();
    var hairWave = reduce ? 0 : Math.sin(t * 8) * 1.4;
    ctx.beginPath();
    ctx.moveTo(hx - 4.6, hy - 4.2);
    ctx.quadraticCurveTo(hx - 9, hy - 3 + hairWave, hx - 10.5, hy + 0.5 + hairWave);
    inkLine(ctx, 1.5);
    ctx.stroke();
    ctx.restore();
  }

  function render(world, view, ambient, opts) {
    opts = opts || {};
    var ctx = view.ctx;
    var w = view.w;
    var h = view.h;
    var gy = view.groundY;
    var green = world.green;
    var scroll = world.dist;
    var reduce = !!opts.reduceMotion;
    var crashT = opts.crashT || 0;
    var i;

    // Ciclo día/noche en bucle (48 s): fase 0 = amanecer, 0.25 = mediodía,
    // 0.5 = atardecer, 0.75 = medianoche. La partida empieza por la mañana.
    // El sol y la luna viajan de derecha a izquierda (al revés que el ciclista).
    var phase = ((world.time / 48) + 0.18) % 1;
    var night = clamp((1 - Math.cos((phase - 0.25) * TAU)) / 2, 0, 1);
    var sunU = phase < 0.5 ? phase / 0.5 : -1;
    var moonU = phase >= 0.5 ? (phase - 0.5) / 0.5 : -1;
    var arcX = function (u) {
      return w * (0.9 - 0.8 * u);
    };
    var arcY = function (u) {
      return gy - 30 - 165 * 4 * u * (1 - u);
    };

    ctx.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Cielo: de ocre polvoriento a azul, turquesa y arena luminosa
    var sky = ctx.createLinearGradient(0, 0, 0, gy);
    sky.addColorStop(0, css(mixRgb(mixRgb([116, 82, 132], [45, 92, 204], green), [10, 8, 36], night)));
    sky.addColorStop(0.4, css(mixRgb(mixRgb([199, 133, 118], [63, 183, 214], green), [20, 22, 66], night)));
    sky.addColorStop(0.78, css(mixRgb(mixRgb([243, 205, 148], [120, 232, 208], green), [30, 36, 92], night)));
    sky.addColorStop(1, css(mixRgb(mixRgb([250, 226, 178], [255, 228, 180], green), [58, 52, 118], night)));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, gy + 1);

    // Estratos finos en el cielo (tinta de día, luz tenue de noche)
    ctx.strokeStyle = css(mixRgb([42, 28, 82], [170, 180, 255], night), 0.15);
    ctx.lineWidth = 1;
    ctx.lineCap = "round";
    for (var s = 0; s < 3; s += 1) {
      var ly = gy - 72 - s * 48;
      var lwave = reduce ? 0 : Math.sin(ambient * 0.3 + s * 1.7) * 4;
      ctx.beginPath();
      ctx.moveTo(-10, ly + lwave);
      ctx.bezierCurveTo(w * 0.3, ly - 10, w * 0.55, ly + 12, w + 10, ly - 2);
      ctx.stroke();
    }

    // Punteado de estrellas: más cuanto más verde o de noche
    var starAlpha = Math.max((green - 0.35) * 0.7, night * 0.95);
    if (starAlpha > 0.04) {
      ctx.save();
      ctx.fillStyle = PAPER;
      ctx.globalAlpha = starAlpha;
      for (var st = 0; st < 22; st += 1) {
        var stx = hash(st * 13.7) * w;
        var sty = hash(st * 7.3 + 2) * Math.max(20, gy - 150);
        ctx.beginPath();
        ctx.arc(stx, sty, 0.9 + hash(st) * 0.8, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // Planeta con anillo
    var px0 = 56;
    var py0 = gy - 188;
    ctx.save();
    ctx.translate(px0, py0);
    ctx.rotate(-0.32);
    ctx.strokeStyle = css(mixRgb([42, 28, 82], [180, 190, 255], night), 0.7);
    ctx.lineWidth = 1.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 4.4, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(px0, py0, 7, 0, TAU);
    ctx.fillStyle = css(mixRgb([240, 196, 120], [255, 160, 220], green));
    ctx.fill();
    inkLine(ctx, 1.4);
    ctx.stroke();
    stipple(ctx, px0 - 3.5, py0 - 3.5, 6, 6, 4, 7.7, INK, 0.5);

    // Sol y luna recorriendo una parábola: se suceden el uno al otro
    if (sunU >= 0) {
      var sunC = mixRgb(
        mixRgb([232, 176, 75], [255, 111, 208], green),
        [255, 140, 80],
        Math.abs(sunU - 0.5) * 1.1
      );
      var sx = arcX(sunU);
      var sy = arcY(sunU);
      var sunA = clamp(sunU * 9, 0, 1) * clamp((1 - sunU) * 9, 0, 1);
      ctx.save();
      ctx.globalAlpha = sunA;
      inkLine(ctx, 1.2, 0.38);
      ctx.beginPath();
      ctx.arc(sx, sy, 33, 0, TAU);
      ctx.stroke();
      inkLine(ctx, 1, 0.22);
      ctx.beginPath();
      ctx.arc(sx, sy, 47, 0, TAU);
      ctx.stroke();
      inkLine(ctx, 1.1, 0.35);
      ctx.beginPath();
      for (var sr = 0; sr < 10; sr += 1) {
        var sa2 = (sr / 10) * TAU + 0.2;
        ctx.moveTo(sx + Math.cos(sa2) * 25, sy + Math.sin(sa2) * 25);
        ctx.lineTo(sx + Math.cos(sa2) * 30, sy + Math.sin(sa2) * 30);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, sy, 21, 0, TAU);
      ctx.fillStyle = css(sunC);
      ctx.fill();
      inkLine(ctx, 1.8);
      ctx.stroke();
      inkLine(ctx, 1.2, 0.55);
      ctx.beginPath();
      ctx.arc(sx - 2, sy + 1, 13, Math.PI * 0.15, Math.PI * 0.95);
      ctx.stroke();
      ctx.restore();
    }
    if (moonU >= 0) {
      var mx = arcX(moonU);
      var my = arcY(moonU);
      var moonA = clamp(moonU * 9, 0, 1) * clamp((1 - moonU) * 9, 0, 1);
      ctx.save();
      ctx.globalAlpha = moonA;
      ctx.fillStyle = "rgba(232, 236, 255, 0.14)";
      ctx.beginPath();
      ctx.arc(mx, my, 38, 0, TAU);
      ctx.fill();
      inkLine(ctx, 1.2, 0.3);
      ctx.beginPath();
      ctx.arc(mx, my, 31, 0, TAU);
      ctx.stroke();
      inkLine(ctx, 1, 0.2);
      ctx.beginPath();
      ctx.arc(mx, my, 45, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mx, my, 19, 0, TAU);
      ctx.fillStyle = "#eef0ff";
      ctx.fill();
      inkLine(ctx, 1.8);
      ctx.stroke();
      // creciente y cráteres punteados
      inkLine(ctx, 1.2, 0.4);
      ctx.beginPath();
      ctx.arc(mx - 3, my + 1, 13, Math.PI * 0.2, Math.PI * 1.05);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mx - 3, my + 1, 13, Math.PI * 1.35, Math.PI * 1.8);
      ctx.stroke();
      stipple(ctx, mx - 8, my - 8, 16, 16, 5, 12.7, INK, 0.4);
      ctx.restore();
    }

    // Nubes lobuladas: el fucsia del sol también las tiñe
    var cloudFill = mixRgb(mixRgb([255, 234, 208], [255, 168, 231], green), [92, 94, 148], night * 0.85);
    var cloudTint = mixRgb(mixRgb([255, 222, 196], [255, 111, 208], green), [62, 64, 116], night * 0.85);
    var cloudAccent = mixRgb(mixRgb([42, 28, 82], [204, 44, 160], green), [176, 182, 240], night * 0.8);
    for (var ci = 0; ci < 3; ci += 1) {
      var spanC = w + 180;
      var drift = reduce ? 0 : ambient * (2.4 + ci * 1.3);
      var ccx = (((ci * 150 + 40 + drift - scroll * 0.05) % spanC) + spanC) % spanC - 90;
      var ccy = gy - 168 + ci * 34 + hash(ci * 4.1) * 10;
      var cw = 42 + hash(ci * 2.3) * 24;
      var ch = 11 + hash(ci * 6.1) * 4;
      var ccyMid = ccy + 6;
      var cbase = ccyMid + ch * 0.32;
      ctx.save();
      cloudPath(ctx, ccx, ccyMid, cw, ch);
      ctx.clip();
      ctx.fillStyle = css(cloudFill, 0.9);
      ctx.fillRect(ccx - cw, ccy - ch * 2, cw * 2, ch * 4);
      ctx.fillStyle = css(cloudTint, 0.55);
      ctx.beginPath();
      ctx.ellipse(ccx + cw * 0.04, cbase - 1.4, cw * 0.42, ch * 0.34, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
      cloudPath(ctx, ccx, ccyMid, cw, ch);
      inkLine(ctx, 1.3, 0.85);
      ctx.stroke();
      // voluta interior y rayitas de sombra bajo la base
      ctx.strokeStyle = css(cloudAccent, 0.55);
      ctx.lineWidth = 0.9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(ccx - cw * 0.16, ccyMid - ch * 0.12, cw * 0.12, Math.PI * 0.15, Math.PI * 1.25);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ccx + cw * 0.13, ccyMid - ch * 0.28, cw * 0.1, Math.PI * 0.1, Math.PI * 1.15);
      ctx.stroke();
      for (var chh = 0; chh < 3; chh += 1) {
        var hx0 = ccx - cw * 0.18 + chh * 7;
        ctx.beginPath();
        ctx.moveTo(hx0, cbase + 5.4);
        ctx.lineTo(hx0 + 4, cbase + 3);
        ctx.stroke();
      }
    }

    // Skyline profundo: edificios más oscuros y lejanos que rellenan los huecos
    // del skyline con un parallax más lento
    var deepSlot = 44;
    var deepOff = scroll * 0.06;
    var deepStart = Math.floor(deepOff / deepSlot) - 1;
    var deepCount = Math.ceil(w / deepSlot) + 3;
    var deepSmog = mixRgb([92, 74, 124], [16, 20, 56], night * 0.85);
    var deepClean = mixRgb([35, 70, 148], [20, 26, 74], night * 0.85);
    for (i = 0; i < deepCount; i += 1) {
      var di = deepStart + i;
      var dx0 = di * deepSlot - deepOff;
      var dw = deepSlot * (0.88 + hash(di * 4.7 + 1.3) * 0.26);
      var dh = 26 + hash(di * 2.9 + 6.1) * 46;
      var kindD = hash(di * 6.3 + 2.7);
      inkLine(ctx, 1.2, 0.6);
      ctx.beginPath();
      if (kindD < 0.42) {
        ctx.moveTo(dx0, gy);
        ctx.lineTo(dx0, gy - dh);
        ctx.lineTo(dx0 + dw * 0.28, gy - dh);
        ctx.lineTo(dx0 + dw * 0.28, gy - dh - 6);
        ctx.lineTo(dx0 + dw * 0.66, gy - dh - 6);
        ctx.lineTo(dx0 + dw * 0.66, gy - dh);
        ctx.lineTo(dx0 + dw, gy - dh);
        ctx.lineTo(dx0 + dw, gy);
      } else if (kindD < 0.72) {
        ctx.moveTo(dx0, gy);
        ctx.lineTo(dx0, gy - dh);
        ctx.quadraticCurveTo(dx0 + dw * 0.5, gy - dh - 15, dx0 + dw, gy - dh);
        ctx.lineTo(dx0 + dw, gy);
      } else {
        ctx.moveTo(dx0, gy);
        ctx.lineTo(dx0, gy - dh);
        ctx.lineTo(dx0 + dw, gy - dh);
        ctx.lineTo(dx0 + dw, gy);
      }
      ctx.closePath();
      ctx.fillStyle = css(mixRgb(deepSmog, deepClean, green + (di % 2 ? 0.07 : 0)));
      ctx.fill();
      ctx.stroke();
      if (kindD >= 0.72) {
        var ax = dx0 + dw * (0.3 + hash(di * 3.1) * 0.4);
        ctx.beginPath();
        ctx.moveTo(ax, gy - dh);
        ctx.lineTo(ax, gy - dh - 10);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ax, gy - dh - 12, 1.8, 0, TAU);
        ctx.fillStyle = css(mixRgb([240, 196, 120], [255, 160, 220], green));
        ctx.fill();
        ctx.stroke();
      } else if (kindD >= 0.42 && hash(di * 8.3) > 0.5) {
        ctx.beginPath();
        ctx.arc(dx0 + dw * 0.5, gy - dh - 1, 4, Math.PI, TAU);
        ctx.closePath();
        ctx.fillStyle = css(mixRgb(deepSmog, deepClean, green + (di % 2 ? 0.07 : 0)));
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = css(mixRgb(mixRgb([255, 216, 140], [190, 235, 255], green), [255, 214, 120], night * 0.6), 0.32 + night * 0.5);
      var dcols = Math.max(1, Math.floor(dw / 11));
      var drows = Math.floor((dh - 8) / 11);
      for (var dwx = 0; dwx < dcols; dwx += 1) {
        for (var dwy = 0; dwy < drows; dwy += 1) {
          if (hash(di * 17.3 + dwx * 4.1 + dwy * 6.7) > 0.72) {
            ctx.fillRect(dx0 + 4 + dwx * 10, gy - dh + 6 + dwy * 10, 3, 4);
          }
        }
      }
    }
    // Skyline lejano: torres con cúpula, bloques y chimeneas de humo trazado
    var slot = 58;
    var off = scroll * 0.12;
    var start = Math.floor(off / slot) - 1;
    var count = Math.ceil(w / slot) + 3;
    var farFill = css(mixRgb(mixRgb([132, 104, 158], [64, 108, 196], green), [24, 28, 74], night * 0.85));
    var farFill2 = css(mixRgb(mixRgb([154, 124, 172], [84, 132, 214], green), [34, 38, 92], night * 0.85));
    for (i = 0; i < count; i += 1) {
      var idx = start + i;
      var bx = idx * slot - off;
      var bw = slot * (0.56 + hash(idx * 5.1) * 0.3);
      var bh = 34 + hash(idx * 3.3) * 56;
      inkLine(ctx, 1.4, 0.85);
      if (hash(idx * 8.9) < 0.5) {
        var tw = bw * 0.62;
        var tx = bx + (bw - tw) / 2;
        ctx.beginPath();
        ctx.moveTo(tx, gy);
        ctx.lineTo(tx, gy - bh);
        ctx.quadraticCurveTo(tx + tw / 2, gy - bh - tw * 0.8, tx + tw, gy - bh);
        ctx.lineTo(tx + tw, gy);
        ctx.closePath();
        ctx.fillStyle = farFill;
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(tx + tw / 2, gy - bh - tw * 0.4);
        ctx.lineTo(tx + tw / 2, gy - bh - tw * 0.4 - 13);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(tx + tw / 2, gy - bh - tw * 0.4 - 15, 2.6, 0, TAU);
        ctx.fillStyle = PAPER;
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = css(mixRgb([42, 28, 82], [255, 216, 120], night * 0.85), 0.55 + night * 0.35);
        ctx.lineWidth = 1;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (var wv = 0; wv < Math.floor(bh / 16); wv += 1) {
          var wy2 = gy - bh + 10 + wv * 15;
          ctx.beginPath();
          ctx.moveTo(tx + tw * 0.35, wy2 + 5);
          ctx.lineTo(tx + tw * 0.35, wy2);
          ctx.quadraticCurveTo(tx + tw * 0.5, wy2 - 4, tx + tw * 0.65, wy2);
          ctx.lineTo(tx + tw * 0.65, wy2 + 5);
          ctx.stroke();
        }
        crossHatchRect(ctx, tx + tw * 0.58, gy - bh + 4, tw * 0.34, bh - 8, 3, 0.4);
        hatchRect(ctx, tx + 1.5, gy - 6.5, tw - 3, 5, 3, 0.42);
        stipple(ctx, tx + tw * 0.64, gy - bh + 7, tw * 0.24, bh - 15, 8, idx * 2.1, INK, 0.45);
      } else {
        roundRectPath(ctx, bx, gy - bh, bw, bh, bw * 0.16);
        ctx.fillStyle = farFill2;
        ctx.fill();
        ctx.stroke();
        inkLine(ctx, 1, 0.6);
        ctx.beginPath();
        ctx.moveTo(bx + 3, gy - bh + 5);
        ctx.lineTo(bx + bw - 3, gy - bh + 5);
        ctx.stroke();
        ctx.strokeStyle = css(mixRgb([42, 28, 82], [255, 216, 120], night * 0.85), 0.55 + night * 0.35);
        ctx.lineWidth = 0.9;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        var colsW = Math.max(1, Math.floor(bw / 13));
        var rowsW = Math.floor((bh - 12) / 13);
        ctx.beginPath();
        for (var wx2 = 0; wx2 < colsW; wx2 += 1) {
          for (var wy3 = 0; wy3 < rowsW; wy3 += 1) {
            if (hash(idx * 13.1 + wx2 * 3.7 + wy3 * 7.9) > 0.45) {
              ctx.rect(bx + 5 + wx2 * 11, gy - bh + 11 + wy3 * 12, 4.4, 6);
            }
          }
        }
        ctx.stroke();
        crossHatchRect(ctx, bx + bw - 15, gy - bh + 8, 13, Math.min(38, bh - 12), 3, 0.42);
        hatchRect(ctx, bx + 2, gy - 6.5, bw - 4, 5, 3.2, 0.4);
        stipple(ctx, bx + 4, gy - bh + 12, bw * 0.32, Math.max(10, bh * 0.5), 7, idx * 1.7, INK, 0.42);
      }
      if (green < 0.9 && hash(idx * 7.7) > 0.45) {
        var chx = bx + bw * 0.5;
        var chh = 9 + hash(idx * 2.2) * 7;
        var roofY = gy - bh;
        inkLine(ctx, 1.4, 0.85);
        ctx.beginPath();
        ctx.moveTo(chx, roofY);
        ctx.lineTo(chx, roofY - chh);
        ctx.lineTo(chx + 6, roofY - chh);
        ctx.lineTo(chx + 6, roofY);
        ctx.stroke();
        var smokeA = (1 - green) * 0.55;
        for (var kk = 0; kk < 2; kk += 1) {
          var age = (ambient * 0.3 + kk * 0.5 + hash(idx * 1.3)) % 1;
          var spx = chx + 3 + age * 12 + Math.sin(age * 7 + idx) * 3;
          var spy = roofY - chh - 4 - age * 26;
          inkLine(ctx, 1.1, smokeA * (1 - age));
          ctx.beginPath();
          ctx.arc(spx, spy, 3 + age * 5, 0.3, Math.PI * 1.7);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(spx + 2.5, spy - 3, 2.2 + age * 3, Math.PI * 0.7, Math.PI * 2.1);
          ctx.stroke();
        }
      }
    }

    // Vegetación al borde de la calzada: posiciones irregulares y cada árbol
    // decide especie, tono, flores y si tiene copia trasera al entrar por la
    // derecha, es decir, fuera de cámara. Las semillas suman árboles y arbustos.
    var seedDrive = clamp(world.seedCount / 14, 0, 1);
    var treeShare = clamp(green * 0.62 + seedDrive * 0.55, 0.04, 0.92);
    var bushChance = clamp(0.42 + green * 0.13 + seedDrive * 0.5, 0, 0.96);
    var backChance = Math.min(0.75, seedDrive * 0.75);
    var roff = scroll * 0.55;
    if (!world.roadSlots) world.roadSlots = { pos: [0], spots: {}, first: 0, lastTreeX: -1000 };
    var roadSlots = world.roadSlots;
    while (roadSlots.pos[roadSlots.pos.length - 1] < roff + w + 240) {
      var lastJ = roadSlots.pos.length - 1;
      roadSlots.pos.push(roadSlots.pos[lastJ] + 50 + hash(lastJ * 4.3 + 2.1) * 104);
    }
    while (roadSlots.first < roadSlots.pos.length - 1 && roadSlots.pos[roadSlots.first] < roff - 160) {
      delete roadSlots.spots[roadSlots.first];
      roadSlots.first += 1;
    }
    var sj;
    var sxPos;
    for (sj = roadSlots.first; sj < roadSlots.pos.length; sj += 1) {
      sxPos = roadSlots.pos[sj] - roff;
      if (sxPos > w + 150) break;
      if (sxPos < -130) continue;
      var roadSpot = roadSlots.spots[sj];
      if (!roadSpot) {
        var isTree = hash(sj * 9.7 + 4.2) < treeShare;
        var isBush = hash(sj * 3.9 + 7.4) < bushChance;
        var prevTreeX = roadSlots.lastTreeX;
        var spotPos = roadSlots.pos[sj];
        // Separación mínima entre árboles para que no se superpongan
        var backDx = 46 + hash(sj * 2.9 + 5.5) * 26;
        var backOk = hash(sj * 5.3 + 1.9) < backChance && spotPos - backDx - prevTreeX >= 44;
        var treeGap = 64 + hash(sj * 3.3 + 2.8) * 18;
        var treeOk = isTree && spotPos - prevTreeX >= treeGap;
        if (isTree && !treeOk) {
          // sin hueco: el árbol se cambia por arbusto si toca
          isBush = true;
        }
        roadSpot = {
          tree: treeOk,
          bush: isBush,
          variant: 0,
          back: backOk,
          backDx: backDx,
          backVariant: 0,
          bloom: seedDrive
        };
        if (treeOk) {
          roadSpot.variant = Math.min(3, Math.floor(hash(sj * 6.1 + 8.4) * (2 + seedDrive * 2.99)));
        }
        if (backOk) {
          roadSpot.backVariant = Math.min(3, Math.floor(hash(sj * 7.1 + 3.3) * (2 + seedDrive * 2.99)));
        }
        if (treeOk) roadSlots.lastTreeX = spotPos;
        else if (backOk) roadSlots.lastTreeX = spotPos - backDx;
        roadSlots.spots[sj] = roadSpot;
      }
      if (roadSpot.back) {
        drawTree(ctx, sxPos - roadSpot.backDx, gy, 30 + hash(sj * 2.7) * 12, roadSpot.backVariant, roadSpot.bloom * 0.6, sj * 2.3 + 31, night);
      }
    }
    for (sj = roadSlots.first; sj < roadSlots.pos.length; sj += 1) {
      sxPos = roadSlots.pos[sj] - roff;
      if (sxPos > w + 150) break;
      if (sxPos < -130) continue;
      var rs = roadSlots.spots[sj];
      if (!rs) continue;
      if (rs.tree) drawTree(ctx, sxPos, gy, 42 + hash(sj * 2.3) * 22, rs.variant, rs.bloom, sj * 1.7 + 3, night);
      if (rs.bush) {
        drawBush(ctx, sxPos + (rs.tree ? 16 + hash(sj * 2.2) * 16 : 0), gy, 14 + hash(sj * 1.9) * 10, green, rs.bloom, sj * 1.3 + 7, night);
      }
    }    // Suelo: franja de césped, calzada de color plano y carril bici
    var roadC = mixRgb(mixRgb([92, 74, 150], [58, 92, 180], green), [24, 30, 74], night * 0.78);
    var laneC = mixRgb(mixRgb([244, 198, 126], [255, 118, 210], green), [150, 140, 225], night * 0.6);
    ctx.fillStyle = css(mixRgb(mixRgb([233, 196, 130], [127, 227, 192], green), [46, 64, 96], night * 0.7));
    ctx.fillRect(0, gy - 1, w, 3);
    ctx.fillStyle = css(roadC);
    ctx.fillRect(0, gy + 2, w, h - gy);
    inkLine(ctx, 1.5, 0.9);
    ctx.beginPath();
    ctx.moveTo(0, gy + 2);
    ctx.lineTo(w, gy + 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 244, 224, 0.2)";
    ctx.fillRect(0, gy + 8, w, 20);
    inkLine(ctx, 1, 0.4);
    ctx.beginPath();
    ctx.moveTo(0, gy + 8);
    ctx.lineTo(w, gy + 8);
    ctx.moveTo(0, gy + 28);
    ctx.lineTo(w, gy + 28);
    ctx.stroke();
    var dash = 26;
    var gap = 20;
    var span = dash + gap;
    var doff = ((scroll % span) + span) % span;
    ctx.fillStyle = css(laneC);
    for (var dx = -doff; dx < w; dx += span) {
      roundRectPath(ctx, dx, gy + 16, dash, 3.2, 1.6);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255, 244, 224, 0.28)";
    var span2 = 60;
    var doff2 = ((scroll % span2) + span2) % span2;
    for (dx = -doff2; dx < w; dx += span2) {
      roundRectPath(ctx, dx, gy + 41, 30, 2.4, 1.2);
      ctx.fill();
    }
    var hgap = 18;
    var hoff = ((scroll % hgap) + hgap) % hgap;
    inkLine(ctx, 1, 0.28);
    ctx.beginPath();
    for (var hx2 = -hoff - hgap; hx2 < w + hgap; hx2 += hgap) {
      ctx.moveTo(hx2, gy + 48);
      ctx.lineTo(hx2 + 10, gy + 58);
      ctx.moveTo(hx2 + 10, gy + 48);
      ctx.lineTo(hx2, gy + 58);
    }
    ctx.stroke();

    // Farolas en su propio plano: más cerca que los árboles (parallax 0.88)
    // y un poco por detrás del ciclista; por eso son más altas y grandes.
    var loff = scroll * 0.88;
    if (!world.lampSlots) world.lampSlots = { pos: [60], first: 0 };
    var lampSlots = world.lampSlots;
    while (lampSlots.pos[lampSlots.pos.length - 1] < loff + w + 200) {
      var lj = lampSlots.pos.length - 1;
      lampSlots.pos.push(lampSlots.pos[lj] + 190 + hash(lj * 3.7 + 1.1) * 120);
    }
    while (lampSlots.first < lampSlots.pos.length - 1 && lampSlots.pos[lampSlots.first] < loff - 90) {
      lampSlots.first += 1;
    }
    for (var li = lampSlots.first; li < lampSlots.pos.length; li += 1) {
      var lx = lampSlots.pos[li] - loff;
      if (lx > w + 40) break;
      if (lx < -40) continue;
      drawLamp(ctx, lx, gy, green, night);
    }

    // Ciclista, obstáculos, semillas y chispas unos píxeles más abajo
    var eg = gy + 9;
    var si;
    for (si = 0; si < world.seeds.length; si += 1) drawSeed(ctx, world.seeds[si], eg, ambient, reduce);

    var oi;
    for (oi = 0; oi < world.obstacles.length; oi += 1) {
      var o = world.obstacles[oi];
      if (o.type === "cono") drawCone(ctx, o, eg);
      else if (o.type === "charco") drawCharco(ctx, o, eg);
      else if (o.type === "auto") drawAuto(ctx, o, eg, ambient, green, reduce);
      else if (o.type === "paloma") drawPaloma(ctx, o, eg, ambient, reduce);
    }

    var p = world.player;
    var bob = !reduce && p.grounded && crashT === 0 ? Math.sin(ambient * 16) * 0.5 : 0;
    groundHatch(ctx, p.x, eg, 36, 0.5);
    drawRider(ctx, {
      x: p.x,
      gy: eg - p.y + bob,
      ducking: p.ducking,
      wheelAngle: world.dist / 11,
      crashRot: crashT > 0 ? Math.min(0.9, crashT * 2.4) : 0,
      tilt: crashT > 0 ? 0 : opts.tilt || 0,
      t: ambient,
      reduce: reduce
    });

    // Aviso flotante «¡+1 árbol!» dibujado en el lienzo (sin nodos DOM)
    var floaterList = opts.floaters;
    if (floaterList && floaterList.length) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '700 19px Bungee, "Sora", sans-serif';
      ctx.lineJoin = "round";
      for (var fli = 0; fli < floaterList.length; fli += 1) {
        var fl = floaterList[fli];
        ctx.globalAlpha = Math.max(0, Math.min(1, fl.life / (fl.max * 0.35)));
        var fly = eg - fl.h;
        ctx.lineWidth = 5.5;
        ctx.strokeStyle = INK;
        ctx.strokeText(fl.text, fl.x, fly);
        ctx.fillStyle = "#c8ff3e";
        ctx.fillText(fl.text, fl.x, fly);
      }
      ctx.restore();
    }

    // Chispas de semillas y árboles, dibujadas en el propio lienzo
    var sparkList = opts.sparks;
    if (sparkList && sparkList.length) {
      for (var sci = 0; sci < sparkList.length; sci += 1) {
        var spk = sparkList[sci];
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, spk.life / spk.max));
        ctx.fillStyle = spk.color;
        ctx.translate(spk.x, eg - spk.h);
        ctx.rotate(spk.rot);
        if (spk.rect) ctx.fillRect(-spk.size, -spk.size * 0.5, spk.size * 2, spk.size);
        else {
          ctx.beginPath();
          ctx.arc(0, 0, spk.size, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // Arbustos pequeños de primer plano, asomando por la parte de abajo.
    // Parallax algo más rápido y decisiones tomadas al entrar por la derecha.
    var foff = scroll * 1.12;
    if (!world.frontSlots) world.frontSlots = { pos: [20], spots: {}, first: 0 };
    var frontSlots = world.frontSlots;
    while (frontSlots.pos[frontSlots.pos.length - 1] < foff + w + 200) {
      var flj = frontSlots.pos.length - 1;
      frontSlots.pos.push(frontSlots.pos[flj] + 64 + hash(flj * 5.9 + 3.7) * 120);
    }
    while (frontSlots.first < frontSlots.pos.length - 1 && frontSlots.pos[frontSlots.first] < foff - 140) {
      delete frontSlots.spots[frontSlots.first];
      frontSlots.first += 1;
    }
    for (var fj = frontSlots.first; fj < frontSlots.pos.length; fj += 1) {
      var fx = frontSlots.pos[fj] - foff;
      if (fx > w + 60) break;
      if (fx < -60) continue;
      var fspot = frontSlots.spots[fj];
      if (!fspot) {
        fspot = {
          on: hash(fj * 7.3 + 2.9) < clamp(0.35 + green * 0.3 + seedDrive * 0.35, 0, 0.95),
          size: 10 + hash(fj * 3.1 + 6.2) * 22,
          bloom: seedDrive
        };
        frontSlots.spots[fj] = fspot;
      }
      if (fspot.on) drawFrontBush(ctx, fx, h, fspot.size, green, fspot.bloom, fj * 1.9 + 13);
    }
  }

  /* ---------------------------------------------------------------------
     Juego en navegador
     --------------------------------------------------------------------- */

  function init() {
    var rootEl = document.querySelector("[data-rv-game]");
    if (!rootEl) return;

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

    var stage = rootEl.querySelector("[data-rv-stage]");
    var canvas = rootEl.querySelector("[data-rv-canvas]");
    if (!stage || !canvas) return;
    var ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return;

    var STORE_KEY = "dakara-ruta-verde-best-v1";

    var els = {
      meters: rootEl.querySelector("[data-rv-meters]"),
      seeds: rootEl.querySelector("[data-rv-seeds]"),
      trees: rootEl.querySelector("[data-rv-trees]"),
      best: rootEl.querySelector("[data-rv-best]"),
      status: rootEl.querySelector("[data-rv-status]"),
      start: rootEl.querySelector("[data-rv-start]"),
      startMeta: rootEl.querySelector("[data-rv-start-meta]"),
      begin: rootEl.querySelector("[data-rv-begin]"),
      pause: rootEl.querySelector("[data-rv-pause]"),
      pausePanel: rootEl.querySelector("[data-rv-pause-panel]"),
      resume: rootEl.querySelector("[data-rv-resume]"),
      restart: rootEl.querySelector("[data-rv-restart]"),
      end: rootEl.querySelector("[data-rv-end]"),
      endKicker: rootEl.querySelector("[data-rv-end-kicker]"),
      endTitle: rootEl.querySelector("[data-rv-end-title]"),
      endRecord: rootEl.querySelector("[data-rv-end-record]"),
      endMsg: rootEl.querySelector("[data-rv-end-msg]"),
      endMeters: rootEl.querySelector("[data-rv-end-meters]"),
      endSeeds: rootEl.querySelector("[data-rv-end-seeds]"),
      endTrees: rootEl.querySelector("[data-rv-end-trees]"),
      endBest: rootEl.querySelector("[data-rv-end-best]"),
      ranking: rootEl.querySelector("[data-rv-ranking]"),
      again: rootEl.querySelector("[data-rv-again]"),
      duck: rootEl.querySelector("[data-rv-duck]"),
      fullscreen: rootEl.querySelector("[data-rv-fullscreen]"),
      fullscreenLabel: rootEl.querySelector("[data-rv-fullscreen-label]"),
      hubBest: document.querySelector("[data-hub-rv-best]")
    };

    var reduceMotion = fx.reducedMotion ? fx.reducedMotion() : false;
    var state = "idle";
    var view = { ctx: ctx, w: CFG.WORLD_W, h: 300, scale: 1, dpr: 1, groundY: 242 };
    var world = createWorld({ width: CFG.WORLD_W, seed: 20261217 });
    var input = { hold: false, duck: false, jump: false };
    var pendingJump = false;
    var activePointer = null;
    var epoch = 0;
    var raf = 0;
    var last = 0;
    var ambient = 0;
    var visible = true;
    var crashAt = 0;
    var crashT = 0;
    var endTimeout = 0;
    var sparks = [];
    var floaters = [];
    var jumpTilt = 0;
    var best = readBest();

    function readBest() {
      try {
        var raw = window.localStorage.getItem(STORE_KEY);
        var data = raw ? JSON.parse(raw) : null;
        if (data && typeof data === "object" && isFinite(data.meters)) {
          return {
            meters: Math.max(0, Math.round(Number(data.meters) || 0)),
            seeds: Math.max(0, Math.round(Number(data.seeds) || 0)),
            trees: Math.max(0, Math.round(Number(data.trees) || 0))
          };
        }
      } catch (error) {}
      return { meters: 0, seeds: 0, trees: 0 };
    }

    function saveBest(entry) {
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(entry));
      } catch (error) {}
    }

    function recordLabel() {
      if (!best.meters) return "Sin récord todavía";
      return "Récord: " + best.meters + " m · " + best.trees + (best.trees === 1 ? " árbol" : " árboles");
    }

    function fullRecordLabel() {
      if (!best.meters) return "Sin récord todavía";
      return (
        "Récord: " + best.meters + " m · " + best.seeds + " semillas · " + best.trees +
        (best.trees === 1 ? " árbol" : " árboles")
      );
    }

    function setText(node, text) {
      if (node && node.textContent !== text) node.textContent = text;
    }

    function announce(text) {
      if (els.status) els.status.textContent = text;
    }

    function vibrate(pattern) {
      if (navigator.vibrate) navigator.vibrate(pattern);
    }

    function paintBest() {
      var label = recordLabel();
      if (els.startMeta) els.startMeta.textContent = label;
      if (els.hubBest) els.hubBest.textContent = label;
      if (els.best) els.best.textContent = (best.meters || 0) + " m";
    }

    function paintHud() {
      setText(els.meters, String(world.meters));
      setText(els.seeds, String(world.seedCount));
      setText(els.trees, String(world.trees));
    }

    function paintPauseButton() {
      if (!els.pause) return;
      var canPause = state === "playing" || state === "paused";
      els.pause.setAttribute("aria-disabled", String(!canPause));
      var label = state === "paused" ? "Seguir" : "Pausa";
      if (els.pause.textContent !== label) els.pause.textContent = label;
    }

    /* -------------------------------------------------------------------
       Lienzo
       ------------------------------------------------------------------- */

    function resizeCanvas() {
      var cssW = Math.max(1, stage.clientWidth);
      var cssH = Math.max(1, stage.clientHeight);
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var scale = Math.min(cssW / CFG.WORLD_W, cssH / CFG.MIN_H);
      if (!(scale > 0)) scale = 1;
      view.scale = scale;
      view.dpr = dpr;
      view.w = cssW / scale;
      view.h = cssH / scale;
      view.groundY = view.h - CFG.ROAD_H;
      var pw = Math.max(1, Math.round(cssW * dpr));
      var ph = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== pw) canvas.width = pw;
      if (canvas.height !== ph) canvas.height = ph;
      world.width = view.w;
      if (state !== "playing") render(world, view, ambient, { crashT: crashT, reduceMotion: reduceMotion, sparks: sparks, floaters: floaters, tilt: 0 });
    }

    /* Chispas del propio lienzo del juego: evita crear un canvas extra de
       DAKARA_FX.burst en cada semilla, que provocaba micro-bloqueos. */
    function spawnSparks(wx, hgt, colors, count) {
      if (reduceMotion) return;
      for (var i = 0; i < count; i += 1) {
        var ang = Math.random() * TAU;
        var sp = 35 + Math.random() * 120;
        sparks.push({
          x: wx,
          h: hgt,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp * 0.8 + 35,
          life: 0.42 + Math.random() * 0.3,
          max: 0.72,
          size: 1.5 + Math.random() * 2.4,
          color: colors[i % colors.length],
          rot: Math.random() * 6.28,
          vr: (Math.random() - 0.5) * 10,
          rect: Math.random() < 0.5
        });
      }
      if (sparks.length > 120) sparks.splice(0, sparks.length - 120);
    }

    function handleEvents(events) {
      var i;
      for (i = 0; i < events.length; i += 1) {
        var ev = events[i];
        if (ev.type === "seed") {
          fx.play("correct");
          spawnSparks(ev.x, ev.h, ["#c8ff3e", "#eaffb0", "#fff6e8"], 7);
          vibrate(12);
        } else if (ev.type === "tree") {
          fx.play("hint");
          floaters.push({ text: "¡+1 árbol!", x: CFG.PLAYER_X, h: 150, life: 0.95, max: 0.95 });
          spawnSparks(CFG.PLAYER_X, 150, ["#c8ff3e", "#86dfa2", "#ffd84d"], 12);
          announce("¡Árbol plantado! Llevas " + ev.trees + ".");
        } else if (ev.type === "crash") {
          crashRun();
        }
      }
    }

    /* -------------------------------------------------------------------
       Bucle y estados
       ------------------------------------------------------------------- */

    function frame(now) {
      raf = root.requestAnimationFrame(frame);
      var dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0;
      last = now;
      ambient += dt;
      if (state === "playing") {
        input.jump = pendingJump && world.player.grounded;
        pendingJump = false;
        var events = stepWorld(world, dt, input);
        input.jump = false;
        if (events.length) handleEvents(events);
        var targetTilt = world.player.grounded
          ? 0
          : -(0.14 + 0.24 * clamp(world.player.vy / CFG.JUMP_V, -1, 1));
        jumpTilt += (targetTilt - jumpTilt) * Math.min(1, dt * 16);
        var fi;
        for (fi = floaters.length - 1; fi >= 0; fi -= 1) {
          floaters[fi].life -= dt;
          floaters[fi].h += 26 * dt;
          if (floaters[fi].life <= 0) floaters.splice(fi, 1);
        }
        var si;
        for (si = sparks.length - 1; si >= 0; si -= 1) {
          var sk = sparks[si];
          sk.life -= dt;
          if (sk.life <= 0) {
            sparks.splice(si, 1);
            continue;
          }
          sk.x -= world.speed * dt;
          sk.x += sk.vx * dt;
          sk.h += sk.vy * dt;
          sk.vy -= 420 * dt;
          sk.rot += sk.vr * dt;
        }
        paintHud();
      } else if (state === "over" && crashAt) {
        crashT = Math.min(0.6, (now - crashAt) / 1000);
      }
      render(world, view, ambient, { crashT: crashT, reduceMotion: reduceMotion, sparks: sparks, floaters: floaters, tilt: jumpTilt });
    }

    function startLoop() {
      if (raf) return;
      last = performance.now();
      raf = root.requestAnimationFrame(frame);
    }

    function stopLoop() {
      if (raf) {
        root.cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    function clearInput() {
      input.hold = false;
      input.duck = false;
      input.jump = false;
      pendingJump = false;
      activePointer = null;
      if (els.duck) els.duck.classList.remove("is-pressed");
    }

    function startRun() {
      epoch += 1;
      if (endTimeout) {
        window.clearTimeout(endTimeout);
        endTimeout = 0;
      }
      var seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
      world = createWorld({ width: view.w, seed: seed });
      clearInput();
      sparks.length = 0;
      floaters.length = 0;
      jumpTilt = 0;
      crashAt = 0;
      crashT = 0;
      state = "playing";
      if (els.start) els.start.hidden = true;
      if (els.end) els.end.hidden = true;
      if (els.pausePanel) els.pausePanel.hidden = true;
      rootEl.classList.add("is-playing");
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      paintHud();
      paintPauseButton();
      fx.play("click");
      announce("¡Empieza la ruta! Toca la pista o pulsa espacio para saltar.");
      last = performance.now();
    }

    function crashRun() {
      if (state !== "playing") return;
      state = "over";
      crashAt = performance.now();
      crashT = 0;
      clearInput();
      rootEl.classList.remove("is-playing");
      paintPauseButton();
      fx.play("splash");
      vibrate(70);

      var result = { meters: world.meters, seeds: world.seedCount, trees: world.trees };
      var isNew =
        result.meters > 0 &&
        (result.meters > best.meters || (result.meters === best.meters && result.seeds > best.seeds));
      if (isNew) {
        best = result;
        saveBest(best);
      }
      paintBest();

      var my = epoch;
      if (endTimeout) window.clearTimeout(endTimeout);
      endTimeout = window.setTimeout(function () {
        if (my !== epoch) return;
        endTimeout = 0;
        showEnd(result, isNew);
      }, 600);
    }

    function showRanking(result) {
      if (!els.ranking || !window.DAKARA_RANKING) return;
      window.DAKARA_RANKING.mount(els.ranking, {
        board: "ruta-verde",
        title: "Ranking · Top 5",
        fields: ["meters", "seeds"],
        compare: function (a, b) {
          return b.meters - a.meters || b.seeds - a.seeds;
        },
        format: function (data) {
          return (
            data.meters + " m · " + data.seeds + (data.seeds === 1 ? " semilla" : " semillas")
          );
        }
      }).show({ meters: result.meters, seeds: result.seeds });
    }

    function showEnd(result, isNew) {
      if (els.endKicker) els.endKicker.textContent = "ODS 11 · ODS 13 · Fin de la ruta";
      if (els.endTitle) {
        els.endTitle.textContent =
          result.trees >= 5
            ? "¡Ciudad mucho más verde!"
            : result.trees >= 1
              ? "La ciudad respira mejor"
              : "Fin de la ruta";
      }
      if (els.endRecord) els.endRecord.hidden = !isNew;
      if (els.endMsg) {
        els.endMsg.textContent =
          result.trees >= 1
            ? "Has plantado " + result.trees + (result.trees === 1 ? " árbol" : " árboles") + " y la ciudad se ve más verde."
            : "Recoge semillas y avanza: la próxima ruta puede llenar la ciudad de árboles.";
      }
      setText(els.endMeters, String(result.meters));
      setText(els.endSeeds, String(result.seeds));
      setText(els.endTrees, String(result.trees));
      if (els.endBest) els.endBest.textContent = fullRecordLabel();
      showRanking(result);
      if (els.end) els.end.hidden = false;
      if (els.again) els.again.focus({ preventScroll: true });
      announce(
        "Fin de la ruta: " + result.meters + " metros, " + result.seeds + " semillas y " +
          result.trees + (result.trees === 1 ? " árbol." : " árboles.") +
          (isNew ? " ¡Nuevo récord!" : "")
      );
      if (isNew) {
        fx.play("win");
        fx.confetti(rootEl);
        vibrate([40, 60, 40]);
      }
    }

    function blurIfInside() {
      var active = document.activeElement;
      if (active && rootEl.contains(active) && active.blur) active.blur();
    }

    function setPaused(paused, focusTarget) {
      if (paused && state === "playing") {
        state = "paused";
        clearInput();
        if (els.pausePanel) els.pausePanel.hidden = false;
        rootEl.classList.remove("is-playing");
        paintPauseButton();
        announce("Ruta en pausa.");
        if (focusTarget === false) blurIfInside();
        else if (els.resume) els.resume.focus({ preventScroll: true });
      } else if (!paused && state === "paused") {
        state = "playing";
        last = performance.now();
        if (els.pausePanel) els.pausePanel.hidden = true;
        rootEl.classList.add("is-playing");
        paintPauseButton();
        announce("Seguimos pedaleando.");
        blurIfInside();
      }
    }

    function requestJump() {
      if (state !== "playing") return;
      if (world.player.grounded) pendingJump = true;
    }

    /* -------------------------------------------------------------------
       Controles
       ------------------------------------------------------------------- */

    var JUMP_KEYS = { " ": 1, ArrowUp: 1, w: 1, W: 1 };
    var DUCK_KEYS = { ArrowDown: 1, s: 1, S: 1 };

    function onKeyDown(event) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      var target = event.target;
      var tag = target && target.tagName ? target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      var onControl = tag === "button" || tag === "a";
      if (!visible) return;

      if (state === "playing") {
        if (JUMP_KEYS[event.key]) {
          if (onControl && event.key === " ") return;
          event.preventDefault();
          if (!event.repeat) {
            input.hold = true;
            requestJump();
          }
          return;
        }
        if (DUCK_KEYS[event.key]) {
          event.preventDefault();
          input.duck = true;
          return;
        }
        if (event.key === "p" || event.key === "P") {
          event.preventDefault();
          setPaused(true);
        }
        return;
      }

      if (state === "paused") {
        if (event.key === " " || event.key === "Enter" || event.key === "p" || event.key === "P") {
          if (onControl && (event.key === " " || event.key === "Enter")) return;
          event.preventDefault();
          setPaused(false);
        }
        return;
      }

      if (event.key === " " || event.key === "Enter") {
        if (onControl) return;
        event.preventDefault();
        startRun();
      }
    }

    function onKeyUp(event) {
      if (JUMP_KEYS[event.key]) input.hold = false;
      if (DUCK_KEYS[event.key]) input.duck = false;
    }

    function onStagePointerDown(event) {
      if (state !== "playing") return;
      if (event.target && event.target.closest && event.target.closest("button")) return;
      if (activePointer !== null) return;
      event.preventDefault();
      activePointer = event.pointerId;
      input.hold = true;
      requestJump();
    }

    function onStagePointerUp(event) {
      if (activePointer === null || event.pointerId !== activePointer) return;
      activePointer = null;
      input.hold = false;
    }

    function onDuckDown(event) {
      if (state !== "playing") return;
      event.preventDefault();
      input.duck = true;
      els.duck.classList.add("is-pressed");
      try {
        els.duck.setPointerCapture(event.pointerId);
      } catch (error) {}
    }

    function onDuckUp() {
      input.duck = false;
      if (els.duck) els.duck.classList.remove("is-pressed");
    }

    /* -------------------------------------------------------------------
       Pantalla completa (nativa y modo inmersivo de reserva en iOS)
       ------------------------------------------------------------------- */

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
        if (els.fullscreenLabel) els.fullscreenLabel.textContent = active ? "Salir" : "Pantalla completa";
      }
      window.setTimeout(resizeCanvas, 70);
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

    /* -------------------------------------------------------------------
       Arranque
       ------------------------------------------------------------------- */

    /* El botón táctil de agacharse debe verse en móviles, tablets e iPad:
       no basta con la media query, así que también marcamos el juego como
       táctil con navigator.maxTouchPoints o al primer toque real. */
    function markTouch() {
      rootEl.classList.add("is-touch");
    }

    if ((navigator.maxTouchPoints || 0) > 0 || "ontouchstart" in window) markTouch();
    window.addEventListener(
      "pointerdown",
      function (event) {
        if (event.pointerType === "touch" || event.pointerType === "pen") markTouch();
      },
      true
    );
    window.addEventListener("touchstart", markTouch, { passive: true });

    resizeCanvas();
    paintHud();
    paintBest();
    paintPauseButton();

    if (els.begin) els.begin.addEventListener("click", startRun);
    if (els.again) els.again.addEventListener("click", startRun);
    if (els.restart) els.restart.addEventListener("click", startRun);
    if (els.resume) {
      els.resume.addEventListener("click", function () {
        setPaused(false);
      });
    }
    if (els.pause) {
      els.pause.addEventListener("click", function () {
        if (state === "playing") setPaused(true);
        else if (state === "paused") setPaused(false);
      });
    }
    if (els.fullscreen) {
      els.fullscreen.addEventListener("click", function () {
        if (nativeFullscreen() || isImmersive()) exitFullscreen();
        else requestFullscreen();
      });
    }

    stage.addEventListener("pointerdown", onStagePointerDown);
    window.addEventListener("pointerup", onStagePointerUp);
    window.addEventListener("pointercancel", onStagePointerUp);
    stage.addEventListener("contextmenu", function (event) {
      if (state === "playing") event.preventDefault();
    });

    if (els.duck) {
      els.duck.addEventListener("pointerdown", onDuckDown);
      els.duck.addEventListener("pointerup", onDuckUp);
      els.duck.addEventListener("pointercancel", onDuckUp);
      els.duck.addEventListener("lostpointercapture", onDuckUp);
      els.duck.addEventListener("keydown", function (event) {
        if ((event.key === " " || event.key === "Enter") && state === "playing") {
          event.preventDefault();
          input.duck = true;
          els.duck.classList.add("is-pressed");
        }
      });
      els.duck.addEventListener("keyup", function (event) {
        if (event.key === " " || event.key === "Enter") onDuckUp();
      });
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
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
      else if (els.pausePanel && !els.pausePanel.hidden) box = els.pausePanel.querySelector('[role="dialog"]');
      else if (els.start && !els.start.hidden) box = els.start.querySelector('[role="dialog"]');
      if (box && fx.trapFocus) fx.trapFocus(box, event);
    });

    window.addEventListener("blur", function () {
      clearInput();
      if (state === "playing") setPaused(true, false);
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (state === "playing") setPaused(true, false);
        stopLoop();
      } else if (visible) {
        startLoop();
      }
    });

    if ("ResizeObserver" in window) {
      var resizeObserver = new ResizeObserver(function () {
        resizeCanvas();
      });
      resizeObserver.observe(stage);
    } else {
      window.addEventListener("resize", resizeCanvas);
    }
    window.addEventListener("orientationchange", function () {
      window.setTimeout(resizeCanvas, 150);
    });
    window.addEventListener("resize", syncFullscreen);

    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          visible = entries[0].isIntersecting;
          if (!visible) {
            if (state === "playing") setPaused(true, false);
            else blurIfInside();
            stopLoop();
          } else if (!document.hidden) {
            startLoop();
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(stage);
    }

    startLoop();
    window.DAKARA_RV_READY = true;
  }

  if (typeof document !== "undefined") init();

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      CFG: CFG,
      OBSTACLES: OBSTACLES,
      createWorld: createWorld,
      stepWorld: stepWorld,
      speedFactor: speedFactor,
      makeRng: makeRng,
      kindsFor: kindsFor
    };
  }
})(typeof window !== "undefined" ? window : globalThis);