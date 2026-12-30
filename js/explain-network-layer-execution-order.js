import { mountPlayer, svg } from "./explain-player.js";
import { joinWords, mountInput, problem, shorten } from "./explain-input.js";
import { layout, NODE_H, NODE_W } from "./explain-network.js";

const EXAMPLE = {
  layers: "head_b, head_a, embed, merge, norm",
  links: "embed > head_a, embed > head_b, head_a > merge, head_b > merge",
};
const LOOP = {
  layers: "encoder, decoder, proj",
  links: "encoder > decoder, decoder > proj, proj > decoder",
};
const MOST_LAYERS = 6;
const MOST_LINKS = 10;
const MOST_LETTERS = 10;
const byId = (id) => document.getElementById(id);
const keyOf = (from, to) => from + ">" + to;

// Runs the Java solution and records one step per link read and layer run.
// `lines` are the 1-based lines of the solution shown on the page.
function buildSteps({ layers, links }) {
  const graph = layers.map(() => new Set());
  const dependencies = layers.map(() => 0);
  const pq = [];
  const result = [];
  const read = [];  // links the code has read so far
  const used = [];  // links it has counted off again
  const steps = [];
  const add = (lines, text, { here = -1, link = "", row = -1, item = -1 } = {}) => steps.push({
    lines, text, here, link, row, item, ms: 2600,
    graph: graph.map((set) => [...set].sort((a, b) => a - b)),
    dependencies: [...dependencies], pq: [...pq], result: [...result], read: [...read], used: [...used],
    values: [`dependencies = [${dependencies.join(", ")}]`],
  });
  const offer = (i) => {
    pq.push(i);
    pq.sort((a, b) => a - b);
  };

  add([3, 4, 5, 6, 8, 9, 10], "Give each layer its position in the list, an empty set in graph, and a count of 0.");
  for (const [from, to] of links) {
    const link = keyOf(from, to);
    if (graph[from].has(to)) {
      add([14, 15, 18], `${layers[from]} to ${layers[to]} was already read, so graph and the count stay the same.`, { link, row: from, item: to });
      continue;
    }
    graph[from].add(to);
    dependencies[to] += 1;
    read.push(link);
    add([14, 15, 18, 19], from === to
      ? `${layers[to]} reads from itself, so its position, ${to}, goes into its own set in graph. It waits for ${dependencies[to]} now.`
      : `${layers[to]} reads from ${layers[from]}, so its position, ${to}, goes into ${layers[from]}'s set in graph. ${layers[to]} waits for ${dependencies[to]} now.`, { link, row: from, item: to });
  }

  layers.forEach((name, i) => {
    if (dependencies[i]) return;
    offer(i);
    add([26, 27, 28], `${name} waits for nothing, so it is ready. Put its position, ${i}, in the queue.`, { here: i });
  });
  if (!pq.length) add([26, 27], "Every layer is waiting for another one, so the queue stays empty.");

  while (pq.length) {
    const others = pq.length > 1;
    const now = pq.shift();
    result.push(now);
    const empty = graph[now].size === 0;
    add(empty ? [34, 35, 36, 38] : [34, 35, 36], (others
      ? `${layers[now]} has the smallest position in the queue, so it was added first. Run it.`
      : `${layers[now]} is the only layer in the queue. Run it.`)
      + (empty ? " Its set in graph is empty, so no other layer was waiting for it." : ""), { here: now, row: now });
    for (const next of [...graph[now]].sort((a, b) => a - b)) {
      dependencies[next] -= 1;
      used.push(keyOf(now, next));
      const ready = dependencies[next] === 0;
      if (ready) offer(next);
      add(ready ? [38, 39, 41, 42] : [38, 39, 41], ready
        ? `${layers[now]}'s set in graph has ${next}, which is ${layers[next]}. Its count drops to 0, so it is ready and joins the queue.`
        : `${layers[now]}'s set in graph has ${next}, which is ${layers[next]}. Its count drops to ${dependencies[next]}, so it still has to wait.`, { link: keyOf(now, next), row: now, item: next });
    }
  }

  if (result.length < layers.length) {
    const count = result.length;
    add([48, 49], `The queue is empty, but only ${count} of ${layers.length} layers ran. The rest are stuck because of a loop, so return an empty list.`);
    // The Java returns a new empty list here, not `result`, so the picture crosses `result` out.
    Object.assign(steps[steps.length - 1], { dropped: true });
    steps[steps.length - 1].values.push("returns []");
  } else {
    add([48, 52], "Every layer ran after all of its inputs. Return the result.");
  }
  return steps;
}

// Reads "a > b, c > d", and also the [["a","b"],["c","d"]] form that FastPrep uses.
const clean = (text) => text.replace(/^\s*[a-z]+\s*=/i, "").replace(/["'[\]]/g, " ");
const splitNames = (text) => clean(text).split(/[\s,;]+/).filter(Boolean);
function splitLinks(text) {
  if (!/>|→/.test(text)) {
    const names = splitNames(text);
    return Array.from({ length: Math.ceil(names.length / 2) }, (_, i) => names.slice(2 * i, 2 * i + 2));
  }
  return clean(text).split(/[,;\n]/).filter((part) => part.trim())
    .map((part) => part.split(/\s*(?:[-=]*>|→)\s*/).map((name) => name.trim()));
}

function check(entry) {
  const layers = splitNames(entry.layers);
  if (!layers.length) return problem("Add at least one layer.", "For example: input, relu, add.");
  const odd = layers.find((name) => !/^[a-z0-9_]+$/.test(name));
  if (odd) return problem(`"${shorten(odd)}" can't be a layer name.`, "Use lowercase letters, digits and underscores.");
  const long = layers.find((name) => name.length > MOST_LETTERS);
  if (long) return problem(`"${shorten(long)}" won't fit the picture.`, `Use up to ${MOST_LETTERS} characters.`);
  const twice = layers.find((name, i) => layers.indexOf(name) !== i);
  if (twice) return problem(`"${twice}" is listed twice.`, "Give each layer its own name.");
  if (layers.length > MOST_LAYERS) return problem(`That is ${layers.length} layers.`, `The picture fits up to ${MOST_LAYERS}.`);

  const links = [];
  for (const pair of splitLinks(entry.links)) {
    if (pair.length !== 2 || !pair[0] || !pair[1]) {
      return problem("Each link needs two layers.", `Write it like ${layers[0]} > ${layers[1] ?? layers[0]}, with commas between links.`);
    }
    const missing = pair.find((name) => !layers.includes(name));
    if (missing) return problem(`"${shorten(missing)}" isn't in your layers.`, `Add it to the list, or use ${joinWords(layers)}.`);
    links.push(pair.map((name) => layers.indexOf(name)));
  }
  if (links.length > MOST_LINKS) return problem(`That is ${links.length} links.`, `The picture fits up to ${MOST_LINKS}.`);
  return { input: { layers, links } };
}

// The names are in a sensible running order. Links only go forward, so there is never a loop.
function random() {
  const chosen = ["input", "embed", "conv", "norm", "attn", "relu", "pool", "linear", "add", "softmax"]
    .map((name, i) => [name, i, Math.random()])
    .sort((a, b) => a[2] - b[2])
    .slice(0, 4 + Math.floor(Math.random() * 3));
  const shown = chosen.map(([name]) => name);
  const ordered = [...chosen].sort((a, b) => a[1] - b[1]).map(([name]) => name);
  const links = [];
  ordered.forEach((to, i) => {
    if (!i) return;
    const first = Math.floor(Math.random() * i);
    if (Math.random() < 0.9) links.push(`${ordered[first]} > ${to}`);
    const second = Math.floor(Math.random() * i);
    if (second !== first && Math.random() < 0.4) links.push(`${ordered[second]} > ${to}`);
  });
  return { layers: shown.join(", "), links: links.join(", ") };
}

let layers = [];
let nodes = [];
let edges = new Map();

function chip(i) {
  const item = document.createElement("li");
  const position = document.createElement("small");
  position.textContent = i;
  item.append(position, layers[i]);
  return item;
}

function setScene(input) {
  layers = input.layers;
  const plan = layout(layers.length, input.links);
  const picture = byId("network");
  picture.setAttribute("viewBox", plan.box.join(" "));
  picture.style.maxWidth = Math.round(plan.box[2] * 1.1) + "px";

  edges = new Map(plan.edges.map(({ from, to, d }) => [keyOf(from, to), svg("path", { class: "link", d })]));
  nodes = layers.map((name, i) => {
    const [x, y] = plan.at[i];
    const count = svg("text", { class: "count-text", x, y: y + 17 });
    const group = svg("g", {}, [
      svg("rect", { x: x - NODE_W / 2, y: y - NODE_H / 2, width: NODE_W, height: NODE_H, rx: 12 }),
      svg("text", { class: "position", x: x - NODE_W / 2 + 12, y: y - NODE_H / 2 + 16 }, [String(i)]),
      svg("text", { class: "name", x, y: y - 1 }, [name]),
      count,
    ]);
    return { group, count };
  });
  byId("scene").replaceChildren(...edges.values(), ...nodes.map((node) => node.group));

  const same = JSON.stringify(input) === JSON.stringify(check(EXAMPLE).input);
  byId("example").textContent = `${same ? "Example" : "Your network"}: ${layers.length} ${layers.length === 1 ? "layer" : "layers"}. The small number is each layer's position in the list. An arrow points to the layer that has to wait.`;
  return buildSteps(input);
}

function draw(step) {
  nodes.forEach(({ group, count }, i) => {
    const done = step.result.includes(i);
    const ready = step.pq.includes(i);
    group.setAttribute("class", "layer"
      + (done ? " is-done" : ready ? " is-ready" : "")
      + (step.here === i ? " is-here" : ""));
    count.textContent = done ? "done" : ready ? "ready" : "waits for " + step.dependencies[i];
  });
  edges.forEach((edge, key) => {
    const state = key === step.link ? " is-now" : step.used.includes(key) ? " is-used" : step.read.includes(key) ? " is-read" : "";
    edge.setAttribute("class", "link" + state);
  });
  byId("graph-sets").replaceChildren(...step.graph.map((set, i) => {
    const row = chip(i);
    row.classList.toggle("is-on", i === step.row);
    const numbers = document.createElement("span");
    numbers.append("{");
    set.forEach((number, at) => {
      const item = document.createElement("b");
      item.textContent = number;
      item.classList.toggle("is-on", i === step.row && number === step.item);
      numbers.append(at ? ", " : "", item);
    });
    numbers.append("}");
    row.append(numbers);
    return row;
  }));
  byId("queue").replaceChildren(...step.pq.map(chip));
  byId("result").replaceChildren(...layers.map((_, i) => {
    if (i < step.result.length) return chip(step.result[i]);
    const blank = document.createElement("li");
    blank.className = "is-blank";
    blank.setAttribute("aria-hidden", "true");
    return blank;
  }));
  byId("result").classList.toggle("is-dropped", Boolean(step.dropped));
}

const showSteps = mountPlayer(setScene(check(EXAMPLE).input), draw);
const load = mountInput({
  example: EXAMPLE,
  random,
  check,
  read: () => ({ layers: byId("own-layers").value, links: byId("own-links").value }),
  write: (entry) => {
    byId("own-layers").value = entry.layers;
    byId("own-links").value = entry.links;
  },
  run: (input, play) => {
    showSteps(setScene(input), play);
    // The box sits below the picture, so bring the picture back into view.
    if (play) byId("watch-title").scrollIntoView({ block: "nearest" });
  },
});
byId("own-loop").addEventListener("click", () => load(LOOP, true));
