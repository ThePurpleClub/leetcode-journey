const STATUS_COLOR = {
  Solved: "#1f8f55",
  Added: "#6d2c7f",
  Attempted: "#c4841a",
  Revisit: "#8a4ea8",
};

function woolDots() {
  const dots = [];
  const rings = 14;
  const segments = 28;
  for (let ring = 0; ring < rings; ring += 1) {
    const v = ring / (rings - 1);
    const y = Math.cos(v * Math.PI);
    const span = Math.sin(v * Math.PI);
    for (let seg = 0; seg < segments; seg += 1) {
      const u = (seg / segments) * Math.PI * 2;
      const nx = Math.cos(u) * span;
      const nz = Math.sin(u) * span;
      const fluff = 1 + 0.07 * Math.sin(u * 5 + ring) * Math.cos(ring * 1.7);
      const x = nx * 1.05 * fluff;
      const yy = 0.35 + y * 0.92 * fluff;
      const z = nz * 0.92 * fluff;
      const inFace = (x * x) / 0.42 + ((yy - 0.28) * (yy - 0.28)) / 0.34 < 1 && z > 0.15;
      if (inFace) continue;
      const rim = Math.abs(nx) > 0.72 || nz < -0.05;
      dots.push({
        x, y: yy, z,
        color: rim ? "#4e465c" : (nz > 0.2 ? "#fbf8ff" : "#ddd2ea"),
        size: rim ? 2.8 : 2.2,
        layer: 0,
      });
    }
  }
  for (let i = 0; i < 70; i += 1) {
    const a = (i / 70) * Math.PI * 2;
    const r = 0.18 + (i % 5) * 0.025;
    dots.push({
      x: Math.cos(a) * r * 0.8,
      y: 1.22 + Math.sin(a) * r,
      z: 0.12 + (i % 3) * 0.04,
      color: i % 4 === 0 ? "#7b7288" : "#f7f4fb",
      size: 2,
      layer: 1,
    });
  }
  return dots;
}

function woolWires() {
  const lines = [];
  [0.35, 0.72].forEach((v) => {
    const y = Math.cos(v * Math.PI);
    const span = Math.sin(v * Math.PI);
    const points = [];
    for (let step = 0; step <= 36; step += 1) {
      const u = (step / 36) * Math.PI * 2;
      const x = Math.cos(u) * span * 1.05;
      const yy = 0.35 + y * 0.92;
      const z = Math.sin(u) * span * 0.92;
      const inFace = (x * x) / 0.5 + ((yy - 0.28) * (yy - 0.28)) / 0.4 < 1 && z > 0.1;
      if (inFace) {
        if (points.length > 2) lines.push({ points: points.splice(0), color: "rgba(92, 82, 112, 0.55)", layer: 0 });
        continue;
      }
      points.push({ x, y: yy, z });
    }
    if (points.length > 2) lines.push({ points, color: "rgba(92, 82, 112, 0.55)", layer: 0 });
  });
  return lines;
}

function faceDots() {
  const dots = [];
  for (let row = 0; row < 16; row += 1) {
    for (let col = 0; col < 18; col += 1) {
      const x = (col / 17 - 0.5) * 1.15;
      const y = 0.66 - (row / 15) * 0.86;
      const nx = x / 0.56;
      const ny = (y - 0.24) / 0.42;
      if (nx * nx + ny * ny > 1) continue;
      dots.push({ x, y, z: 0.78, color: "#2e2a3a", size: 3.3, layer: 4 });
    }
  }
  return dots;
}

function ear(side) {
  const dots = [];
  const outline = [];
  for (let t = 0; t <= 12; t += 1) {
    const p = t / 12;
    const x = side * (0.95 + p * 0.42);
    const y = 0.34 + p * 0.16;
    const half = (1 - p) * 0.28;
    outline.push({ x, y: y + (t === 0 ? 0 : half * (t < 7 ? 1 : -1)), z: 0.05 });
    for (let k = -1; k <= 1; k += 1) {
      dots.push({ x, y: y + k * half * 0.55, z: 0.08, color: "#2a2633", size: 2.3, layer: 2 });
    }
  }
  const tip = { x: side * 1.38, y: 0.55, z: 0.02 };
  const baseTop = { x: side * 0.92, y: 0.58, z: 0.08 };
  const baseBot = { x: side * 0.92, y: 0.12, z: 0.08 };
  return { dots, lines: [{ points: [baseTop, tip, baseBot, baseTop], color: "rgba(24, 20, 32, 0.95)", layer: 2 }] };
}

function horn(side) {
  const spine = [];
  const dots = [];
  for (let i = 0; i <= 14; i += 1) {
    const t = i / 14;
    const x = side * (0.16 + t * 0.32 + Math.sin(t * Math.PI) * 0.06);
    const y = 1.05 + Math.sin(t * Math.PI) * 0.34;
    const z = 0.28 - t * 0.2;
    spine.push({ x, y, z });
    dots.push({ x, y, z, color: "#7a2840", size: 2.4 - t, layer: 3 });
    dots.push({ x: x + side * 0.04, y: y + 0.03, z, color: "#9a3a52", size: 1.6, layer: 3 });
  }
  return { dots, lines: [{ points: spine, color: "rgba(90, 24, 40, 0.95)", layer: 3 }] };
}

function cape() {
  const dots = [];
  const hem = [];
  for (let row = 0; row <= 7; row += 1) {
    const t = row / 7;
    const y = 0.02 - t * 0.78;
    const spread = 0.5 + t * 1.05;
    for (let col = 0; col <= 16; col += 1) {
      const u = col / 16;
      const x = (u - 0.5) * 2 * spread;
      if (Math.abs(x) < 0.18 && t < 0.4) continue;
      const z = 0.05 - t * 0.35 + Math.cos((u - 0.5) * Math.PI) * 0.12;
      dots.push({ x, y, z, color: t < 0.2 ? "#9a3040" : "#d24b5a", size: 2.2, layer: 1 });
      if (row === 7) hem.push({ x, y, z });
    }
  }
  return { dots, lines: [{ points: hem, color: "rgba(110, 30, 44, 0.8)", layer: 1 }] };
}

function bellDots() {
  const dots = [];
  const ring = [];
  for (let i = 0; i < 40; i += 1) {
    const a = (i / 40) * Math.PI * 2;
    const r = 0.13 * Math.sqrt((i * 7) % 10 / 10);
    dots.push({
      x: Math.cos(a) * r,
      y: -0.18 + Math.sin(a) * r * 0.9,
      z: 0.9,
      color: "#f2c94c",
      size: 2.2,
      layer: 6,
    });
  }
  for (let step = 0; step <= 20; step += 1) {
    const a = (step / 20) * Math.PI * 2;
    ring.push({ x: Math.cos(a) * 0.15, y: -0.18 + Math.sin(a) * 0.13, z: 0.9 });
  }
  return { dots, lines: [{ points: ring, color: "rgba(122, 84, 16, 0.85)", layer: 6 }] };
}

function buildLamb() {
  const dots = [...woolDots(), ...faceDots()];
  const lines = [...woolWires()];
  [ear(-1), ear(1), horn(-1), horn(1), cape(), bellDots()].forEach((part) => {
    dots.push(...part.dots);
    lines.push(...part.lines);
  });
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
  const model = buildLamb();
  let problems = [];
  let frame = 0;
  let running = true;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let yaw = 0.12;
  let pitch = -0.04;
  let targetYaw = 0.12;
  let targetPitch = -0.04;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
  }

  function project(point, width, height, yawNow, pitchNow, bob) {
    const spun = rotate(point, yawNow, pitchNow);
    const depth = 3.6 - spun.z;
    const scale = Math.min(width, height) * 0.64 / depth;
    return {
      x: width * 0.5 + spun.x * scale,
      y: height * 0.5 - (spun.y + bob) * scale,
      z: spun.z,
    };
  }

  function nodesAt(width, height, time, yawNow, pitchNow, bob) {
    return problems.map((problem, index) => {
      const angle = (reduce ? 0.6 : time * 0.32) + index * (Math.PI * 2 / Math.max(1, problems.length));
      const orbit = 2.55 + (index % 2) * 0.22;
      return {
        problem,
        ...project({
          x: Math.cos(angle) * orbit,
          y: 0.25 + Math.sin(angle * 2) * 0.28,
          z: Math.sin(angle) * 0.42,
        }, width, height, yawNow, pitchNow, bob),
      };
    });
  }

  function pose() {
    const time = reduce ? 0 : frame / 60;
    const idleYaw = reduce ? 0 : Math.sin(time * 0.5) * 0.16;
    const idlePitch = reduce ? 0 : Math.cos(time * 0.35) * 0.035;
    yaw += ((targetYaw + idleYaw) - yaw) * 0.08;
    pitch += ((targetPitch + idlePitch) - pitch) * 0.08;
    return { time, bob: reduce ? 0 : Math.sin(time * 1.35) * 0.04 };
  }

  function draw() {
    if (!running) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.width / ratio;
    const height = canvas.height / ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const { time, bob } = pose();
    const nodes = nodesAt(width, height, time, yaw, pitch, bob);

    if (nodes.length > 1) {
      ctx.beginPath();
      ctx.strokeStyle = "rgba(109, 44, 127, 0.2)";
      nodes.forEach((node, index) => (index ? ctx.lineTo(node.x, node.y) : ctx.moveTo(node.x, node.y)));
      ctx.closePath();
      ctx.stroke();
    }

    const wires = model.lines.map((line) => ({
      color: line.color,
      z: line.points.reduce((sum, point) => sum + rotate(point, yaw, pitch).z, 0) / line.points.length,
      points: line.points.map((point) => project(point, width, height, yaw, pitch, bob)),
    })).sort((a, b) => a.z - b.z);
    wires.forEach((line) => {
      ctx.beginPath();
      line.points.forEach((point, index) => (index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)));
      ctx.strokeStyle = line.color;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    });

    model.dots.map((dot) => ({ ...project(dot, width, height, yaw, pitch, bob), color: dot.color, size: dot.size, layer: dot.layer }))
      .sort((a, b) => a.layer - b.layer || a.z - b.z)
      .forEach((dot) => {
        ctx.fillStyle = dot.color;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.size, 0, Math.PI * 2);
        ctx.fill();
      });

    drawExpression(width, height, bob);
    nodes.forEach(drawNode);
    frame += 1;
    if (!reduce) requestAnimationFrame(draw);
  }

  function drawExpression(width, height, bob) {
    const face = project({ x: 0, y: 0.24, z: 0.86 }, width, height, yaw, pitch, bob);
    const faceEdge = project({ x: 0.52, y: 0.24, z: 0.86 }, width, height, yaw, pitch, bob);
    const rx = Math.abs(faceEdge.x - face.x);
    ctx.fillStyle = "#3a3548";
    ctx.beginPath();
    ctx.ellipse(face.x, face.y, rx, rx * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
    const capeL = project({ x: -1.15, y: -0.55, z: 0.1 }, width, height, yaw, pitch, bob);
    const capeR = project({ x: 1.15, y: -0.55, z: 0.1 }, width, height, yaw, pitch, bob);
    const neck = project({ x: 0, y: 0.02, z: 0.4 }, width, height, yaw, pitch, bob);
    ctx.fillStyle = "rgba(196, 69, 85, 0.94)";
    ctx.beginPath();
    ctx.moveTo(neck.x - 34, neck.y + 6);
    ctx.quadraticCurveTo(capeL.x * 0.7 + neck.x * 0.3, neck.y + 18, capeL.x, capeL.y);
    ctx.quadraticCurveTo(neck.x, capeL.y + 18, capeR.x, capeR.y);
    ctx.quadraticCurveTo(capeR.x * 0.7 + neck.x * 0.3, neck.y + 18, neck.x + 34, neck.y + 6);
    ctx.closePath();
    ctx.fill();
    const bell = project({ x: 0, y: -0.18, z: 0.95 }, width, height, yaw, pitch, bob);
    ctx.fillStyle = "#f0c84a";
    ctx.beginPath();
    ctx.arc(bell.x, bell.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#8a6412";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    [-1, 1].forEach((side) => {
      const center = project({ x: side * 0.22, y: 0.38, z: 0.98 }, width, height, yaw, pitch, bob);
      ctx.fillStyle = "#f4f6fb";
      ctx.beginPath();
      ctx.ellipse(center.x, center.y, 18, 9, side * -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#241f2e";
      ctx.stroke();
      ctx.fillStyle = "#1a1622";
      ctx.beginPath();
      ctx.ellipse(center.x - side * 3, center.y + 1, 3.4, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#241f2e";
      ctx.moveTo(center.x - side * 16, center.y - 14);
      ctx.quadraticCurveTo(center.x, center.y - 18, center.x + side * 14, center.y - 9);
      ctx.stroke();
    });
    const mouth = project({ x: 0.04, y: 0.02, z: 1 }, width, height, yaw, pitch, bob);
    ctx.beginPath();
    ctx.strokeStyle = "#ece8f4";
    ctx.lineWidth = 1.8;
    ctx.moveTo(mouth.x - 12, mouth.y);
    ctx.quadraticCurveTo(mouth.x + 4, mouth.y + 6, mouth.x + 14, mouth.y - 1);
    ctx.stroke();
    const slot = project({ x: 0, y: -0.18, z: 1.05 }, width, height, yaw, pitch, bob);
    ctx.fillStyle = "#2c2416";
    ctx.beginPath();
    ctx.ellipse(slot.x, slot.y, 3.4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawNode(node) {
    const color = STATUS_COLOR[node.problem.status] || STATUS_COLOR.Added;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(node.x, node.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(node.x, node.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function pointer(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    targetYaw = ((x / rect.width) - 0.5) * 0.7;
    targetPitch = ((y / rect.height) - 0.5) * 0.32;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.width / ratio;
    const height = canvas.height / ratio;
    const { time, bob } = pose();
    const hit = nodesAt(width, height, time, yaw, pitch, bob).find((node) => Math.hypot(node.x - x, node.y - y) < 16);
    if (!tip) return;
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

  resize();
  canvas.addEventListener("pointermove", pointer);
  canvas.addEventListener("pointerleave", () => {
    targetYaw = 0.12;
    targetPitch = -0.04;
    if (tip) tip.hidden = true;
  });
  window.addEventListener("resize", resize);
  draw();
  if (reduce) requestAnimationFrame(draw);
  return {
    setProblems(next) { problems = next; if (reduce) draw(); },
    destroy() { running = false; canvas.removeEventListener("pointermove", pointer); window.removeEventListener("resize", resize); },
  };
}
