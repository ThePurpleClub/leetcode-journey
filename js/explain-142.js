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
  let part = "Part 1: is there a loop?";
  let slow = HEAD;
  let fast = HEAD;
  const add = (lines, text, { extra = [], path = [], mover = "", done = false } = {}) => steps.push({
    lines, text, path, mover, done, slow, fast,
    values: [part, `slow = node ${slow}`, `fast = node ${fast}`, ...extra],
  });

  add([3, 4], `Both runners start at head, which is node ${HEAD}.`, { extra: [`head = node ${HEAD}`] });

  // This list always loops, so fast never reaches null and the runners always meet.
  for (let round = 1; ; round += 1) {
    add([7], `Round ${round}: is there a node ahead of fast? Yes, node ${NEXT[fast]}. So keep going.`,
      { extra: [`fast.next = node ${NEXT[fast]}`] });
    let from = slow;
    slow = NEXT[from];
    add([8], `Slow takes 1 step: ${from} → ${slow}.`, { path: [from], mover: "slow" });
    from = fast;
    const middle = NEXT[from];
    fast = NEXT[middle];
    add([9], `Fast takes 2 steps: ${from} → ${middle} → ${fast}.`, { path: [from, middle], mover: "fast" });
    if (slow === fast) break;
    add([11], `Are they on the same node? No, slow is on ${slow} and fast is on ${fast}. Go again.`,
      { extra: ["slow == fast is false"] });
  }
  add([11], `Both are on node ${slow}, so there is a loop. But node ${slow} is only where they met. Next, find where the loop starts.`,
    { extra: ["slow == fast is true"] });

  part = "Part 2: where does it start?";
  slow = HEAD;
  add([13], `Slow goes back to head, which is node ${slow}. Fast stays on node ${fast}.`, { extra: [`head = node ${HEAD}`] });
  let count = 0;
  while (slow !== fast) {
    count += 1;
    add([14], `Are they on different nodes? Yes, slow is on ${slow} and fast is on ${fast}. So keep going.`,
      { extra: ["slow != fast is true"] });
    let from = slow;
    slow = NEXT[from];
    add([15], `Slow takes 1 step: ${from} → ${slow}.`, { path: [from], mover: "slow" });
    from = fast;
    fast = NEXT[from];
    add([16], `Fast takes only 1 step now: ${from} → ${fast}.`, { path: [from], mover: "fast" });
  }
  add([14], `Both are on node ${slow} now, so stop. Each of them took ${count} steps to get here.`,
    { extra: ["slow != fast is false"] });
  add([18], `Return slow, which is node ${slow}. That is where the loop starts: node 6 points back to it.`, { done: true });
  return steps;
}

const edges = [...document.querySelectorAll(".edge")];
const nodes = [...document.querySelectorAll(".node")];

function place(id, node, offset) {
  const [x, y] = NODE_AT[node];
  document.getElementById(id).style.transform = `translate(${x}px, ${y + offset}px)`;
}

mountPlayer(buildSteps(), (step) => {
  place("slow", step.slow, -45);
  place("fast", step.fast, 45);
  edges.forEach((edge) => {
    const used = step.path.includes(Number(edge.dataset.from));
    edge.classList.toggle("is-slow", used && step.mover === "slow");
    edge.classList.toggle("is-fast", used && step.mover === "fast");
  });
  nodes.forEach((node) => node.classList.toggle("is-answer", step.done && Number(node.dataset.node) === step.slow));
});
