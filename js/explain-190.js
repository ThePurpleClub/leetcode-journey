import { mountPlayer } from "./explain-player.js";
import { mountInput, problem } from "./explain-input.js";

// The page shows a few bits to keep the animation short. The solution runs the same round 32 times.
const EXAMPLE = "1011";
const MOST = 8;
const byId = (id) => document.getElementById(id);

// Runs the body of the solution's loop once per bit and records every move.
// `lines` are the 1-based lines of the solution shown on the page.
function buildSteps(bits) {
  const width = bits.length;
  const inBits = (value) => value.toString(2).padStart(width, "0");
  const steps = [];
  let n = parseInt(bits, 2);
  let result = 0;
  let bit = null;
  let round = 0;
  let nMoves = 0;
  let resultMoves = 0;
  let copied = "";
  const add = (line, text, sum, rule, focus = "") => {
    const values = [round ? `round ${round} of ${width}` : "start", "n = " + n, "result = " + result];
    if (bit !== null) values.push("bit = " + bit);
    steps.push({ lines: [line], text, sum, rule, focus, bit, nMoves, resultMoves, copied, values });
  };

  add(3, `Think of n as ${width} light switches: 1 is on, 0 is off. We will copy them into result, starting from the right.`,
    [], "The middle row will show the sum behind each step.");
  for (round = 1; round <= width; round += 1) {
    let before = result;
    result = result << 1;
    resultMoves += 1;
    add(7, "Slide result left. This opens an empty spot on the right.",
      ["  " + inBits(before), "<< 1", "= " + inBits(result)], "<< 1 moves everything one place left. A 0 fills the gap.");

    add(8, "We only want the last switch in n, so cover up all the others.",
      ["  " + inBits(n), "& " + inBits(1)], "Read down each column. A 0 below hides the switch. A 1 lets it show.", "cover");
    bit = n & 1;
    add(8, `Only the last switch still shows. It is ${bit} (${bit ? "on" : "off"}), so bit = ${bit}.`,
      ["  " + inBits(n), "& " + inBits(1), "= " + inBits(bit)], "& gives 1 only when both numbers in a column are 1.", "read");

    before = result;
    result = result | bit;
    copied += bit;
    add(9, `Copy that ${bit} into the empty spot in result.`,
      ["  " + inBits(before), "| " + inBits(bit), "= " + inBits(result)], "| gives 1 when either number in a column is 1, so nothing else changes.", "put");

    before = n;
    n = n >> 1;
    nMoves += 1;
    add(10, round < width
      ? "Slide n right. The switch we just copied drops off, and the next one is now last."
      : "Slide n right once more. Every switch has been copied.",
    ["  " + inBits(before), ">> 1", "= " + inBits(n)], ">> 1 moves everything one place right. The last one drops off.");
    bit = null;
  }
  round = width;
  add(13, bits === copied
    ? `Done. ${bits} reads the same in both directions, so it stays ${copied}.`
    : `Done. ${bits} became ${copied}: the same switches in the opposite order.`,
    [`${bits} → ${copied}`], "The first switch we copied got pushed all the way to the left.");
  return steps;
}

function check(text) {
  const bits = text.replace(/^\s*0b|[\s,]/g, "");
  if (!bits) return problem("There are no bits yet.", "Type a few, like 1011.");
  const odd = [...bits].find((char) => char !== "0" && char !== "1");
  if (odd) return problem(`"${odd}" is not a bit.`, "A bit can only be 0 or 1.");
  if (bits.length < 2) return problem("One bit looks the same in reverse.", "Type at least 2.");
  if (bits.length > MOST) return problem(`That is ${bits.length} bits, and the picture only has room for ${MOST}.`, "Your Java always does 32, but try fewer here.");
  return { input: bits };
}

function random() {
  const size = 4 + Math.floor(Math.random() * (MOST - 3));
  return "1" + Array.from({ length: size - 1 }, () => Math.round(Math.random())).join("");
}

// Each row is a strip twice as wide as its window, so a shift slides real bits in and out of view.
function fillStrip(id, length) {
  const strip = byId(id);
  strip.replaceChildren(...Array.from({ length }, () => document.createElement("span")));
  strip.style.gridTemplateColumns = `repeat(${length}, minmax(0, 1fr))`;
  strip.classList.toggle("is-small", length > 12);
  return [...strip.children];
}

let bits = "";
let nTiles = [];
let resultTiles = [];

function setScene(input) {
  bits = input;
  nTiles = fillStrip("n-strip", bits.length * 2);
  resultTiles = fillStrip("result-strip", bits.length * 2);
  byId("example").textContent = `${bits === EXAMPLE ? "Example" : "Your input"}: n = ${bits}, shortened to ${bits.length} bits. The real code does the same for all 32.`;
  return buildSteps(bits);
}

const showSteps = mountPlayer(setScene(EXAMPLE), (step) => {
  const width = bits.length;
  const zeros = "0".repeat(width);
  const shift = 50 / width;
  const covering = step.focus === "cover" || step.focus === "read";
  const lastOfN = 2 * width - 1 - step.nMoves;
  [...(zeros + bits)].forEach((value, i) => {
    nTiles[i].textContent = value;
    nTiles[i].classList.toggle("is-set", i >= width);
    nTiles[i].classList.toggle("is-covered", covering && i !== lastOfN);
    nTiles[i].classList.toggle("is-picked", covering && i === lastOfN);
  });
  [...(zeros + step.copied.padEnd(width, "0"))].forEach((value, i) => {
    resultTiles[i].textContent = value;
    resultTiles[i].classList.toggle("is-set", i >= width && i - width < step.copied.length);
    resultTiles[i].classList.toggle("is-picked", step.focus === "put" && i === width - 1 + step.resultMoves);
  });
  byId("n-strip").style.transform = `translateX(${-50 + step.nMoves * shift}%)`;
  byId("result-strip").style.transform = `translateX(${-step.resultMoves * shift}%)`;
  const bitBox = byId("bit-box");
  bitBox.textContent = step.bit ?? "";
  bitBox.classList.toggle("is-full", step.bit !== null);
  bitBox.classList.toggle("is-picked", step.focus === "read" || step.focus === "put");
  byId("sum").textContent = step.sum.join("\n");
  byId("rule").textContent = step.rule;
});

mountInput({
  example: EXAMPLE,
  random,
  check,
  read: () => byId("own-input").value,
  write: (text) => { byId("own-input").value = text; },
  run: (input, play) => showSteps(setScene(input), play),
});
