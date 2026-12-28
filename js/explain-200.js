import { mountPlayer } from "./explain-player.js";

const GRID = ["11000", "11001", "00100", "00011"].map((row) => [...row]);

// Runs the Java solution on GRID and records one step per island found and square sunk.
// `lines` are the 1-based lines of the solution shown on the page.
function buildSteps(grid) {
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
  add([15], `Every square is 0 now. count reached ${count}, so there are ${count} islands.`);
  return steps;
}

const squares = [...document.querySelectorAll("#grid span")];

mountPlayer(buildSteps(GRID), (step) => {
  squares.forEach((square, i) => {
    const r = Math.floor(i / GRID[0].length);
    const c = i % GRID[0].length;
    const number = step.island[r][c];
    // A sunk square holds 0, as in the solution. Its color shows which island it was part of.
    square.textContent = number ? "0" : GRID[r][c];
    square.className = number ? "isle-" + number : GRID[r][c] === "1" ? "land" : "water";
    square.classList.toggle("is-here", r === step.r && c === step.c);
  });
});
