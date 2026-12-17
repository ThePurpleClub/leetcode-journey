const STATUS_COLOR = {
  Solved: "#1f8f55",
  Added: "#6d2c7f",
  Attempted: "#c4841a",
  Revisit: "#8a4ea8",
};

const WIRE = "70, 64, 84";
const PURPLE = "#5c3d78";
const SLATE = "#7c7488";
const GOLD = "#c4a15a";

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
          color: joint ? GOLD : PURPLE,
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
      const band = ring(y, 0.055, 12, SLATE, 1.05, 2);
      dots.push(...band.dots);
      lines.push(band.line);
    }
    legs.forEach((angle) => {
      dots.push({
        x: Math.cos(angle) * radius,
        y,
        z: Math.sin(angle) * radius,
        color: SLATE,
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
    { y: 0.34, r: 0.28, color: SLATE },
    { y: 0.4, r: 0.55, color: PURPLE },
    { y: 0.46, r: 0.8, color: GOLD },
    { y: 0.52, r: 0.74, color: SLATE },
    { y: 0.6, r: 0.7, color: SLATE },
    { y: 0.66, r: 0.58, color: PURPLE },
    { y: 0.72, r: 0.36, color: GOLD },
    { y: 0.78, r: 0.2, color: SLATE },
    { y: 0.84, r: 0.07, color: SLATE },
  ];
  profile.forEach((level) => {
    const band = ring(level.y, level.r, 40, level.color, level.color === GOLD ? 1.45 : 1.15, 3);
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
      const band = ring(y, 0.025 * (1 - t * 0.6), 8, SLATE, 1, 4);
      dots.push(...band.dots);
      lines.push(band.line);
    }
    dots.push({ x: 0, y, z: 0, color: SLATE, size: 1.1, layer: 4 });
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

export function mountLamb(canvas, tip) {
  const ctx = canvas.getContext("2d");
  const model = buildNeedle();
  let problems = [];
  let frame = 0;
  let running = true;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let yaw = 0.62;
  let pitch = -0.08;
  let yawVelocity = 0;
  let pitchVelocity = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let raf = 0;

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
      ...project(skeletonPoint(index, time), width, height, yawNow, pitchNow),
    }));
  }

  function pose() {
    if (!dragging) {
      const coasting = Math.abs(yawVelocity) > 0.0002 || Math.abs(pitchVelocity) > 0.0002;
      if (coasting && !reduce) {
        yaw += yawVelocity;
        pitch = Math.min(0.65, Math.max(-0.65, pitch + pitchVelocity));
        yawVelocity *= 0.94;
        pitchVelocity *= 0.9;
        if (pitch <= -0.65 || pitch >= 0.65) pitchVelocity = 0;
      } else if (!reduce) {
        yaw += 0.004;
        yawVelocity = 0;
        pitchVelocity = 0;
      }
    }
    return { time: reduce ? 0 : frame / 60 };
  }

  function draw() {
    if (!running) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.width / ratio;
    const height = canvas.height / ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const { time } = pose();
    const nodes = nodesAt(width, height, time, yaw, pitch);

    model.lines.map((line) => {
      const points = line.points.map((point) => project(point, width, height, yaw, pitch));
      const z = points.reduce((sum, point) => sum + point.z, 0) / points.length;
      return { points, z };
    }).sort((a, b) => a.z - b.z).forEach((line) => {
      const fade = Math.max(0.18, Math.min(0.72, 0.34 + line.z * 0.28));
      ctx.beginPath();
      line.points.forEach((point, index) => (index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)));
      ctx.strokeStyle = "rgba(" + WIRE + ", " + fade + ")";
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    model.dots.map((dot) => ({ ...project(dot, width, height, yaw, pitch), color: dot.color, size: dot.size }))
      .sort((a, b) => a.z - b.z)
      .forEach((dot) => {
        ctx.globalAlpha = Math.max(0.35, Math.min(1, 0.55 + dot.z * 0.35));
        ctx.fillStyle = dot.color;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.size, 0, Math.PI * 2);
        ctx.fill();
      });
    ctx.globalAlpha = 1;

    const elevT = reduce ? 0.45 : (Math.sin(time * 0.55) + 1) / 2;
    const elev = project({ x: 0.05, y: -1.12 + elevT * 1.4, z: 0 }, width, height, yaw, pitch);
    ctx.save();
    ctx.shadowColor = "#e7c56a";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#f4de9a";
    ctx.beginPath();
    ctx.arc(elev.x, elev.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const tipPoint = project({ x: 0, y: 1.46, z: 0 }, width, height, yaw, pitch);
    ctx.save();
    ctx.shadowColor = "#e7c56a";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#f8e7b0";
    ctx.beginPath();
    ctx.arc(tipPoint.x, tipPoint.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    nodes.forEach((node) => {
      const color = STATUS_COLOR[node.problem.status] || STATUS_COLOR.Added;
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(node.x, node.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    frame += 1;
  }

  function loop() {
    if (!running) return;
    draw();
    const coasting = Math.abs(yawVelocity) > 0.0002 || Math.abs(pitchVelocity) > 0.0002;
    if (!reduce || dragging || coasting) raf = requestAnimationFrame(loop);
    else raf = 0;
  }

  function ensureLoop() {
    if (!raf) raf = requestAnimationFrame(loop);
  }

  function showTip(event) {
    if (!tip || dragging) {
      if (tip) tip.hidden = true;
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.width / ratio;
    const height = canvas.height / ratio;
    const hit = nodesAt(width, height, frame / 60, yaw, pitch).find((node) => Math.hypot(node.x - x, node.y - y) < 14);
    if (!hit) {
      tip.hidden = true;
      return;
    }
    tip.hidden = false;
    tip.textContent = "#" + hit.problem.number + " " + hit.problem.title + " · " + hit.problem.status;
    const parent = canvas.parentElement.getBoundingClientRect();
    tip.style.left = (event.clientX - parent.left) + "px";
    tip.style.top = (event.clientY - parent.top - 36) + "px";
  }

  function onDown(event) {
    if (event.button != null && event.button !== 0) return;
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    yawVelocity = 0;
    pitchVelocity = 0;
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add("is-grabbing");
    if (tip) tip.hidden = true;
    ensureLoop();
  }

  function onMove(event) {
    if (!dragging) {
      showTip(event);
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

  resize();
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onLeave);
  function onLeave() {
    if (!dragging && tip) tip.hidden = true;
  }
  window.addEventListener("resize", resize);
  ensureLoop();
  if (reduce) draw();
  return {
    setProblems(next) { problems = next; if (reduce && !raf) draw(); },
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
    },
  };
}
