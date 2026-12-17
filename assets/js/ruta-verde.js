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
    auto: { w: 58, h: 30, fly: 0 },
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
    world.obstacles.push({ type: chosen, x: spawnX, w: def.w, h: def.h, fly: def.fly });
    world.lastType = chosen;
    var base = 1.28 - (world.factor - CFG.BASE_FACTOR) * 0.35;
    if (chosen === "auto") base += 0.08;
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
     --------------------------------------------------------------------- */

  var SKY_TOP_SMOG = [44, 32, 50];
  var SKY_TOP_CLEAN = [14, 10, 40];
  var SKY_MID_SMOG = [90, 68, 70];
  var SKY_MID_CLEAN = [28, 62, 98];
  var SKY_LOW_SMOG = [142, 108, 78];
  var SKY_LOW_CLEAN = [62, 128, 142];
  var SUN_SMOG = [219, 160, 90];
  var SUN_CLEAN = [200, 255, 62];
  var FAR_SMOG = [52, 40, 72];
  var FAR_CLEAN = [28, 66, 82];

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

  function drawTree(ctx, x, gy, size) {
    var trunkH = size * 0.42;
    ctx.fillStyle = "#6b4a2b";
    ctx.fillRect(x - 2.5, gy - trunkH + 2, 5, trunkH);
    var cy = gy - trunkH - size * 0.18;
    var r = size * 0.32;
    ctx.fillStyle = "#2f7a43";
    ctx.beginPath();
    ctx.arc(x - r * 0.55, cy + r * 0.25, r * 0.78, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + r * 0.55, cy + r * 0.2, r * 0.74, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#4c9f38";
    ctx.beginPath();
    ctx.arc(x, cy - r * 0.28, r * 0.95, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#86dfa2";
    ctx.beginPath();
    ctx.arc(x - r * 0.25, cy - r * 0.5, r * 0.34, 0, TAU);
    ctx.fill();
  }

  function drawBush(ctx, x, gy, size, green) {
    ctx.fillStyle = css(mixRgb([74, 116, 80], [47, 122, 67], green));
    ctx.beginPath();
    ctx.arc(x - size * 0.35, gy - size * 0.32, size * 0.55, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + size * 0.3, gy - size * 0.28, size * 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = css(mixRgb([100, 150, 100], [76, 159, 56], green));
    ctx.beginPath();
    ctx.arc(x, gy - size * 0.55, size * 0.55, 0, TAU);
    ctx.fill();
  }

  function drawLamp(ctx, x, gy) {
    ctx.strokeStyle = "#3b3058";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, gy + 2);
    ctx.lineTo(x, gy - 46);
    ctx.lineTo(x + 12, gy - 46);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 216, 77, 0.16)";
    ctx.beginPath();
    ctx.arc(x + 13, gy - 44, 12, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 216, 77, 0.9)";
    ctx.beginPath();
    ctx.arc(x + 13, gy - 44, 3.5, 0, TAU);
    ctx.fill();
  }

  function drawSeed(ctx, s, gy, ambient, reduce) {
    var bob = reduce ? 0 : Math.sin(ambient * 4 + s.phase) * 3;
    var y = gy - s.h + bob;
    ctx.fillStyle = "rgba(200, 255, 62, 0.16)";
    ctx.beginPath();
    ctx.arc(s.x, y, 15, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#4c9f38";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(s.x, y + 9);
    ctx.lineTo(s.x, y - 2);
    ctx.stroke();
    ctx.fillStyle = "#c8ff3e";
    ctx.beginPath();
    ctx.ellipse(s.x - 6, y - 3, 6.5, 3.4, -0.6, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(s.x + 6, y - 5, 6.5, 3.4, 0.6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#eaffb0";
    ctx.beginPath();
    ctx.ellipse(s.x - 7, y - 4, 2.6, 1.2, -0.6, 0, TAU);
    ctx.fill();
  }

  function drawCone(ctx, o, gy) {
    var x = o.x;
    var baseY = gy + 2;
    ctx.fillStyle = "rgba(5, 3, 12, 0.35)";
    ctx.beginPath();
    ctx.ellipse(x + o.w / 2, baseY, o.w / 2 + 4, 3, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ff6b5e";
    ctx.beginPath();
    ctx.moveTo(x + 1, baseY - 3);
    ctx.lineTo(x + o.w / 2, baseY - o.h);
    ctx.lineTo(x + o.w - 1, baseY - 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff6e8";
    ctx.beginPath();
    ctx.moveTo(x + 4, baseY - 11);
    ctx.lineTo(x + o.w - 4, baseY - 11);
    ctx.lineTo(x + o.w - 6, baseY - 16);
    ctx.lineTo(x + 6, baseY - 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#171029";
    ctx.fillRect(x - 2, baseY - 4, o.w + 4, 4);
  }

  function drawCharco(ctx, o, gy) {
    var cx = o.x + o.w / 2;
    var cy = gy + 5;
    ctx.fillStyle = "#3a2c63";
    ctx.beginPath();
    ctx.ellipse(cx, cy, o.w / 2, 5.5, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(121, 226, 255, 0.75)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx - 4, cy - 1.5, o.w / 3.4, 2, -0.08, Math.PI * 1.05, Math.PI * 1.75);
    ctx.stroke();
  }

  function drawAuto(ctx, o, gy, ambient, green, reduce) {
    var x = o.x;
    var baseY = gy + 2;
    var k;
    if (green < 0.95) {
      for (k = 0; k < 3; k += 1) {
        var age = (ambient * 0.9 + k * 0.33 + o.x * 0.01) % 1;
        if (age < 0) age += 1;
        ctx.fillStyle = "rgba(190, 170, 196, " + (0.34 * (1 - age) * (1 - green * 0.8)).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(x + o.w - 2 + age * 14, baseY - 12 - age * 16, 3 + age * 6, 0, TAU);
        ctx.fill();
      }
    }
    ctx.fillStyle = "rgba(5, 3, 12, 0.35)";
    ctx.beginPath();
    ctx.ellipse(x + o.w / 2, baseY, o.w / 2 + 3, 4, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#5b4a8a";
    roundRectPath(ctx, x, baseY - 15, o.w, 11, 4);
    ctx.fill();
    ctx.fillStyle = "#7a67b0";
    roundRectPath(ctx, x + 12, baseY - 31, o.w - 26, 18, 5);
    ctx.fill();
    ctx.fillStyle = "#bff0ff";
    roundRectPath(ctx, x + 15, baseY - 28, (o.w - 32) / 2, 10, 2);
    ctx.fill();
    roundRectPath(ctx, x + 15 + (o.w - 32) / 2 + 3, baseY - 28, (o.w - 32) / 2, 10, 2);
    ctx.fill();
    ctx.fillStyle = "#05030c";
    ctx.beginPath();
    ctx.arc(x + 14, baseY - 4, 6.5, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + o.w - 14, baseY - 4, 6.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#fff6e8";
    ctx.beginPath();
    ctx.arc(x + 14, baseY - 4, 2.2, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + o.w - 14, baseY - 4, 2.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ffd84d";
    ctx.beginPath();
    ctx.arc(x + 3, baseY - 11, 2.4, 0, TAU);
    ctx.fill();
  }

  function drawPaloma(ctx, o, gy, ambient, reduce) {
    var cx = o.x + o.w / 2;
    var cy = gy - o.fly - o.h / 2;
    var flap = reduce ? 0.4 : Math.sin(ambient * 15 + o.x * 0.08);
    ctx.fillStyle = "#fff6e8";
    ctx.beginPath();
    ctx.ellipse(cx, cy, 11, 6, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#fff6e8";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy);
    ctx.lineTo(cx + 16, cy - 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy + 1);
    ctx.lineTo(cx + 15, cy + 3);
    ctx.stroke();
    ctx.fillStyle = "#fff6e8";
    ctx.beginPath();
    ctx.arc(cx - 10, cy - 2, 4.6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ff6b5e";
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 2.5);
    ctx.lineTo(cx - 19, cy - 1);
    ctx.lineTo(cx - 14, cy + 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#171029";
    ctx.beginPath();
    ctx.arc(cx - 11, cy - 3, 1.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#79e2ff";
    var tipY = cy - 4 - 11 - flap * 9;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 2);
    ctx.quadraticCurveTo(cx + 2, tipY + 4, cx + 10, tipY);
    ctx.quadraticCurveTo(cx + 6, cy - 2, cx + 2, cy + 2);
    ctx.closePath();
    ctx.fill();
  }

  function drawLeg(ctx, hipX, hipY, pedal, color) {
    var kneeX = (hipX + pedal.x) / 2 + 5;
    var kneeY = (hipY + pedal.y) / 2 - 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = 4.2;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(pedal.x, pedal.y);
    ctx.stroke();
    ctx.fillStyle = "#fff6e8";
    ctx.beginPath();
    ctx.arc(pedal.x, pedal.y, 2, 0, TAU);
    ctx.fill();
  }

  function drawRider(ctx, opts) {
    var ducking = opts.ducking;
    var wheelAngle = opts.wheelAngle || 0;
    var crashRot = opts.crashRot || 0;
    ctx.save();
    ctx.translate(opts.x, opts.gy);
    if (crashRot) ctx.rotate(crashRot);

    var i;
    for (i = 0; i < 2; i += 1) {
      var wx = i === 0 ? -18 : 18;
      var wy = -11;
      ctx.strokeStyle = "#fff6e8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(wx, wy, 11, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 246, 232, 0.45)";
      ctx.lineWidth = 1.3;
      for (var k = 0; k < 3; k += 1) {
        var a = wheelAngle + (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(wx + Math.cos(a) * 7.5, wy + Math.sin(a) * 7.5);
        ctx.lineTo(wx - Math.cos(a) * 7.5, wy - Math.sin(a) * 7.5);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = "#c8ff3e";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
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
    ctx.stroke();

    var crank = wheelAngle * 1.15;
    var cx = -2;
    var cy = -11;
    var hipX = ducking ? -6 : -8;
    var hipY = ducking ? -24 : -30;
    var pedA = { x: cx + Math.cos(crank) * 6, y: cy + Math.sin(crank) * 6 };
    var pedB = { x: cx - Math.cos(crank) * 6, y: cy - Math.sin(crank) * 6 };

    drawLeg(ctx, hipX, hipY, pedB, "#1f1838");

    var shX = ducking ? 10 : 4;
    var shY = ducking ? -30 : -45;
    ctx.strokeStyle = "#ff6b5e";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(shX, shY);
    ctx.stroke();

    drawLeg(ctx, hipX, hipY, pedA, "#2b2148");

    ctx.strokeStyle = "#ff6b5e";
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.lineTo(ducking ? 14 : 14, ducking ? -32 : -35);
    ctx.lineTo(17, -32);
    ctx.stroke();

    var hx = ducking ? 15 : 8;
    var hy = ducking ? -34 : -52;
    ctx.fillStyle = "#ffe0bd";
    ctx.beginPath();
    ctx.arc(hx, hy, 6.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#c8ff3e";
    ctx.beginPath();
    ctx.arc(hx, hy - 0.8, 6.8, Math.PI * 0.92, Math.PI * 2.08);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#171029";
    ctx.fillRect(hx + 1.5, hy - 2, 5, 1.6);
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

    ctx.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var sky = ctx.createLinearGradient(0, 0, 0, gy);
    sky.addColorStop(0, css(mixRgb(SKY_TOP_SMOG, SKY_TOP_CLEAN, green)));
    sky.addColorStop(0.6, css(mixRgb(SKY_MID_SMOG, SKY_MID_CLEAN, green)));
    sky.addColorStop(1, css(mixRgb(SKY_LOW_SMOG, SKY_LOW_CLEAN, green)));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, gy + 1);

    var sunC = mixRgb(SUN_SMOG, SUN_CLEAN, green);
    var sx = w - 78;
    var sy = gy - 158;
    ctx.fillStyle = css(sunC, 0.2);
    ctx.beginPath();
    ctx.arc(sx, sy, 42, 0, TAU);
    ctx.fill();
    ctx.fillStyle = css(sunC);
    ctx.beginPath();
    ctx.arc(sx, sy, 20, 0, TAU);
    ctx.fill();

    var cloudC = mixRgb([150, 124, 116], [255, 246, 232], green);
    for (i = 0; i < 4; i += 1) {
      var spanC = w + 140;
      var drift = reduce ? 0 : ambient * (3 + i);
      var cx = (((i * 131 + drift - scroll * 0.04) % spanC) + spanC) % spanC - 70;
      var cy = gy - 150 + hash(i * 3.7) * 70 - 20;
      ctx.fillStyle = css(cloudC, 0.14);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 34, 10, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + 20, cy - 5, 22, 8, 0, 0, TAU);
      ctx.fill();
    }

    var slot = 54;
    var off = scroll * 0.12;
    var start = Math.floor(off / slot) - 1;
    var count = Math.ceil(w / slot) + 3;
    var farFar = css(mixRgb(FAR_SMOG, FAR_CLEAN, green));
    for (i = 0; i < count; i += 1) {
      var idx = start + i;
      var bx = idx * slot - off;
      var bw = slot * (0.62 + hash(idx * 5.1) * 0.3);
      var bh = 32 + hash(idx * 3.3) * 62;
      ctx.fillStyle = farFar;
      ctx.fillRect(bx, gy - bh, bw, bh);
      if (hash(idx * 7.7) > 0.5) {
        var chx = bx + bw * 0.62;
        var chw = 7;
        var chh = 14 + hash(idx * 2.2) * 8;
        ctx.fillRect(chx, gy - bh - chh, chw, chh);
        if (green < 0.92) {
          var smokeA = (1 - green) * 0.45;
          for (var kk = 0; kk < 3; kk += 1) {
            var age = (ambient * 0.35 + kk * 0.33 + hash(idx * 1.3)) % 1;
            var px = chx + chw / 2 + age * 18 + Math.sin(age * 6 + idx) * 3;
            var py = gy - bh - chh - age * 30;
            ctx.fillStyle = "rgba(168, 156, 170, " + (smokeA * (1 - age)).toFixed(3) + ")";
            ctx.beginPath();
            ctx.arc(px, py, 3 + age * 5, 0, TAU);
            ctx.fill();
          }
        }
      }
      ctx.fillStyle = "rgba(255, 216, 77, 0.5)";
      var colsW = Math.max(1, Math.floor(bw / 12));
      var rowsW = Math.floor(bh / 14);
      for (var wx = 0; wx < colsW; wx += 1) {
        for (var wy = 0; wy < rowsW; wy += 1) {
          if (hash(idx * 13.1 + wx * 3.7 + wy * 7.9) > 0.62) {
            ctx.fillRect(bx + 5 + wx * 11, gy - bh + 7 + wy * 13, 4, 5);
          }
        }
      }
    }

    var rslot = 108;
    var roff = scroll * 0.55;
    var rstart = Math.floor(roff / rslot) - 1;
    var rcount = Math.ceil(w / rslot) + 3;
    for (i = 0; i < rcount; i += 1) {
      var j = rstart + i;
      var rx = j * rslot - roff + 26;
      var r = hash(j * 9.7 + 4.2);
      if (r < green * 0.95) drawTree(ctx, rx, gy, 40 + hash(j * 2.3) * 22);
      else if (r < 0.7) drawBush(ctx, rx, gy, 14 + hash(j * 1.9) * 10, green);
      else if (r < 0.84) drawLamp(ctx, rx, gy);
    }

    ctx.fillStyle = css(mixRgb([92, 76, 68], [110, 190, 130], green));
    ctx.fillRect(0, gy - 1, w, 3);
    ctx.fillStyle = "#171029";
    ctx.fillRect(0, gy + 2, w, h - gy);
    ctx.fillStyle = "rgba(200, 255, 62, 0.1)";
    ctx.fillRect(0, gy + 8, w, 20);
    var dash = 26;
    var gap = 20;
    var span = dash + gap;
    var doff = ((scroll % span) + span) % span;
    ctx.fillStyle = "#c8ff3e";
    for (var dx = -doff; dx < w; dx += span) ctx.fillRect(dx, gy + 16, dash, 3);
    ctx.fillStyle = "rgba(255, 246, 232, 0.14)";
    var span2 = 60;
    var doff2 = ((scroll % span2) + span2) % span2;
    for (dx = -doff2; dx < w; dx += span2) ctx.fillRect(dx, gy + 42, 30, 2);

    var si;
    for (si = 0; si < world.seeds.length; si += 1) drawSeed(ctx, world.seeds[si], gy, ambient, reduce);

    var oi;
    for (oi = 0; oi < world.obstacles.length; oi += 1) {
      var o = world.obstacles[oi];
      if (o.type === "cono") drawCone(ctx, o, gy);
      else if (o.type === "charco") drawCharco(ctx, o, gy);
      else if (o.type === "auto") drawAuto(ctx, o, gy, ambient, green, reduce);
      else if (o.type === "paloma") drawPaloma(ctx, o, gy, ambient, reduce);
    }

    var p = world.player;
    var bob = !reduce && p.grounded && crashT === 0 ? Math.sin(ambient * 16) * 0.5 : 0;
    ctx.fillStyle = "rgba(5, 3, 12, 0.35)";
    ctx.beginPath();
    ctx.ellipse(p.x, gy + 6, 30, 5, 0, 0, TAU);
    ctx.fill();
    drawRider(ctx, {
      x: p.x,
      gy: gy - p.y + bob,
      ducking: p.ducking,
      wheelAngle: world.dist / 11,
      crashRot: crashT > 0 ? Math.min(0.9, crashT * 2.4) : 0
    });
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
      canvas.width = Math.max(1, Math.round(cssW * dpr));
      canvas.height = Math.max(1, Math.round(cssH * dpr));
      world.width = view.w;
      if (state !== "playing") render(world, view, ambient, { crashT: crashT, reduceMotion: reduceMotion });
    }

    function burstAtWorld(wx, hgt, colors, count) {
      var rect = canvas.getBoundingClientRect();
      fx.burst(rootEl, rect.left + wx * view.scale, rect.top + (view.groundY - hgt) * view.scale, {
        colors: colors,
        count: count
      });
    }

    function handleEvents(events) {
      var i;
      for (i = 0; i < events.length; i += 1) {
        var ev = events[i];
        if (ev.type === "seed") {
          fx.play("correct");
          burstAtWorld(ev.x, ev.h, ["#c8ff3e", "#eaffb0", "#fff6e8"], 10);
          vibrate(12);
        } else if (ev.type === "tree") {
          fx.play("hint");
          fx.callout(rootEl, "¡+1 árbol!", { color: "#c8ff3e", top: 24 });
          burstAtWorld(CFG.PLAYER_X, 150, ["#c8ff3e", "#86dfa2", "#ffd84d"], 18);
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
        paintHud();
      } else if (state === "over" && crashAt) {
        crashT = Math.min(0.6, (now - crashAt) / 1000);
      }
      render(world, view, ambient, { crashT: crashT, reduceMotion: reduceMotion });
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