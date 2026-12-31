import { mountPlayer } from "./explain-player.js";
import { mountInput, problem, shorten } from "./explain-input.js";

const EXAMPLE = "39";
const MOST = 255;
const byId = (id) => document.getElementById(id);
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// Runs the Java solution and fills one table row each time around the loop.
// A halving fills its row in one step. An add or subtract takes two: the check, then the change.
// `lines` are the 1-based lines of the solution shown on the page.
function buildSteps(input) {
  const steps = [];
  const rows = [];
  let n = input;
  let count = 0;
  let halvings = 0;
  const add = (lines, text, extra = {}) => steps.push({
    lines, text, rows: rows.map((row) => ({ ...row })), ms: 2600,
    values: ["n = " + n, "count = " + count], ...extra,
  });

  add([3], `Start with n = ${n} and count = 0. Each row of the table will be one trip around the loop.`);
  while (n > 0) {
    const before = n;
    const bits = n.toString(2);
    if (n % 2 === 0) {
      n /= 2;
      halvings += 1;
      rows.push({ n: before, bits, look: 1, check: "n % 2 = 0", change: `n / 2 → ${n}`, count });
      add([5, 6, 7], `${before} is even, so its last bit is 0. Halve it to drop that 0. This is free, so count stays ${count}.`);
      continue;
    }

    const lone = n % 4 === 1;
    const row = { n, bits, look: 2, check: `n % 4 = ${n % 4}` };
    rows.push(row);
    add(lone ? [5, 6, 8, 9] : [5, 6, 8, 9, 11], n === 1
      ? "Only one 1 is left, so subtract it."
      : lone
        ? `${n} is odd and ends in 01. That 1 stands alone, so subtract it.`
        : `${n} is odd and ends in 11. Adding 1 will carry, and turn this run of 1s into a single 1.`);

    n += lone ? -1 : 1;
    count += 1;
    Object.assign(row, { change: `${lone ? "n--" : "n++"} → ${n}`, count, counted: true });
    const real = `${lone ? "subtracting" : "adding"} ${2 ** halvings} ${lone ? "from" : "to"} the original number`;
    add(lone ? [10, 14] : [12, 14], `n goes from ${before} to ${n}, and count goes up to ${count}. `
      + (halvings
        ? `n was halved ${halvings === 1 ? "once" : halvings + " times"}, so this is really ${real}.`
        : `This is ${real}.`));
  }
  add([5, 18], `n is 0, so the loop stops. Return ${count}: ${input} needs ${plural(count, "operation")}.`, { done: true, count });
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

// One empty row for each trip around the loop, so the page doesn't move as they fill in.
function setScene(input) {
  const steps = buildSteps(input);
  byId("trace-rows").replaceChildren(...steps[steps.length - 1].rows.map(() => {
    const row = document.createElement("tr");
    const n = document.createElement("th");
    n.scope = "row";
    row.append(n, ...Array.from({ length: 4 }, () => document.createElement("td")));
    return row;
  }));
  byId("example").textContent = `${String(input) === EXAMPLE ? "Example" : "Your number"}: n = ${input}`;
  return steps;
}

function draw(step) {
  [...byId("trace-rows").children].forEach((line, i) => {
    const row = step.rows[i];
    line.classList.toggle("is-now", !step.done && i === step.rows.length - 1);
    const [n, bits, check, change, count] = line.children;
    n.textContent = row?.n ?? "";
    check.textContent = row?.check ?? "";
    change.textContent = row?.change ?? "";
    bits.replaceChildren();
    count.replaceChildren();
    if (!row) return;
    // Mark the last bits, which decide what happens.
    const looked = document.createElement("mark");
    looked.textContent = row.bits.slice(-row.look);
    bits.append(row.bits.slice(0, -row.look), looked);
    const total = document.createElement("span");
    total.textContent = row.count ?? "";
    total.classList.toggle("is-counted", Boolean(row.counted));
    count.append(total);
  });
  byId("trace-end").firstElementChild.classList.toggle("is-now", Boolean(step.done));
  byId("end-n").textContent = step.done ? "0" : "";
  byId("end-text").textContent = step.done ? "Loop stops, return" : "";
  byId("end-count").textContent = step.done ? step.count : "";
}

const showSteps = mountPlayer(setScene(check(EXAMPLE).input), draw);

mountInput({
  example: EXAMPLE,
  random: () => String(5 + Math.floor(Math.random() * (MOST - 4))),
  check,
  read: () => byId("own-input").value,
  write: (text) => { byId("own-input").value = text; },
  run: (input, play) => showSteps(setScene(input), play),
});
