import { mountPlayer } from "./explain-player.js";
import { drawGraph } from "./explain-graph.js";
import { mountInput, problem, shorten, splitList } from "./explain-input.js";

// Shared by the two linked list pages, #141 and #142.
// A list is { vals, pos }: the last node points back to position `pos`, or to null when pos is -1.
const MOST = 8;
const EXAMPLE = { text: "1, 2, 3, 4, 5, 6", pos: 2 };
const byId = (id) => document.getElementById(id);

// Names a node by its number. If two nodes hold the same number, it also says which position.
const namer = (vals) => (i) => {
  if (i === null) return "null";
  const shared = vals.indexOf(vals[i]) !== vals.lastIndexOf(vals[i]);
  return `node ${vals[i]}${shared ? ` (position ${i})` : ""}`;
};

// What buildSteps() needs to walk a list. Nodes are positions, and null is the end.
export function walker({ vals, pos }) {
  const name = namer(vals);
  return {
    head: vals.length ? 0 : null,
    tail: vals.length - 1,
    next: (i) => (i < vals.length - 1 ? i + 1 : pos >= 0 ? pos : null),
    name,
    value: (i) => (i === null ? "null" : vals[i]),
    where: (i) => (i === null ? "null" : "on " + name(i).replace("node ", "")),
  };
}

function readVals(text) {
  if (/^\s*([a-z]+\s*=)?\s*\[\s*\]\s*;?\s*$/i.test(text)) return { vals: [] };
  const parts = splitList(text);
  if (!parts.length) return problem("There are no numbers yet.", "Type a few, like 1, 2, 3, or type [] for an empty list.");
  const odd = parts.find((part) => !/^-?\d+$/.test(part));
  if (odd) return problem(`"${shorten(odd)}" is not a whole number.`, "Use only whole numbers with commas between them.");
  if (parts.length > MOST) return problem(`That is ${parts.length} nodes, and the picture only has room for ${MOST}.`, "Your Java can handle more, but try a shorter list here.");
  const long = parts.find((part) => Math.abs(Number(part)) > 999);
  if (long) return problem(`${shorten(long)} is too long to fit inside a circle.`, "Use numbers from -999 to 999.");
  return { vals: parts.map(Number) };
}

function check({ text, pos }) {
  const found = readVals(text);
  if (!found.vals) return found;
  if (pos >= found.vals.length) {
    return problem("The node you picked is not in this list anymore.", found.vals.length
      ? "Pick where the last node points now."
      : 'The list is empty, so pick "null (no loop)".');
  }
  return { input: { vals: found.vals, pos } };
}

function random() {
  const size = 2 + Math.floor(Math.random() * (MOST - 1));
  const pool = Array.from({ length: 20 }, (_, i) => i + 1);
  const vals = Array.from({ length: size }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return { text: vals.join(", "), pos: Math.random() < 0.3 ? -1 : Math.floor(Math.random() * size) };
}

function describe({ vals, pos }) {
  const same = vals.join(", ") === EXAMPLE.text && pos === EXAMPLE.pos;
  const loop = pos < 0
    ? "A pos of -1 means there is no loop."
    : `Counting from 0, position ${pos} is node ${vals[pos]}, so the last node points back to ${pos === vals.length - 1 ? "itself" : "it"}.`;
  return `${same ? "Example" : "Your input"}: head = [${vals.join(", ")}], pos = ${pos}. ${loop} Your code only gets head, not pos.`;
}

// Runs a linked list page. Each step needs `slow`, `fast`, `path`, and `mover`, plus `answer` on the last one.
// `path` lists the nodes whose arrows `mover` just followed.
// `slow` and `fast` are undefined until the code creates them.
export function mountList(buildSteps) {
  let graph;
  let end;
  let pos = EXAMPLE.pos;
  let vals = [];

  // The buttons for "Where does the last node point?"
  function drawTargets() {
    const name = namer(vals);
    const targets = [-1, ...vals.keys()];
    byId("own-targets").replaceChildren(...targets.map((target) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.target = target;
      button.textContent = target < 0 ? "null (no loop)" : target === vals.length - 1 ? "itself" : name(target);
      return button;
    }));
    markTarget();
  }

  function markTarget() {
    [...byId("own-targets").children].forEach((button) => {
      button.setAttribute("aria-pressed", String(Number(button.dataset.target) === pos));
    });
  }

  function setScene(input) {
    const size = input.vals.length;
    const loops = input.pos >= 0;
    end = size;
    graph = drawGraph({
      order: loops ? [...input.vals.keys()] : [...input.vals.keys(), end],
      lead: loops ? input.pos : size + 1,
      nullNode: loops ? null : end,
      text: (node) => (node === end ? "null" : input.vals[node]),
      label: size
        ? `Linked list ${input.vals.join(", ")}, ${loops ? `where the last node points back to ${namer(input.vals)(input.pos)}` : "ending in null"}`
        : "An empty list. head is null.",
    });
    byId("example").textContent = describe(input);
    return buildSteps(input);
  }

  const showSteps = mountPlayer(setScene(check(EXAMPLE).input), (step) => {
    const started = step.slow !== undefined;
    const at = (node) => node ?? end;
    const start = end === 0 ? end : 0;
    if (byId("head")) graph.place("head", start, 0, { visible: !started });
    graph.placeRunners(started ? at(step.slow) : start, started ? at(step.fast) : start, started);
    graph.markEdges(step.path, step.mover);
    graph.markAnswer(step.answer);
  });

  const field = byId("own-input");
  field.addEventListener("input", () => {
    const found = readVals(field.value);
    if (!found.vals) return;
    vals = found.vals;
    drawTargets();
  });
  byId("own-targets").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    pos = Number(button.dataset.target);
    markTarget();
    // Counts as an edit, so any message about the old choice goes away.
    button.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const load = mountInput({
    example: EXAMPLE,
    random,
    check,
    read: () => ({ text: field.value, pos }),
    write(entry) {
      field.value = entry.text;
      vals = readVals(entry.text).vals;
      pos = entry.pos;
      drawTargets();
    },
    run: (input, play) => showSteps(setScene(input), play),
  });
  load(EXAMPLE);
}
