import { svg } from "./explain-player.js";

const RADIUS = 25;
const ROW_Y = 115;
const ROW_GAP = 130;
const round = (value) => Math.round(value * 10) / 10;
const byId = (id) => document.getElementById(id);

// Works out where every node, arrow, and label goes.
// `order` lists the nodes in the order the arrows visit them. The first `lead` of them come before
// the loop and sit in a line. The rest form the loop and sit in a ring.
// A long line starts on a row above, so the picture stays readable on a phone.
export function layout(order, lead) {
  const ring = order.length - lead;
  const ringRadius = ring < 2 ? 0 : Math.max(80, ring * 13);
  const above = lead > 4 ? Math.floor(lead / 2) : 0;
  const gap = lead - above > 3 ? 80 : 105;
  const loopX = 55 + (lead - above) * gap;
  const centerX = loopX + ringRadius;
  const at = {};      // node: [x, y]
  const labels = {};  // node: offsets of the slow and fast labels
  const alone = {};   // node: offset when only one of them is here

  order.forEach((node, i) => {
    if (i < above) {
      at[node] = [45 + (above - 1 - i) * gap, ROW_Y - ROW_GAP];
      labels[node] = [[0, -45], [i === above - 1 ? 42 : 0, 45]];
      return;
    }
    if (i < lead) {
      at[node] = [45 + (i - above) * gap, ROW_Y];
      labels[node] = [[above && i === above ? 42 : 0, -45], [0, 45]];
      return;
    }
    const angle = Math.PI + ((i - lead) * 2 * Math.PI) / ring;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    at[node] = [round(centerX + ringRadius * cos), round(ROW_Y + ringRadius * sin)];
    if (ring === 1) {
      labels[node] = [[0, -45], [0, 45]];
    } else if (Math.abs(sin) < 0.3) {
      const side = cos > 0 ? 28 : ring > 4 ? -34 : -28;
      labels[node] = [[side, -45], [side, 45]];
    } else {
      const outside = sin < 0 ? -42 : 42;
      const lean = Math.round(cos * 65);
      labels[node] = [[lean - 31, outside], [lean + 31, outside]];
      alone[node] = [Math.round(cos * 26), outside];
    }
  });

  // One arrow per node, in the same order. In a list with no loop, the last node has none.
  const edges = [];
  for (let i = 0; i < lead && i + 1 < order.length; i += 1) {
    const [x, y] = at[order[i]];
    const nextX = at[order[i + 1]][0];
    if (i === above - 1) edges.push(`M${x} ${y + 26}V${ROW_Y - 28}`);
    else if (i < above) edges.push(`M${x - 26} ${y}H${nextX + 28}`);
    else edges.push(`M${x + 26} ${y}H${nextX - 28}`);
  }
  if (ring === 1) {
    edges.push(`M${loopX + 19} ${ROW_Y - 18}C${loopX + 80} ${ROW_Y - 62} ${loopX + 80} ${ROW_Y + 62} ${loopX + 21} ${ROW_Y + 20}`);
  }
  for (let i = 0; ring > 1 && i < ring; i += 1) {
    const turn = (2 * Math.PI) / ring;
    const trim = 2 * Math.asin(13.5 / ringRadius);
    const point = (angle) => `${round(centerX + ringRadius * Math.cos(angle))} ${round(ROW_Y + ringRadius * Math.sin(angle))}`;
    const from = point(Math.PI + i * turn + trim);
    const to = point(Math.PI + (i + 1) * turn - trim * 1.08);
    edges.push(`M${from}A${ringRadius} ${ringRadius} 0 0 1 ${to}`);
  }

  const xs = [];
  const ys = [];
  order.forEach((node) => {
    const [x, y] = at[node];
    xs.push(x - 30, x + 30);
    ys.push(y - 30, y + 30);
    labels[node].forEach(([dx, dy]) => {
      xs.push(x + dx - 33, x + dx + 33);
      ys.push(y + dy - 18, y + dy + 18);
    });
  });
  if (ring === 1) xs.push(loopX + 74);
  if (ring > 1) {
    xs.push(centerX + ringRadius + 4);
    ys.push(ROW_Y - ringRadius - 4, ROW_Y + ringRadius + 4);
  }
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { at, labels, alone, edges, box: [left, top, Math.max(...xs) - left, Math.max(...ys) - top] };
}

// Draws the graph into #graph and returns what a page needs to update it at each step.
// `text(node)` is what the node shows. `nullNode` is drawn as a dashed box.
export function drawGraph({ order, lead, text, label, nullNode = null }) {
  const plan = layout(order, lead);
  const graph = byId("graph");
  graph.setAttribute("viewBox", plan.box.join(" "));
  graph.setAttribute("aria-label", label);
  graph.style.maxWidth = Math.round(plan.box[2] * 0.95) + "px";

  const edges = plan.edges.map((d) => svg("path", { class: "edge", d }));
  const nodes = order.map((node) => {
    const [x, y] = plan.at[node];
    const words = String(text(node));
    const shape = node === nullNode
      ? svg("rect", { x: x - RADIUS, y: y - RADIUS, width: 2 * RADIUS, height: 2 * RADIUS, rx: 8 })
      : svg("circle", { cx: x, cy: y, r: RADIUS });
    const size = words.length > 3 ? " is-long" : "";
    return svg("g", { class: (node === nullNode ? "node is-null" : "node") + size }, [
      shape,
      svg("text", { x, y: y + (size ? 5 : 7) }, [words]),
    ]);
  });
  byId("scene").replaceChildren(...edges, ...nodes);

  // `which` is 0 for a label that goes above the node and 1 for one that goes below.
  function place(id, node, which, { apart = false, visible = true } = {}) {
    const [x, y] = plan.at[node];
    const [dx, dy] = (apart && plan.alone[node]) || plan.labels[node][which];
    byId(id).style.transform = `translate(${x + dx}px, ${y + dy}px)`;
    byId(id).style.opacity = visible ? 1 : 0;
  }

  return {
    place,
    placeRunners(slow, fast, visible = true) {
      place("slow", slow, 0, { apart: slow !== fast, visible });
      place("fast", fast, 1, { apart: slow !== fast, visible });
    },
    markEdges(path, mover) {
      edges.forEach((edge, i) => {
        edge.classList.toggle("is-slow", mover === "slow" && path.includes(order[i]));
        edge.classList.toggle("is-fast", mover === "fast" && path.includes(order[i]));
      });
    },
    markAnswer(answer) {
      nodes.forEach((node, i) => node.classList.toggle("is-answer", order[i] === answer));
    },
  };
}
