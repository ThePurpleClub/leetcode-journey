import { mountPlayer } from "./explain-player.js";
import { drawGraph } from "./explain-graph.js";
import { joinWords, mountInput, problem, shorten, splitList } from "./explain-input.js";

const MOST = 8;
const EXAMPLE = "1, 3, 4, 2, 2";
const byId = (id) => document.getElementById(id);

// Runs the Java solution on nums and records one frame per visible move.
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
  add([14], -1, slow === fast
    ? `Both are already at ${slow}, so the second loop has nothing to do.`
    : `slow is ${slow} and fast is ${fast}, so enter the second loop.`);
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
  const spots = [...nums.keys()].filter((i) => nums[i] === fast);
  add([19], -1, `Return fast, which is ${fast}. Indexes ${joinWords(spots)} ${spots.length > 2
    ? `all hold ${fast}.`
    : `both hold ${fast}, so two arrows point to node ${fast}.`}`, true);
  return steps;
}

// The problem promises N + 1 numbers from 1 to N with only one of them repeated.
function check(text) {
  const parts = splitList(text);
  if (!parts.length) return problem("There are no numbers yet.", "Type a few, like 1, 3, 4, 2, 2.");
  const odd = parts.find((part) => !/^-?\d+$/.test(part));
  if (odd) return problem(`"${shorten(odd)}" is not a whole number.`, "Use only whole numbers with commas between them.");
  if (parts.length < 2) return problem("One number can't repeat.", "Type at least 2 numbers.");
  if (parts.length > MOST) return problem(`That is ${parts.length} numbers, and the picture only has room for ${MOST}.`, "Your Java can handle more, but try a shorter list here.");
  const nums = parts.map(Number);
  const top = nums.length - 1;
  const outside = nums.findIndex((num) => num < 1 || num > top);
  if (outside >= 0) {
    return problem(`${shorten(parts[outside])} is too ${nums[outside] < 1 ? "small" : "big"} for this list.`, top === 1
      ? "With 2 numbers, both have to be 1."
      : `You typed ${nums.length} numbers, so each one has to be from 1 to ${top}.`);
  }
  const repeated = [...new Set(nums.filter((num, i) => nums.indexOf(num) !== i))].sort((a, b) => a - b);
  if (repeated.length > 1) {
    return problem(`${joinWords(repeated)} ${repeated.length > 2 ? "all" : "both"} repeat.`, "This problem allows only one repeated number, so change the extra ones.");
  }
  return { input: nums };
}

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function random() {
  const size = 4 + Math.floor(Math.random() * (MOST - 3));
  const nums = shuffle(Array.from({ length: size - 1 }, (_, i) => i + 1));
  return shuffle([...nums, nums[0]]).join(", ");
}

let nums = [];
let slots = [];
let graph;

function setScene(input) {
  nums = input;
  const order = [];
  let node = 0;
  while (!order.includes(node)) {
    order.push(node);
    node = nums[node];
  }
  const skipped = [...nums.keys()].filter((i) => !order.includes(i));
  graph = drawGraph({
    order,
    lead: order.indexOf(node),
    text: (i) => i,
    label: `Arrows go ${order.join(" to ")}, then back to ${node}`,
  });
  slots = nums.map((num, i) => {
    const slot = document.createElement("li");
    const index = document.createElement("small");
    const value = document.createElement("b");
    index.textContent = "index " + i;
    value.textContent = num;
    slot.append(index, value);
    return slot;
  });
  byId("slots").replaceChildren(...slots);
  byId("slots").style.maxWidth = nums.length * 112 + "px";
  byId("skipped").textContent = skipped.length
    ? `The arrows from index 0 never reach ${skipped.length > 1 ? "indexes" : "index"} ${joinWords(skipped)}, so ${skipped.length > 1 ? "they are" : "it is"} not in the picture.`
    : "";
  byId("example").textContent = `${nums.join(", ") === EXAMPLE ? "Example" : "Your input"}: nums = [${nums.join(", ")}]`;
  return buildSteps(nums);
}

const showSteps = mountPlayer(setScene(check(EXAMPLE).input), (step) => {
  graph.placeRunners(step.slow, step.fast);
  graph.markAnswer(step.done ? step.fast : -1);
  slots.forEach((slot, i) => {
    slot.classList.toggle("is-read", !step.done && i === step.read);
    slot.classList.toggle("is-answer", step.done && nums[i] === step.fast);
  });
});

mountInput({
  example: EXAMPLE,
  random,
  check,
  read: () => byId("own-input").value,
  write: (text) => { byId("own-input").value = text; },
  run: (input, play) => showSteps(setScene(input), play),
});
