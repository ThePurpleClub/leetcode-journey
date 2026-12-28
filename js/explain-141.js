import { mountPlayer } from "./explain-player.js";

// NEXT[n] is the node that node n points to. Node 6 points back to node 3.
const NEXT = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 3 };
const HEAD = 1;
const NODE_AT = { 1: [58, 150], 2: [158, 150], 3: [258, 150], 4: [360, 75], 5: [462, 150], 6: [360, 225] };

// Runs the Java solution on the list and records one frame per visible move.
// `lines` are the 1-based lines of the solution shown on the page.
// `path` lists the nodes whose arrows `mover` just followed.
function buildSteps() {
  const steps = [];
  let slow = null;
  let fast = null;
  const add = (lines, text, { extra = [], path = [], mover = "", done = false } = {}) => steps.push({
    lines, text, path, mover, done, slow, fast,
    values: [...(slow ? [`slow = node ${slow}`, `fast = node ${fast}`] : []), ...extra],
  });

  add([4], `First, a quick check. null means "nothing there". head is node ${HEAD} and it leads to node ${NEXT[HEAD]}, so there is a path to follow.`,
    { extra: [`head = node ${HEAD}`, `head.next = node ${NEXT[HEAD]}`] });
  slow = HEAD;
  fast = HEAD;
  add([7, 8], `Both runners start at head, which is node ${HEAD}.`);

  // This list always loops, so fast never reaches null and the runners always meet.
  for (let round = 1; ; round += 1) {
    add([11], `Round ${round}: is there a node ahead of fast? Yes, node ${NEXT[fast]}. So keep going.`,
      { extra: [`fast.next = node ${NEXT[fast]}`] });
    let from = slow;
    slow = NEXT[from];
    add([12], `Slow takes 1 step: ${from} → ${slow}.`, { path: [from], mover: "slow" });
    from = fast;
    const middle = NEXT[from];
    fast = NEXT[middle];
    add([13], `Fast takes 2 steps: ${from} → ${middle} → ${fast}.`, { path: [from, middle], mover: "fast" });
    if (slow === fast) break;
    add([14], `Are they on the same node? No, slow is on ${slow} and fast is on ${fast}. Go again.`,
      { extra: ["slow == fast is false"] });
  }
  add([14], `Both are on node ${slow}. Fast can only end up back with slow if the path loops, so return true.`,
    { extra: ["slow == fast is true"], done: true });
  return steps;
}

const edges = [...document.querySelectorAll(".edge")];
const nodes = [...document.querySelectorAll(".node")];

function place(id, node, offset, visible) {
  const [x, y] = NODE_AT[node];
  const marker = document.getElementById(id);
  marker.style.transform = `translate(${x}px, ${y + offset}px)`;
  marker.style.opacity = visible ? 1 : 0;
}

mountPlayer(buildSteps(), (step) => {
  const started = step.slow !== null;
  place("head", HEAD, -45, !started);
  place("slow", step.slow ?? HEAD, -45, started);
  place("fast", step.fast ?? HEAD, 45, started);
  edges.forEach((edge) => {
    const used = step.path.includes(Number(edge.dataset.from));
    edge.classList.toggle("is-slow", used && step.mover === "slow");
    edge.classList.toggle("is-fast", used && step.mover === "fast");
  });
  nodes.forEach((node) => node.classList.toggle("is-answer", step.done && Number(node.dataset.node) === step.slow));
});
