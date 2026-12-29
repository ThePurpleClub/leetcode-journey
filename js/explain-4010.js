import { mountPlayer } from "./explain-player.js";
import { mountInput, problem, shorten, splitList } from "./explain-input.js";

const MOST = 5;
const BIGGEST = 100;
const EXAMPLE = "4, 6, 8";
const MIN_VALUE = -2147483648;
const byId = (id) => document.getElementById(id);

// Runs the Java solution on nums and records one frame per visible move.
// `lines` are the 1-based lines of the solution shown on the page.
// `g` stays 0 until the code knows it, and `best` is the pair that set max.
function buildSteps(nums) {
  const steps = [];
  let max = MIN_VALUE;
  let best = [];
  const add = (lines, text, values, now = {}) => steps.push({
    lines, text, values, i: -1, j: -1, g: 0, best, done: false, ...now,
  });

  add([3], "max starts at the smallest int there is, so the first pair will always beat it.", ["max = " + max]);
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      const pair = [`i = ${i}`, `j = ${j}`];
      add([6, 7], `Try the pair ${nums[i]} and ${nums[j]}.`, [...pair, "max = " + max], { i, j });

      let a = nums[i];
      let b = nums[j];
      add([8, 18], `Find their gcd, the biggest number that divides both ${a} and ${b}.`, [`a = ${a}`, `b = ${b}`], { i, j });
      while (b !== 0) {
        const temp = b;
        const left = a % b;
        const text = left === a
          ? `${a} is smaller than ${b}, so ${a} % ${b} is just ${a}. The two swap places.`
          : `${a} % ${b} = ${left}, the remainder of ${a} ÷ ${b}. Now a is ${temp} and b is ${left}.`;
        b = left;
        a = temp;
        add([19, 20, 21, 22], text, [`a = ${a}`, `b = ${b}`, `temp = ${temp}`], { i, j });
      }
      const g = a;
      add([19, 25], `b is 0, so stop and return a. The gcd is ${g}.`, [`a = ${a}`, `b = ${b}`], { i, j, g });

      const product = nums[i] * nums[j];
      const strength = product / (g * g);
      add([9], `${nums[i]} × ${nums[j]} ÷ (${g} × ${g}) = ${product} ÷ ${g * g} = ${strength}. That is ${nums[i] / g} × ${nums[j] / g} blocks.`,
        [...pair, `g = ${g}`, `strength = ${strength}`, `max = ${max}`], { i, j, g });

      const before = max;
      max = Math.max(max, strength);
      if (max > before) best = [i, j];
      let verdict = `${strength} is not higher than ${before}, so max stays ${before}.`;
      if (max > before) verdict = before === MIN_VALUE ? `This is the first pair, so max is now ${max}.` : `${strength} beats ${before}, so max is now ${max}.`;
      add([10], verdict, [...pair, `g = ${g}`, `strength = ${strength}`, `max = ${max}`], { i, j, g });
    }
  }
  const [i, j] = best;
  let g = nums[i];
  while (nums[i] % g || nums[j] % g) g -= 1;
  add([14], `Every pair is done. Return max, which is ${max}. It came from ${nums[i]} and ${nums[j]}.`, ["max = " + max], { i, j, g, done: true });
  return steps;
}

function check(text) {
  const parts = splitList(text);
  if (!parts.length) return problem("There are no numbers yet.", "Type a few, like 4, 6, 8.");
  const odd = parts.find((part) => !/^\d+$/.test(part));
  if (odd) return problem(`"${shorten(odd)}" is not a whole number.`, `Use whole numbers from 1 to ${BIGGEST}.`);
  if (parts.length < 2) return problem("One number can't make a pair.", "Type at least 2.");
  if (parts.length > MOST) return problem(`That is ${parts.length} numbers, which makes a very long animation.`, `Your Java can take 2,000, but try up to ${MOST} here.`);
  const nums = parts.map(Number);
  if (nums.includes(0)) return problem("0 is not allowed.", "The problem only uses numbers from 1 up.");
  const big = parts.find((part) => Number(part) > BIGGEST);
  if (big) return problem(`${shorten(big)} is too big for the picture.`, `Your Java can take up to 100,000, but try up to ${BIGGEST} here.`);
  return { input: nums };
}

function random() {
  const size = 3 + Math.floor(Math.random() * 2);
  return Array.from({ length: size }, () => 2 + Math.floor(Math.random() * 23)).join(", ");
}

let nums = [];
let slots = [];

function setScene(input) {
  nums = input;
  slots = nums.map((num, i) => {
    const slot = document.createElement("li");
    const index = document.createElement("small");
    const value = document.createElement("b");
    const tag = document.createElement("span");
    index.textContent = "index " + i;
    value.textContent = num;
    tag.className = "pair-tag";
    slot.append(index, value, tag);
    return slot;
  });
  byId("slots").replaceChildren(...slots);
  byId("slots").style.maxWidth = nums.length * 112 + "px";
  byId("example").textContent = `${nums.join(", ") === EXAMPLE ? "Example" : "Your input"}: nums = [${nums.join(", ")}]`;
  return buildSteps(nums);
}

// Draws one number as a bar. Once the gcd is known, the bar is cut into blocks of that size.
function drawBar(side, index, g) {
  const num = nums[index];
  const blocks = g ? num / g : 1;
  byId("name-" + side).textContent = num;
  byId("note-" + side).textContent = g ? `= ${blocks} ${blocks === 1 ? "block" : "blocks"} of ${g}` : "";
  const bar = byId("bar-" + side);
  bar.style.width = (num / Math.max(...nums)) * 100 + "%";
  bar.classList.toggle("is-tight", blocks > 30);
  if (bar.children.length !== blocks) {
    bar.replaceChildren(...Array.from({ length: blocks }, () => document.createElement("i")));
  }
}

const showSteps = mountPlayer(setScene(check(EXAMPLE).input), (step) => {
  slots.forEach((slot, k) => {
    const winner = step.done && step.best.includes(k);
    slot.classList.toggle("is-i", !step.done && k === step.i);
    slot.classList.toggle("is-j", !step.done && k === step.j);
    slot.classList.toggle("is-answer", winner);
    slot.lastChild.textContent = step.done ? "" : k === step.i ? "i" : k === step.j ? "j" : "";
  });
  const hasPair = step.i >= 0;
  byId("pair").classList.toggle("is-waiting", !hasPair);
  drawBar("i", hasPair ? step.i : 0, step.g);
  drawBar("j", hasPair ? step.j : 1, step.g);
});

mountInput({
  example: EXAMPLE,
  random,
  check,
  read: () => byId("own-input").value,
  write: (text) => { byId("own-input").value = text; },
  run: (input, play) => showSteps(setScene(input), play),
});
