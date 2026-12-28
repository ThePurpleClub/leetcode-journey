import { mountPlayer } from "./explain-player.js";

const NUMS = [1, 3, 4, 2, 2];
const NODE_X = [45, 150, 370, 255, 520];

// Runs the Java solution on NUMS and records one frame per visible move.
// `lines` are the 1-based lines of the solution shown on the page.
function buildSteps(nums) {
  const steps = [];
  let slow = nums[0];
  let fast = nums[0];
  let part = "Part 1: find a meeting point";
  const add = (lines, read, text, done = false) => steps.push({
    lines, read, text, done, slow, fast, values: [part, "slow = " + slow, "fast = " + fast],
  });

  add([3, 4], 0, `Both pointers start at nums[0], which is ${slow}.`);
  let round = 0;
  do {
    round += 1;
    let from = slow;
    slow = nums[from];
    add([8], from, `Round ${round}: slow = nums[${from}] = ${slow}.`);
    from = fast;
    fast = nums[from];
    add([9], from, `Round ${round}: fast takes its first hop, nums[${from}] = ${fast}.`);
    from = fast;
    fast = nums[from];
    add([9], from, `Round ${round}: fast takes its second hop, nums[${from}] = ${fast}.`);
    add([10], -1, slow === fast
      ? `Both are at ${slow}, so the first loop ends.`
      : `slow is ${slow} and fast is ${fast}, so keep looping.`);
  } while (slow !== fast);

  part = "Part 2: find where the loop starts";
  round = 0;
  slow = nums[0];
  add([13], 0, `Slow goes back to nums[0], which is ${slow}. Fast stays at ${fast}.`);
  add([14], -1, `slow is ${slow} and fast is ${fast}, so enter the second loop.`);
  while (slow !== fast) {
    round += 1;
    let from = slow;
    slow = nums[from];
    add([15], from, `Round ${round}: slow = nums[${from}] = ${slow}.`);
    from = fast;
    fast = nums[from];
    add([16], from, `Round ${round}: fast = nums[${from}] = ${fast}. It now takes only one hop.`);
    add([14], -1, slow === fast
      ? `They meet at ${slow}, where the loop starts, so the second loop ends.`
      : `slow is ${slow} and fast is ${fast}, so keep looping.`);
  }
  add([19], -1, `Return fast, which is ${fast}. Indexes 3 and 4 both hold 2, so two arrows point to node 2.`, true);
  return steps;
}

const slots = [...document.getElementById("slots").children];
const nodes = [...document.querySelectorAll(".node")];

function place(marker, node, y) {
  // Nodes 2 and 4 sit on the loop, so their labels shift aside to keep the arrows visible.
  const shift = node === 2 ? -28 : node === 4 ? 28 : 0;
  marker.style.transform = `translate(${NODE_X[node] + shift}px, ${y}px)`;
}

mountPlayer(buildSteps(NUMS), (step) => {
  place(document.getElementById("slow"), step.slow, 70);
  place(document.getElementById("fast"), step.fast, 160);
  slots.forEach((slot, i) => {
    slot.classList.toggle("is-read", !step.done && i === step.read);
    slot.classList.toggle("is-answer", step.done && NUMS[i] === step.fast);
  });
  nodes.forEach((node) => node.classList.toggle("is-answer", step.done && Number(node.dataset.node) === step.fast));
});
