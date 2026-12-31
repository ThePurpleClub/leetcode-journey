import { mountPlayer } from "./explain-player.js";
import { mountInput, problem, shorten } from "./explain-input.js";

const EXAMPLE = "39";
const MOST = 255;
const byId = (id) => document.getElementById(id);
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// Runs the Java solution and records one step per halving and two per add or subtract.
// `lines` are the 1-based lines of the solution shown on the page.
// `picked` is how many bits at the end of n the code is looking at.
function buildSteps(input) {
  const steps = [];
  const path = [input];
  const moves = [];
  let n = input;
  let halvings = 0;
  const add = (lines, text, sum, rule, picked = 0) => steps.push({
    lines, text, sum, rule, picked, n, halvings, path: [...path], moves: [...moves], ms: 2600,
    values: ["n = " + n, "count = " + moves.length],
  });

  add([3], `Start with n = ${n} and count = 0. We will clear the 1s from right to left.`,
    `n = ${n}`, `In binary, ${n} is ${n.toString(2)}.`);
  while (n > 0) {
    const before = n;
    if (n % 2 === 0) {
      n /= 2;
      halvings += 1;
      path.push(n);
      add([5, 6, 7], `${before} is even, so its last bit is 0. Halve it to drop that 0. This is free, so count stays ${moves.length}.`,
        `${before} / 2 = ${n}`, "Every bit moves one place right.");
      continue;
    }

    const lone = n % 4 === 1;
    add(lone ? [5, 6, 8, 9] : [5, 6, 8, 9, 11], n === 1
      ? "Only one 1 is left, so subtract it."
      : lone
        ? `${n} is odd and ends in 01. That 1 stands alone, so subtract it.`
        : `${n} is odd and ends in 11. Adding 1 will carry, and turn this run of 1s into a single 1.`,
      `${n} % 2 = 1\n${n} % 4 = ${n % 4}`, lone ? "A remainder of 1 means the last two bits are 01." : "A remainder of 3 means the last two bits are 11.", 2);

    n += lone ? -1 : 1;
    path.push(n);
    moves.push(lone ? "n--" : "n++");
    const power = 2 ** halvings;
    const real = `${lone ? "subtracting" : "adding"} ${power} ${lone ? "from" : "to"} the original number`;
    add(lone ? [10, 14] : [12, 14], `n goes from ${before} to ${n}, and count goes up to ${moves.length}. `
      + (halvings
        ? `n was halved ${halvings === 1 ? "once" : halvings + " times"}, so this is really ${real}.`
        : `This is ${real}.`),
      `${before} ${lone ? "-" : "+"} 1 = ${n}`, `${power} is a power of 2, so this is one operation.`);
  }
  add([5, 18], `n is 0, so the loop stops. Return ${moves.length}: ${input} needs ${plural(moves.length, "operation")}.`,
    `return ${moves.length}`, "Only the adds and subtracts were counted.");
  return steps;
}

function check(text) {
  const entry = text.replace(/^\s*(n\s*=)?\s*|[\s;]+$/gi, "");
  if (!entry) return problem("There is no number yet.", "Type one, like 39.");
  if (!/^\d+$/.test(entry)) return problem(`"${shorten(entry)}" won't work here.`, `Type a whole number from 1 to ${MOST}, using digits only.`);
  const n = Number(entry);
  if (n === 0) return problem("0 is already 0.", "Type a number from 1 up.");
  if (n > MOST) return problem(`${shorten(entry)} is too big for the picture.`, `Your Java can handle it, but try ${MOST} or less here.`);
  return { input: n };
}

let width = 0;
let tiles = [];

// The strip is twice as wide as its window, so halving n slides its last bit out of view.
function setScene(input) {
  const steps = buildSteps(input);
  // Adding 1 can make n one bit longer, so leave room for the longest value. Two bits is the least
  // the picture needs, because n % 4 looks at two.
  width = Math.max(2, ...steps.map((step) => (step.n * 2 ** step.halvings).toString(2).length));
  const strip = byId("n-strip");
  strip.replaceChildren(...Array.from({ length: width * 2 }, () => document.createElement("span")));
  strip.style.gridTemplateColumns = `repeat(${width * 2}, minmax(0, 1fr))`;
  strip.classList.toggle("is-small", width > 6);
  tiles = [...strip.children];
  byId("example").textContent = `${String(input) === EXAMPLE ? "Example" : "Your number"}: n = ${input}`;
  return steps;
}

function chips(id, texts) {
  byId(id).replaceChildren(...texts.map((text) => {
    const item = document.createElement("li");
    item.textContent = text;
    return item;
  }));
}

const showSteps = mountPlayer(setScene(check(EXAMPLE).input), (step) => {
  const bits = (step.n * 2 ** step.halvings).toString(2);
  const end = width * 2 - step.halvings;  // tiles from here on have dropped off
  [...bits.padStart(width * 2, "0")].forEach((bit, i) => {
    const picked = step.picked > 0 && i >= end - step.picked && i < end;
    tiles[i].textContent = bit;
    tiles[i].classList.toggle("is-set", bit === "1");
    tiles[i].classList.toggle("is-picked", picked);
  });
  byId("n-strip").style.transform = `translateX(${-50 + (step.halvings * 50) / width}%)`;
  byId("sum").textContent = step.sum;
  byId("rule").textContent = step.rule;
  chips("n-path", step.path);
  chips("moves", step.moves);
});

mountInput({
  example: EXAMPLE,
  random: () => String(5 + Math.floor(Math.random() * (MOST - 4))),
  check,
  read: () => byId("own-input").value,
  write: (text) => { byId("own-input").value = text; },
  run: (input, play) => {
    showSteps(setScene(input), play);
    // The box sits below the picture, so bring the picture back into view.
    if (play) byId("watch-title").scrollIntoView({ block: "nearest" });
  },
});
