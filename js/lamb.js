const STATUS_COLOR = {
  Solved: "#1f8f55",
  Added: "#6d2c7f",
  Attempted: "#c4841a",
  Revisit: "#8a4ea8",
};
const STATUS_COLOR_DARK = {
  Solved: "#00ffb2",
  Added: "#a86bff",
  Attempted: "#ffb52e",
  Revisit: "#d3b3ff",
};

const NEEDLE_LOW = -1.32;
const NEEDLE_HIGH = 1.46;
const IDLE_YAW = (2.5 * Math.PI) / 180;
const PARALLAX = (3.5 * Math.PI) / 180;
const SWEEP_MS = 7000;

function palette() {
  const dark = document.documentElement.dataset.theme === "dark";
  return dark ? {
    dark: true,
    wire: "200, 255, 0",
    purple: "#c8ff00",
    slate: "#a4cf06",
    gold: "#c8ff00",
    goldSoft: "#e6ff8a",
    sweep: "#f0ffb8",
    shadow: "rgba(200, 255, 0, 0.16)",
    tip: "rgba(200, 255, 0, 0.7)",
    status: STATUS_COLOR_DARK,
    solvedBoost: "#8affdc",
  } : {
    dark: false,
    wire: "70, 64, 84",
    purple: "#5c3d78",
    slate: "#7c7488",
    gold: "#c4a15a",
    goldSoft: "#f4de9a",
    sweep: "#e7d7a4",
    shadow: "rgba(61, 18, 76, 0.22)",
    tip: "rgba(61, 18, 76, 0.55)",
    status: STATUS_COLOR,
    solvedBoost: "#2fbf74",
  };
}

function ring(y, radius, segments, color, size, layer) {
  const dots = [];
  const points = [];
  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    const point = { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
    points.push(point);
    if (i < segments) dots.push({ ...point, color, size, layer });
  }
  return { dots, line: { points, layer } };
}

function legRadius(t) {
  const base = 0.4;
  const waistR = 0.055;
  const top = 0.26;
  const waistT = 0.8;
  const band = 0.08;
  if (t <= waistT - band) return base + (waistR - base) * (t / waistT);
  if (t >= waistT + band) return waistR + (top - waistR) * ((t - waistT) / (1 - waistT));
  const before = base + (waistR - base) * ((waistT - band) / waistT);
  const after = waistR + (top - waistR) * (band / (1 - waistT));
  const u = (t - (waistT - band)) / (2 * band);
  const s = u * u * (3 - 2 * u);
  return before + (after - before) * s;
}

function legPoint(t, angle) {
  const radius = legRadius(t);
  return {
    x: Math.cos(angle) * radius,
    y: -1.32 + t * 1.68,
    z: Math.sin(angle) * radius,
  };
}

function buildNeedle() {
  const colors = palette();
  const dots = [];
  const lines = [];
  const legs = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
  legs.forEach((base) => {
    [-0.045, 0.045].forEach((offset) => {
      const points = [];
      for (let i = 0; i <= 28; i += 1) {
        const t = i / 28;
        const point = legPoint(t, base + offset);
        points.push(point);
        const joint = i === 0 || i === 20 || i === 28;
        dots.push({
          ...point,
          color: joint ? colors.gold : colors.purple,
          size: joint ? 1.7 : 1.25,
          layer: 1,
        });
      }
      lines.push({ points, layer: 1 });
    });
  });

  for (let i = 0; i <= 22; i += 1) {
    const y = -1.18 + (i / 22) * 1.5;
    const radius = 0.038;
    if (i % 4 === 0) {
      const band = ring(y, 0.055, 12, colors.slate, 1.05, 2);
      dots.push(...band.dots);
      lines.push(band.line);
    }
    legs.forEach((angle) => {
      dots.push({
        x: Math.cos(angle) * radius,
        y,
        z: Math.sin(angle) * radius,
        color: colors.slate,
        size: 1.05,
        layer: 2,
      });
    });
  }
  lines.push({
    points: [{ x: 0, y: -1.2, z: 0 }, { x: 0, y: 0.36, z: 0 }],
    layer: 2,
  });

  const profile = [
    { y: 0.34, r: 0.28, color: colors.slate },
    { y: 0.4, r: 0.55, color: colors.purple },
    { y: 0.46, r: 0.8, color: colors.gold },
    { y: 0.52, r: 0.74, color: colors.slate },
    { y: 0.6, r: 0.7, color: colors.slate },
    { y: 0.66, r: 0.58, color: colors.purple },
    { y: 0.72, r: 0.36, color: colors.gold },
    { y: 0.78, r: 0.2, color: colors.slate },
    { y: 0.84, r: 0.07, color: colors.slate },
  ];
  profile.forEach((level) => {
    const band = ring(level.y, level.r, 40, level.color, level.color === colors.gold ? 1.45 : 1.15, 3);
    dots.push(...band.dots);
    lines.push(band.line);
  });
  for (let i = 0; i < 24; i += 1) {
    const angle = (i / 24) * Math.PI * 2;
    lines.push({
      points: [0.5, 0.62].map((y) => ({
        x: Math.cos(angle) * (y < 0.56 ? 0.74 : 0.7),
        y,
        z: Math.sin(angle) * (y < 0.56 ? 0.74 : 0.7),
      })),
      layer: 3,
    });
  }
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    lines.push({
      points: [
        { x: Math.cos(angle) * 0.2, y: 0.84, z: Math.sin(angle) * 0.2 },
        { x: Math.cos(angle) * 0.36, y: 0.72, z: Math.sin(angle) * 0.36 },
        { x: Math.cos(angle) * 0.8, y: 0.46, z: Math.sin(angle) * 0.8 },
      ],
      layer: 3,
    });
  }

  const spire = [];
  for (let i = 0; i <= 18; i += 1) {
    const t = i / 18;
    const y = 0.84 + t * 0.62;
    spire.push({ x: 0, y, z: 0 });
    if (i % 6 === 0) {
      const band = ring(y, 0.025 * (1 - t * 0.6), 8, colors.slate, 1, 4);
      dots.push(...band.dots);
      lines.push(band.line);
    }
    dots.push({ x: 0, y, z: 0, color: colors.slate, size: 1.1, layer: 4 });
  }
  lines.push({ points: spire, layer: 4 });
  return { dots, lines };
}

function rotate(point, yaw, pitch) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cx = Math.cos(pitch);
  const sx = Math.sin(pitch);
  const x1 = point.x * cy + point.z * sy;
  const z1 = -point.x * sy + point.z * cy;
  return { x: x1, y: point.y * cx - z1 * sx, z: point.y * sx + z1 * cx };
}

function easeOut(value) {
  const t = Math.min(1, Math.max(0, value));
  return 1 - (1 - t) * (1 - t);
}

function stageAlpha(elapsed, start, end) {
  return easeOut((elapsed - start) / (end - start));
}

function depthTone(z) {
  return Math.min(1, Math.max(0, (z + 1.15) / 2.3));
}

function layerLift(layer, settle) {
  const remain = 1 - settle;
  if (layer === 1) return remain * 0.025;
  if (layer === 2) return remain * 0.045;
  if (layer === 3) return remain * 0.07;
  return remain * 0.1;
}

export function mountLamb(canvas, tip) {
  const ctx = canvas.getContext("2d");
  let model = buildNeedle();
  let problems = [];
  let frame = 0;
  let running = true;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const born = performance.now();
  let yaw = 0.62;
  let pitch = -0.08;
  let yawVelocity = 0;
  let pitchVelocity = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let raf = 0;
  let hoverIndex = -1;
  let lastTs = performance.now();
  let parallaxYaw = 0;
  let parallaxPitch = 0;
  let targetParallaxYaw = 0;
  let targetParallaxPitch = 0;
  let pointerKind = "mouse";
  let scrollProgress = reduce ? 1 : 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
  }

  function project(point, width, height, yawNow, pitchNow) {
    const spun = rotate(point, yawNow, pitchNow);
    const depth = 5.1 - spun.z;
    const fit = Math.min(height * 0.34, width * 0.28);
    const scale = fit * (5.1 / depth);
    return {
      x: width * 0.5 + spun.x * scale,
      y: height * 0.54 - spun.y * scale,
      z: spun.z,
    };
  }

  function assembly(now) {
    if (reduce) return { legs: 1, core: 1, saucer: 1, spire: 1, nodes: 1, done: true, settle: 1 };
    const elapsed = now - born;
    const settle = easeOut(scrollProgress);
    const intro = {
      legs: stageAlpha(elapsed, 0, 520),
      core: stageAlpha(elapsed, 70, 640),
      saucer: stageAlpha(elapsed, 260, 880),
      spire: stageAlpha(elapsed, 440, 1020),
      nodes: stageAlpha(elapsed, 620, 1140),
    };
    const floor = 0.9 + settle * 0.1;
    return {
      legs: Math.max(intro.legs, Math.min(1, floor + 0.06)),
      core: Math.max(intro.core, floor),
      saucer: Math.max(intro.saucer, floor),
      spire: Math.max(intro.spire, 0.84 + settle * 0.16),
      nodes: Math.max(intro.nodes, 0.92 + settle * 0.08),
      done: elapsed >= 1140,
      settle,
    };
  }

  function layerAlpha(layer, built) {
    if (layer === 1) return built.legs;
    if (layer === 2) return built.core;
    if (layer === 3) return built.saucer;
    return built.spire;
  }

  function lifted(point, layer, settle) {
    if (reduce) return point;
    return { ...point, y: point.y + layerLift(layer, settle) };
  }

  function sweepY(now) {
    if (reduce) return null;
    if (scrollProgress > 0.015 && scrollProgress < 0.985) {
      return NEEDLE_LOW + easeOut(scrollProgress) * (NEEDLE_HIGH - NEEDLE_LOW);
    }
    const phase = (now % SWEEP_MS) / SWEEP_MS;
    if (phase > 0.78) return null;
    return NEEDLE_LOW + (phase / 0.78) * (0.92 - NEEDLE_LOW);
  }

  function sweepBoost(y, band) {
    if (band == null) return 0;
    return Math.max(0, 1 - Math.abs(y - band) / 0.2);
  }

  function skeletonPoint(index, time) {
    const legs = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
    if (index % 2 === 0) {
      const leg = (index / 2) % 3;
      const side = index % 4 === 0 ? 0.045 : -0.045;
      const phase = reduce ? 0.22 + (index % 5) * 0.14 : (time * 0.16 + index * 0.21) % 2;
      const travel = phase < 1 ? phase : 2 - phase;
      return legPoint(travel, legs[leg] + side);
    }
    const high = Math.floor(index / 2) % 2 === 1;
    const y = high ? 0.6 : 0.46;
    const radius = high ? 0.7 : 0.8;
    const angle = (reduce ? index * 0.9 : time * 0.35) + index * (Math.PI * 2 / Math.max(1, problems.length));
    return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
  }

  function nodesAt(width, height, time, yawNow, pitchNow) {
    return problems.map((problem, index) => ({
      problem,
      index,
      point: skeletonPoint(index, time),
      ...project(skeletonPoint(index, time), width, height, yawNow, pitchNow),
    }));
  }

  function pose(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    if (!dragging) {
      const coasting = Math.abs(yawVelocity) > 0.0002 || Math.abs(pitchVelocity) > 0.0002;
      if (coasting && !reduce) {
        yaw += yawVelocity * dt * 60;
        pitch = Math.min(0.65, Math.max(-0.65, pitch + pitchVelocity * dt * 60));
        const damp = Math.pow(0.94, dt * 60);
        yawVelocity *= damp;
        pitchVelocity *= Math.pow(0.9, dt * 60);
        if (pitch <= -0.65 || pitch >= 0.65) pitchVelocity = 0;
      } else if (!reduce) {
        yaw += IDLE_YAW * dt;
        yawVelocity = 0;
        pitchVelocity = 0;
      }
    }
    if (!reduce) {
      const follow = 1 - Math.pow(0.86, dt * 60);
      parallaxYaw += (targetParallaxYaw - parallaxYaw) * follow;
      parallaxPitch += (targetParallaxPitch - parallaxPitch) * follow;
    } else {
      parallaxYaw = 0;
      parallaxPitch = 0;
    }
    return {
      time: reduce ? 0 : now / 1000,
      yaw: yaw + parallaxYaw,
      pitch: Math.min(0.65, Math.max(-0.65, pitch + parallaxPitch)),
    };
  }

  function drawGlow(width, height, view, built, colors) {
    if (!colors.dark || built.saucer <= 0) return;
    const deck = project(lifted({ x: 0, y: 0.52, z: 0 }, 3, built.settle), width, height, view.yaw, view.pitch);
    const glow = ctx.createRadialGradient(deck.x, deck.y, 8, deck.x, deck.y, Math.min(width, height) * 0.28);
    glow.addColorStop(0, "rgba(200, 255, 0, " + (0.14 + built.settle * 0.1) + ")");
    glow.addColorStop(0.45, "rgba(168, 107, 255, 0.1)");
    glow.addColorStop(1, "rgba(168, 107, 255, 0)");
    ctx.save();
    ctx.globalAlpha = built.saucer;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(deck.x, deck.y, Math.min(width, height) * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function draw(now = performance.now()) {
    if (!running) return;
    const colors = palette();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.width / ratio;
    const height = canvas.height / ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const view = pose(now);
    const built = assembly(now);
    const band = sweepY(now);
    const focus = hoverIndex >= 0 && !dragging ? 0.8 : 1;
    const nodes = nodesAt(width, height, view.time, view.yaw, view.pitch);

    drawGlow(width, height, view, built, colors);

    const base = project({ x: 0, y: -1.32, z: 0 }, width, height, view.yaw, view.pitch);
    ctx.save();
    ctx.globalAlpha = (0.28 + built.legs * 0.42) * focus;
    ctx.fillStyle = colors.shadow;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 10, Math.min(width, height) * 0.16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    model.lines.map((line) => {
      const points = line.points.map((point) => project(lifted(point, line.layer, built.settle), width, height, view.yaw, view.pitch));
      const z = points.reduce((sum, point) => sum + point.z, 0) / points.length;
      const y = line.points.reduce((sum, point) => sum + point.y, 0) / line.points.length;
      return { points, z, y, alpha: layerAlpha(line.layer, built) };
    }).sort((a, b) => a.z - b.z).forEach((line) => {
      if (line.alpha <= 0) return;
      const tone = depthTone(line.z);
      const boost = sweepBoost(line.y, band);
      const alpha = (colors.dark ? 0.22 + tone * 0.7 : 0.14 + tone * 0.7) * line.alpha * focus;
      ctx.beginPath();
      line.points.forEach((point, index) => (index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)));
      ctx.strokeStyle = boost > 0.04
        ? "rgba(" + (colors.dark ? "240, 255, 184" : "224, 194, 122") + ", " + Math.min(0.95, alpha + boost * 0.42) + ")"
        : "rgba(" + colors.wire + ", " + alpha + ")";
      ctx.lineWidth = 0.55 + tone * 0.85 + boost * 0.25;
      ctx.stroke();
    });

    model.dots.map((dot) => ({
      ...project(lifted(dot, dot.layer, built.settle), width, height, view.yaw, view.pitch),
      color: dot.color,
      size: dot.size,
      modelY: dot.y,
      alpha: layerAlpha(dot.layer, built),
    })).sort((a, b) => a.z - b.z).forEach((dot) => {
      if (dot.alpha <= 0) return;
      const tone = depthTone(dot.z);
      const boost = sweepBoost(dot.modelY, band);
      ctx.globalAlpha = (0.22 + tone * 0.78) * dot.alpha * focus;
      ctx.fillStyle = boost > 0.2 ? colors.sweep : dot.color;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, dot.size * (0.7 + tone * 0.42) + boost * 0.35, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    if (built.core > 0.2) {
      const elevT = reduce ? 0.45 : (Math.sin(view.time * 0.55) + 1) / 2;
      const elevY = -1.12 + elevT * 1.4;
      const elev = project({ x: 0.05, y: elevY, z: 0 }, width, height, view.yaw, view.pitch);
      ctx.save();
      ctx.globalAlpha = built.core * focus;
      ctx.fillStyle = colors.goldSoft;
      ctx.beginPath();
      ctx.arc(elev.x, elev.y, colors.dark ? 2.5 : 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (built.spire > 0.2) {
      const tipPoint = project(lifted({ x: 0, y: 1.46, z: 0 }, 4, built.settle), width, height, view.yaw, view.pitch);
      ctx.save();
      ctx.globalAlpha = built.spire * focus;
      ctx.fillStyle = colors.dark ? "#a86bff" : "#f8e7b0";
      ctx.beginPath();
      ctx.arc(tipPoint.x, tipPoint.y, colors.dark ? 3 : 2.4, 0, Math.PI * 2);
      ctx.fill();
      if (colors.dark) {
        ctx.globalAlpha = built.spire * 0.35 * focus;
        ctx.beginPath();
        ctx.arc(tipPoint.x, tipPoint.y, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    let active = null;
    nodes.forEach((node) => {
      if (built.nodes <= 0) return;
      const color = colors.status[node.problem.status] || colors.status.Added;
      const solved = node.problem.status === "Solved";
      const boost = solved ? sweepBoost(node.point.y, band) : 0;
      const hovered = node.index === hoverIndex && !dragging;
      ctx.save();
      ctx.globalAlpha = built.nodes * (hovered ? 1 : focus);
      ctx.fillStyle = boost > 0.15 ? colors.solvedBoost : color;
      ctx.beginPath();
      ctx.arc(node.x, node.y, 4.4 + boost * 0.7, 0, Math.PI * 2);
      ctx.fill();
      if (hovered) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 9, 0, Math.PI * 2);
        ctx.stroke();
        active = node;
      }
      ctx.restore();
    });

    if (active && tip && !tip.hidden) {
      const canvasRect = canvas.getBoundingClientRect();
      const tipRect = tip.getBoundingClientRect();
      const anchorX = tipRect.left - canvasRect.left + Math.min(18, tipRect.width / 2);
      const anchorY = tipRect.top - canvasRect.top + tipRect.height;
      ctx.save();
      ctx.strokeStyle = colors.tip;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(active.x, active.y);
      ctx.lineTo(anchorX, anchorY);
      ctx.stroke();
      ctx.restore();
    }

    frame += 1;
  }

  function loop(now) {
    if (!running) return;
    draw(now);
    const coasting = Math.abs(yawVelocity) > 0.0002 || Math.abs(pitchVelocity) > 0.0002;
    const assembling = !assembly(now).done;
    const settling = Math.abs(targetParallaxYaw - parallaxYaw) > 0.0004 || Math.abs(targetParallaxPitch - parallaxPitch) > 0.0004;
    const scrolling = !reduce && scrollProgress > 0 && scrollProgress < 1;
    if (!reduce || dragging || coasting || assembling || settling || scrolling || hoverIndex >= 0) raf = requestAnimationFrame(loop);
    else raf = 0;
  }

  function ensureLoop() {
    if (!raf) raf = requestAnimationFrame(loop);
  }

  function hitNode(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.width / ratio;
    const height = canvas.height / ratio;
    return nodesAt(width, height, performance.now() / 1000, yaw + parallaxYaw, pitch + parallaxPitch)
      .find((node) => Math.hypot(node.x - x, node.y - y) < 14) || null;
  }

  function placeTip(node) {
    const parent = canvas.parentElement;
    const maxLeft = Math.max(8, parent.clientWidth - tip.offsetWidth - 8);
    const left = Math.min(maxLeft, Math.max(8, canvas.offsetLeft + node.x + 16));
    const top = Math.max(tip.offsetHeight + 8, canvas.offsetTop + node.y - 12);
    tip.style.left = left + "px";
    tip.style.top = top + "px";
  }

  function showTip(event) {
    if (!tip || dragging) {
      if (tip) tip.hidden = true;
      hoverIndex = -1;
      return;
    }
    const hit = hitNode(event);
    if (!hit) {
      tip.hidden = true;
      hoverIndex = -1;
      return;
    }
    if (hoverIndex !== hit.index) {
      hoverIndex = hit.index;
      ensureLoop();
    }
    const title = document.createElement("strong");
    title.textContent = "#" + hit.problem.number + " " + hit.problem.title;
    const meta = document.createElement("span");
    meta.textContent = hit.problem.difficulty + " · " + hit.problem.status;
    tip.replaceChildren(title, meta);
    tip.hidden = false;
    placeTip(hit);
  }

  function updateParallax(event) {
    if (reduce || dragging || event.pointerType === "touch" || pointerKind === "touch") {
      targetParallaxYaw = 0;
      targetParallaxPitch = 0;
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    targetParallaxYaw = Math.max(-1, Math.min(1, nx)) * PARALLAX;
    targetParallaxPitch = Math.max(-1, Math.min(1, -ny)) * PARALLAX;
  }

  function onDown(event) {
    if (event.button != null && event.button !== 0) return;
    pointerKind = event.pointerType || "mouse";
    dragging = true;
    targetParallaxYaw = 0;
    targetParallaxPitch = 0;
    lastX = event.clientX;
    lastY = event.clientY;
    yawVelocity = 0;
    pitchVelocity = 0;
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add("is-grabbing");
    if (tip) tip.hidden = true;
    hoverIndex = -1;
    ensureLoop();
  }

  function onMove(event) {
    pointerKind = event.pointerType || pointerKind;
    if (!dragging) {
      updateParallax(event);
      showTip(event);
      ensureLoop();
      return;
    }
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    yaw += dx * 0.01;
    const nextPitch = Math.min(0.65, Math.max(-0.65, pitch + dy * 0.005));
    yawVelocity = dx * 0.01;
    pitchVelocity = nextPitch - pitch;
    pitch = nextPitch;
    if (tip) tip.hidden = true;
  }

  function onUp(event) {
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove("is-grabbing");
    if (reduce) {
      yawVelocity = 0;
      pitchVelocity = 0;
    }
    if (canvas.hasPointerCapture?.(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    ensureLoop();
  }

  function onLeave() {
    if (!dragging && tip) tip.hidden = true;
    if (!dragging) hoverIndex = -1;
    targetParallaxYaw = 0;
    targetParallaxPitch = 0;
    ensureLoop();
  }

  function onTheme() {
    model = buildNeedle();
    if (reduce && !raf) draw();
    else ensureLoop();
  }

  resize();
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onLeave);
  window.addEventListener("resize", resize);
  window.addEventListener("themechange", onTheme);
  ensureLoop();
  if (reduce) draw();
  return {
    setProblems(next) { problems = next; if (reduce && !raf) draw(); else ensureLoop(); },
    setScrollProgress(next) {
      scrollProgress = reduce ? 1 : Math.min(1, Math.max(0, next));
      if (reduce && !raf) draw();
      else ensureLoop();
    },
    destroy() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.classList.remove("is-grabbing");
      window.removeEventListener("resize", resize);
      window.removeEventListener("themechange", onTheme);
    },
  };
}
