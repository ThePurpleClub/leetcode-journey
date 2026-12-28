import { mountPlayer } from "./explain-player.js";
import { mountInput } from "./explain-input.js";

const EXAMPLE = ["11000", "11001", "00100", "00011"];
const MOST = 6;
const COLORS = 8;
const byId = (id) => document.getElementById(id);

// Runs the Java solution on the grid and records one step per island found and square sunk.
// `lines` are the 1-based lines of the solution shown on the page.
function buildSteps(rows) {
  const grid = rows.map((row) => [...row]);
  const steps = [];
  const island = grid.map((row) => row.map(() => 0));
  let count = 0;
  const add = (lines, text, r = -1, c = -1) => steps.push({
    lines, text, r, c, island: island.map((row) => [...row]), values: ["count = " + count],
  });

  function sink(r, c, line, where) {
    if (r < 0 || r === grid.length || c < 0 || c === grid[0].length) return;
    if (grid[r][c] !== "1" || island[r][c]) return;
    island[r][c] = count;
    add([line, 24], where
      ? `The square ${where} is land too, so it joins island ${count}. Set it to 0.`
      : "Sink this square by setting it to 0, then check its four neighbors.", r, c);
    sink(r + 1, c, 25, "below");
    sink(r - 1, c, 26, "above");
    sink(r, c + 1, 27, "to the right");
    sink(r, c - 1, 28, "to the left");
  }

  add([3], "Start scanning from the top left. No islands yet.");
  grid.forEach((row, r) => row.forEach((square, c) => {
    if (square !== "1" || island[r][c]) return;
    count += 1;
    add([9], `New land at row ${r}, column ${c}. That makes island number ${count}.`, r, c);
    sink(r, c, 10);
  }));
  add([15], count
    ? `Every square is 0 now. count reached ${count}, so there ${count === 1 ? "is 1 island" : `are ${count} islands`}.`
    : "The scan found only water, so count is still 0. There are no islands.");
  return steps;
}

function random() {
  const size = () => 3 + Math.floor(Math.random() * (MOST - 2));
  const columns = size();
  return Array.from({ length: size() }, () => Array.from({ length: columns }, () => (Math.random() < 0.45 ? "1" : "0")).join(""));
}

let rows = [];
let squares = [];

// Squares stay the same buttons while the size stays the same, so a tap never loses keyboard focus.
function setScene(input) {
  const sameSize = rows.length === input.length && rows[0]?.length === input[0].length;
  rows = input;
  const columns = rows[0].length;
  if (!sameSize) {
    squares = Array.from({ length: rows.length * columns }, () => {
      const square = document.createElement("button");
      square.type = "button";
      return square;
    });
    byId("grid").replaceChildren(...squares);
    byId("grid").style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
    byId("grid").style.maxWidth = columns * 66 - 8 + "px";
  }
  for (const [name, count] of [["rows", rows.length], ["columns", columns]]) {
    byId(name + "-count").textContent = count;
    byId(name + "-less").disabled = count === 1;
    byId(name + "-more").disabled = count === MOST;
  }
  byId("example").textContent = `${rows.join() === EXAMPLE.join() ? "Example" : "Your map"}: a ${rows.length} × ${columns} grid. A square turns to 0 when it sinks, and its color shows which island it was part of.`;
  const steps = buildSteps(rows);
  if (Math.max(...steps[steps.length - 1].island.flat()) > COLORS) {
    byId("example").textContent += ` This map has more than ${COLORS} islands, so colors repeat.`;
  }
  return steps;
}

const showSteps = mountPlayer(setScene(EXAMPLE), (step) => {
  squares.forEach((square, i) => {
    const r = Math.floor(i / rows[0].length);
    const c = i % rows[0].length;
    const land = rows[r][c] === "1";
    const number = step.island[r][c];
    // A sunk square holds 0, as in the solution. Its color shows which island it was part of.
    square.textContent = number ? "0" : rows[r][c];
    square.className = number ? "isle-" + (((number - 1) % COLORS) + 1) : land ? "land" : "water";
    square.classList.toggle("is-here", r === step.r && c === step.c);
    square.setAttribute("aria-label", `Row ${r}, column ${c}: ${land ? "land" : "water"}${number ? `, island ${number}` : ""}. Switch to ${land ? "water" : "land"}`);
  });
});

// Taps can only make 1s and 0s, and the size buttons stop at the limits, so the Java can run every map.
const load = mountInput({
  example: EXAMPLE,
  random,
  check: (input) => ({ input }),
  read: () => rows,
  write: () => {},
  run: (input, play) => showSteps(setScene(input), play),
});

byId("grid").addEventListener("click", (event) => {
  const i = squares.indexOf(event.target);
  if (i < 0) return;
  const r = Math.floor(i / rows[0].length);
  const c = i % rows[0].length;
  load(rows.map((row, at) => (at === r ? row.slice(0, c) + (row[c] === "1" ? "0" : "1") + row.slice(c + 1) : row)));
});
byId("rows-less").addEventListener("click", () => load(rows.slice(0, -1)));
byId("rows-more").addEventListener("click", () => load([...rows, "0".repeat(rows[0].length)]));
byId("columns-less").addEventListener("click", () => load(rows.map((row) => row.slice(0, -1))));
byId("columns-more").addEventListener("click", () => load(rows.map((row) => row + "0")));
byId("own-clear").addEventListener("click", () => load(rows.map((row) => "0".repeat(row.length))));
