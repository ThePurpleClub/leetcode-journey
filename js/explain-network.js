// Works out where every layer and arrow goes in the network picture.
export const NODE_W = 112;
export const NODE_H = 54;
const GAP = 16;
const BEND_W = 20;
const ROW = 104;
const PER_ROW = 3;
const round = (value) => Math.round(value * 10) / 10;

// `links` holds [from, to] pairs of positions. Repeated links are drawn once.
// Layers sit in rows, below the layers they read from. An arrow that skips a row gets its own
// slot in that row, so it never runs behind a layer.
export function layout(size, links) {
  const pairs = [...new Map(links.map((link) => [link.join(), link])).values()];

  // Turn the arrows that close a loop around, so that rows can be worked out for any network.
  const seen = Array(size).fill(0);
  const order = [];
  const flipped = new Set();
  const visit = (node) => {
    seen[node] = 1;
    for (const pair of pairs) {
      if (pair[0] !== node || pair[1] === node) continue;
      if (seen[pair[1]] === 1) flipped.add(pair);
      else if (!seen[pair[1]]) visit(pair[1]);
    }
    seen[node] = 2;
    order.unshift(node);
  };
  // Start from the layers that read from nothing, so a loop still reads from top to bottom.
  const reads = (node) => pairs.some(([from, to]) => to === node && from !== node);
  const last = Array.from({ length: size }, (_, i) => size - 1 - i);
  for (const node of [...last.filter((i) => !reads(i)), ...last.filter(reads).reverse()]) if (!seen[node]) visit(node);

  const down = pairs.filter(([from, to]) => from !== to)
    .map((pair) => ({ pair, ends: flipped.has(pair) ? [pair[1], pair[0]] : pair }));
  const rows = [];
  const rowOf = [];
  for (const node of order) {
    let row = Math.max(0, ...down.filter(({ ends }) => ends[1] === node).map(({ ends }) => rowOf[ends[0]] + 1));
    while (rows[row]?.length === PER_ROW) row += 1;
    (rows[row] ??= []).push({ node, x: 0, up: [], down: [] });
    rowOf[node] = row;
  }

  // One chain of slots per arrow: its first layer, a bend in each row it skips, its last layer.
  const slotOf = (node) => rows[rowOf[node]].find((slot) => slot.node === node);
  for (const link of down) {
    const [top, bottom] = link.ends;
    link.chain = [slotOf(top)];
    for (let row = rowOf[top] + 1; row < rowOf[bottom]; row += 1) {
      const bend = { node: -1, x: 0, up: [], down: [] };
      rows[row].push(bend);
      link.chain.push(bend);
    }
    link.chain.push(slotOf(bottom));
    link.chain.slice(1).forEach((slot, i) => {
      slot.up.push(link.chain[i]);
      link.chain[i].down.push(slot);
    });
  }

  const widthOf = (slot) => (slot.node < 0 ? BEND_W : NODE_W);
  const spread = (row) => {
    let x = -(row.reduce((sum, slot) => sum + widthOf(slot) + GAP, 0) - GAP) / 2;
    for (const slot of row) {
      slot.x = x + widthOf(slot) / 2;
      x += widthOf(slot) + GAP;
    }
  };
  const crossings = () => {
    let count = 0;
    for (const row of rows) {
      const lines = row.flatMap((slot) => slot.down.map((next) => [slot.x, next.x]));
      lines.forEach(([a, b], i) => lines.slice(i + 1).forEach(([c, d]) => { if ((a - c) * (b - d) < 0) count += 1; }));
    }
    return count;
  };
  rows.forEach((row) => row.sort((a, b) => (a.node < 0) - (b.node < 0) || a.node - b.node));
  rows.forEach(spread);

  // Sort each row by where its arrows come from, and keep the order with the fewest crossings.
  let best = rows.map((row) => [...row]);
  let fewest = crossings();
  for (let pass = 0; pass < 8 && fewest; pass += 1) {
    const side = pass % 2 ? "down" : "up";
    for (const row of pass % 2 ? [...rows].reverse() : rows) {
      const pull = new Map(row.map((slot) => [slot, slot[side].length
        ? slot[side].reduce((sum, next) => sum + next.x, 0) / slot[side].length : slot.x]));
      row.sort((a, b) => pull.get(a) - pull.get(b));
      spread(row);
    }
    if (crossings() < fewest) {
      fewest = crossings();
      best = rows.map((row) => [...row]);
    }
  }
  best.forEach(spread);

  // Arrows that share a side of a layer spread out along it.
  const port = (slot, side, link) => {
    if (slot.node < 0) return slot.x;
    const at = (other) => other.chain[side === "down" ? 1 : other.chain.length - 2].x;
    const sharing = down.filter(({ chain }) => (side === "down" ? chain[0] : chain[chain.length - 1]) === slot)
      .sort((a, b) => at(a) - at(b));
    const step = Math.min(24, (NODE_W - 36) / Math.max(1, sharing.length - 1));
    return slot.x + (sharing.indexOf(link) - (sharing.length - 1) / 2) * step;
  };

  const at = [];
  best.forEach((row, r) => row.forEach((slot) => { if (slot.node >= 0) at[slot.node] = [round(slot.x), r * ROW]; }));
  const edges = down.map((link) => {
    const { chain, pair } = link;
    const first = rowOf[link.ends[0]];
    const points = [];
    chain.forEach((slot, i) => {
      const y = (first + i) * ROW;
      if (i) points.push([port(slot, "up", link), y - NODE_H / 2]);
      if (i < chain.length - 1) points.push([port(slot, "down", link), y + NODE_H / 2]);
    });
    if (flipped.has(pair)) points.reverse();
    const heading = flipped.has(pair) ? -1 : 1;
    points[points.length - 1][1] -= heading * 9;  // room for the arrowhead
    let d = `M${round(points[0][0])} ${points[0][1]}`;
    for (let i = 1; i < points.length; i += 1) {
      const [x, y] = points[i];
      const [fromX, fromY] = points[i - 1];
      const middle = (y + fromY) / 2;
      d += i % 2 ? `C${round(fromX)} ${middle} ${round(x)} ${middle} ${round(x)} ${y}` : `L${round(x)} ${y}`;
    }
    return { from: pair[0], to: pair[1], d };
  });

  // A layer that reads from itself gets a small arrow over its top right corner.
  let extra = 0;
  for (const [from, to] of pairs) {
    if (from !== to) continue;
    const [x, y] = at[from];
    const right = x + NODE_W / 2;
    const top = y - NODE_H / 2;
    edges.push({ from, to, d: `M${right} ${y + 8}C${right + 34} ${y + 8} ${right + 14} ${top - 34} ${right - 18} ${top - 9}` });
    extra = 24;
  }

  const half = Math.max(...best.flat().map((slot) => Math.abs(slot.x) + widthOf(slot) / 2)) + 5 + extra;
  const top = -NODE_H / 2 - 5 - extra;
  return { at, edges, box: [-half, top, 2 * half, (rows.length - 1) * ROW + NODE_H / 2 + 5 - top] };
}
