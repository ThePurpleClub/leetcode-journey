import { mountPlayer } from "./explain-player.js";

// The page shows 4 bits to keep the animation short. The solution runs the same round 32 times.
const BITS = "1011";
const WIDTH = BITS.length;
const ZEROS = "0".repeat(WIDTH);
const inBits = (value) => value.toString(2).padStart(WIDTH, "0");

// Runs the body of the solution's loop once per bit and records every move.
// `lines` are the 1-based lines of the solution shown on the page.
function buildSteps() {
  const steps = [];
  let n = parseInt(BITS, 2);
  let result = 0;
  let bit = null;
  let round = 0;
  let nMoves = 0;
  let resultMoves = 0;
  let copied = "";
  const add = (line, text, sum, rule, focus = "") => {
    const values = [round ? `round ${round} of ${WIDTH}` : "start", "n = " + n, "result = " + result];
    if (bit !== null) values.push("bit = " + bit);
    steps.push({ lines: [line], text, sum, rule, focus, bit, nMoves, resultMoves, copied, values });
  };

  add(3, `Think of n as ${WIDTH} light switches: 1 is on, 0 is off. We will copy them into result, starting from the right.`,
    [], "The middle row will show the sum behind each step.");
  for (round = 1; round <= WIDTH; round += 1) {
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
    add(10, round < WIDTH
      ? "Slide n right. The switch we just copied drops off, and the next one is now last."
      : "Slide n right once more. Every switch has been copied.",
    ["  " + inBits(before), ">> 1", "= " + inBits(n)], ">> 1 moves everything one place right. The last one drops off.");
    bit = null;
  }
  round = WIDTH;
  add(13, `Done. ${BITS} became ${copied}: the same switches in the opposite order.`,
    [`${BITS} → ${copied}`], "The first switch we copied got pushed all the way to the left.");
  return steps;
}

// Each row is a strip twice as wide as its window, so a shift slides real bits in and out of view.
function fillStrip(id, length) {
  const strip = document.getElementById(id);
  strip.replaceChildren(...Array.from({ length }, () => document.createElement("span")));
  return [...strip.children];
}

const nTiles = fillStrip("n-strip", WIDTH * 2);
const resultTiles = fillStrip("result-strip", WIDTH * 2);
const bitBox = document.getElementById("bit-box");
const SHIFT = 50 / WIDTH;

mountPlayer(buildSteps(), (step) => {
  const covering = step.focus === "cover" || step.focus === "read";
  const lastOfN = 2 * WIDTH - 1 - step.nMoves;
  [...(ZEROS + BITS)].forEach((value, i) => {
    nTiles[i].textContent = value;
    nTiles[i].classList.toggle("is-set", i >= WIDTH);
    nTiles[i].classList.toggle("is-covered", covering && i !== lastOfN);
    nTiles[i].classList.toggle("is-picked", covering && i === lastOfN);
  });
  [...(ZEROS + step.copied.padEnd(WIDTH, "0"))].forEach((value, i) => {
    resultTiles[i].textContent = value;
    resultTiles[i].classList.toggle("is-set", i >= WIDTH && i - WIDTH < step.copied.length);
    resultTiles[i].classList.toggle("is-picked", step.focus === "put" && i === WIDTH - 1 + step.resultMoves);
  });
  document.getElementById("n-strip").style.transform = `translateX(${-50 + step.nMoves * SHIFT}%)`;
  document.getElementById("result-strip").style.transform = `translateX(${-step.resultMoves * SHIFT}%)`;
  bitBox.textContent = step.bit ?? "";
  bitBox.classList.toggle("is-full", step.bit !== null);
  bitBox.classList.toggle("is-picked", step.focus === "read" || step.focus === "put");
  document.getElementById("sum").textContent = step.sum.join("\n");
  document.getElementById("rule").textContent = step.rule;
});
