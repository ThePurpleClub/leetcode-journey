import { mountPlayer, svg } from "./explain-player.js";
import { mountInput, problem, shorten } from "./explain-input.js";

const MOST = 6;
const LINE_Y = 233;
const CART_Y = 368;
const byId = (id) => document.getElementById(id);

// Robot names in starting order: m A's, then n B's, then k C's.
function robotNames({ m, n, k }) {
  const team = (letter, size) => Array.from({ length: size }, (_, i) => letter + (i + 1));
  return [...team("A", m), ...team("B", n), ...team("C", k)];
}

// Same as findCorrectRobot() in the Java: which robot belongs in this spot?
function correctRobotFor({ m, n, k }, spot) {
  if (spot < k) return spot + m + n;
  if (spot < k + n) return spot - k + m;
  return spot - k - n;
}

// Runs the Java solution and records one frame per visible move.
// `lines` are the 1-based lines of the solution shown on the page.
// `at[r]` is the spot robot r stands in, or "cart".
function buildSteps(sizes) {
  const steps = [];
  const names = robotNames(sizes);
  const findCorrectRobot = (position) => correctRobotFor(sizes, position);
  const at = names.map((_, robot) => robot);
  const sorted = names.map(() => false);
  const home = names.map(() => false);
  let moves = 0;
  const value = (label, robot) => `${label} = ${robot} (${names[robot]})`;
  const add = (lines, text, values, { here = -1, empty = -1, asked = "?", hopper = -1 } = {}) => steps.push({
    lines, text, moves, here, empty, asked, hopper, index: steps.length,
    at: [...at], sorted: [...sorted], home: [...home],
    values: [...values, `moves = ${moves}`],
  });

  add([5, 6, 7, 9, 10, 13], `There ${names.length === 1 ? "is 1 robot" : `are ${names.length} robots`} in line and no moves yet. The code calls each robot by the spot it starts in, so ${names[0]} is robot 0.`,
    [`totalRobots = ${names.length}`]);

  for (let position = 0; position < names.length; position += 1) {
    const round = `position = ${position}`;
    if (sorted[position]) {
      add([15, 17, 18], `Spot ${position} is already sorted, so skip it.`, [round, `sorted[${position}] = true`], { here: position });
      continue;
    }
    const owner = findCorrectRobot(position);
    if (owner === position) {
      home[position] = true;
      add([15, 22, 23], `${names[position]} already stands where it belongs, in spot ${position}, so skip it.`, [round, value("findCorrectRobot(position)", owner)], { here: position });
      continue;
    }
    add([15, 22], `Look at spot ${position}. ${names[position]} stands here, but ${names[owner]} belongs here. So ${names[position]} has to move.`,
      [round, value("findCorrectRobot(position)", owner)], { here: position });

    const robotOnCart = position;
    let emptySpot = position;
    at[robotOnCart] = "cart";
    moves += 1;
    const state = () => [round, value("robotOnCart", robotOnCart), `emptySpot = ${emptySpot}`];
    add([27, 28, 31], `Every spot is full, so ${names[robotOnCart]} gets on the cart. That is 1 move, and spot ${emptySpot} is now empty.`, state(), { empty: emptySpot });

    // The Java looks up the next robot in two places: before the loop, then at the end of each round.
    let correctRobot = findCorrectRobot(emptySpot);
    let lookup = 34;
    while (correctRobot !== robotOnCart) {
      add([lookup, 37], `Who belongs in empty spot ${emptySpot}? ${names[correctRobot]}. It is not the robot on the cart, so keep going.`,
        [...state(), value("correctRobot", correctRobot)], { empty: emptySpot, asked: names[correctRobot] });
      const target = emptySpot;
      at[correctRobot] = target;
      sorted[target] = true;
      home[correctRobot] = true;
      moves += 1;
      emptySpot = correctRobot;
      add([39, 42, 45], `${names[correctRobot]} goes to spot ${target}. That is 1 more move. Its old spot, spot ${emptySpot}, is now empty.`,
        [...state(), value("correctRobot", correctRobot)], { empty: emptySpot, hopper: correctRobot });
      correctRobot = findCorrectRobot(emptySpot);
      lookup = 48;
    }
    add([lookup, 37], `Who belongs in empty spot ${emptySpot}? ${names[correctRobot]}, the robot on the cart. So the loop stops.`,
      [...state(), value("correctRobot", correctRobot)], { empty: emptySpot, asked: names[correctRobot] });

    at[robotOnCart] = emptySpot;
    sorted[emptySpot] = true;
    home[robotOnCart] = true;
    moves += 1;
    add([52, 53], `${names[robotOnCart]} leaves the cart and goes home to spot ${emptySpot}. That is 1 more move.`, state());
  }
  add([56], `Every robot is where the boss wants it. Return moves, which is ${moves}.`, []);
  return steps;
}

const teamClass = (name) => "team-" + name[0].toLowerCase();

function robotNode(name) {
  return svg("g", { class: "robot " + teamClass(name) }, [
    svg("g", { class: "hop" }, [
      svg("path", { class: "wire", d: "M0 -74V-82" }),
      svg("circle", { class: "tip", cx: 0, cy: -84, r: 4 }),
      svg("path", { class: "arms" }),
      svg("circle", { class: "hands", cx: -29, r: 5.5 }),
      svg("circle", { class: "hands", cx: 29, r: 5.5 }),
      svg("path", { class: "legs", d: "M-9 -24V-4M9 -24V-4" }),
      svg("path", { class: "feet", d: "M-16 -2H-5M5 -2H16" }),
      svg("rect", { x: -16, y: -76, width: 32, height: 23, rx: 7 }),
      svg("circle", { class: "eyes", cx: -6, cy: -66, r: 3 }),
      svg("circle", { class: "eyes", cx: 6, cy: -66, r: 3 }),
      svg("path", { class: "mouth" }),
      svg("rect", { x: -20, y: -51, width: 40, height: 30, rx: 7 }),
      svg("text", { x: 0, y: -29 }, [name]),
    ]),
  ]);
}

let names = [];
let wanted = [];
let spots = [];
let robots = [];
let spotGap = 88;
let center = 230;
const spotX = (spot) => center + (spot - (names.length - 1) / 2) * spotGap;

// Draws the board, the spots, and the robots for one example.
function setScene(sizes, answer) {
  const { m, n, k } = sizes;
  names = robotNames(sizes);
  wanted = names.map((_, spot) => names[correctRobotFor(sizes, spot)]);
  spotGap = names.length > 5 ? 80 : 88;
  const width = Math.max(460, names.length * spotGap + 20);
  center = width / 2;
  byId("stage").setAttribute("viewBox", `0 0 ${width} 396`);
  byId("middle").setAttribute("transform", `translate(${center - 230} 0)`);
  const isExample = buttons.some((button) => button.dataset.case === `${m},${n},${k}`);
  byId("example").textContent = `${isExample ? "Example" : "Your input"}: m = ${m}, n = ${n}, k = ${k}. Output: ${answer}.`;
  byId("teams").replaceChildren(...[["A", "m", m], ["B", "n", n], ["C", "k", k]].map(([team, letter, size]) => {
    const chip = document.createElement("span");
    const count = document.createElement("b");
    chip.className = teamClass(team);
    count.textContent = `${letter} = ${size}`;
    chip.append(count, ` ${team} ${size === 1 ? "robot" : "robots"}`);
    return chip;
  }));

  spots = wanted.map((name, spot) => {
    const x = spotX(spot);
    return svg("g", { class: "spot" }, [
      svg("g", { class: "wanted " + teamClass(name) }, [
        svg("rect", { x: x - 26, y: 26, width: 52, height: 28, rx: 8 }),
        svg("text", { x, y: 46 }, [name]),
      ]),
      svg("g", { class: "gap" }, [
        svg("rect", { x: x - 29, y: 152, width: 58, height: 78, rx: 12 }),
        svg("text", { x, y: 197 }),
      ]),
      svg("rect", { class: "floor", x: x - spotGap / 2 + 6, y: 234, width: spotGap - 12, height: 8, rx: 4 }),
      svg("text", { class: "spot-name", x, y: 262 }),
    ]);
  });
  let first = 0;
  const brackets = [["C", "k", k], ["B", "n", n], ["A", "m", m]].filter(([, , size]) => size > 0).map(([team, letter, size]) => {
    const left = spotX(first) - 26;
    const right = spotX(first + size - 1) + 26;
    first += size;
    return svg("g", { class: "bracket " + teamClass(team) }, [
      svg("path", { d: `M${left} 60V67H${right}V60` }),
      svg("text", { x: (left + right) / 2, y: 86 }, [`${letter} = ${size}`]),
    ]);
  });
  robots = names.map(robotNode);
  byId("spots").replaceChildren(...spots, ...brackets);
  byId("robots").replaceChildren(...robots);
}

function draw(step) {
  spots.forEach((node, spot) => {
    node.classList.toggle("is-here", spot === step.here || spot === step.empty);
    node.classList.toggle("is-empty", spot === step.empty);
    node.classList.toggle("is-done", step.sorted[spot]);
    node.querySelector(".gap text").textContent = step.asked;
    node.querySelector(".spot-name").textContent = (step.sorted[spot] ? "✓ " : "") + "spot " + spot;
  });
  robots.forEach((node, robot) => {
    const inCart = step.at[robot] === "cart";
    const happy = step.home[robot];
    const x = inCart ? center : spotX(step.at[robot]);
    node.style.transform = `translate(${x}px, ${inCart ? CART_Y : LINE_Y}px)`;
    // Two identical animations take turns, so back-to-back hops both play.
    node.firstChild.setAttribute("class", robot === step.hopper ? "hop-" + (step.index % 4 < 2 ? 1 : 2) : "hop");
    node.querySelector(".arms").setAttribute("d", happy ? "M-19 -45L-29 -60M19 -45L29 -60" : "M-19 -45L-29 -33M19 -45L29 -33");
    node.querySelector(".mouth").setAttribute("d", happy ? "M-5 -60Q0 -56 5 -60" : "M-4 -59H4");
    node.querySelectorAll(".hands").forEach((hand) => hand.setAttribute("cy", happy ? -63 : -30));
  });
  const rider = names[step.at.indexOf("cart")];
  byId("cart-name").textContent = rider ? "cart: " + rider : "cart";
  byId("move-count").textContent = String(step.moves);
  const line = names.map((_, spot) => names[step.at.indexOf(spot)] ?? "empty").join(", ");
  byId("stage").setAttribute("aria-label", `Line now: ${line}. Cart: ${rider ?? "empty"}. Moves: ${step.moves}. The boss wants: ${wanted.join(", ")}.`);
}

function check(entry) {
  const sizes = {};
  for (const [letter, team] of [["m", "A"], ["n", "B"], ["k", "C"]]) {
    const text = entry[letter].trim();
    if (!text) return problem(`Team ${team} is blank.`, "Type a number, or 0 to leave that team out.");
    if (!/^\d+$/.test(text)) {
      return problem(`"${shorten(text)}" won't work for team ${team}.`, /^-\d+$/.test(text)
        ? "A team can't have fewer than 0 robots."
        : "Use a whole number, like 2.");
    }
    sizes[letter] = Number(text);
  }
  const total = sizes.m + sizes.n + sizes.k;
  if (total === 0) return problem("There are no robots.", "Give at least one team a robot.");
  if (total > MOST) {
    return problem(`${total > 9999 ? "That is too many robots." : `That is ${total} robots.`} The stage only has room for ${MOST}.`, "Your Java can handle more, but try smaller teams here.");
  }
  return { input: sizes };
}

const entryFor = (sizes) => ({ m: String(sizes[0]), n: String(sizes[1]), k: String(sizes[2]) });

function random() {
  const sizes = [1, 1, 1];
  for (let extra = Math.floor(Math.random() * (MOST - 2)); extra > 0; extra -= 1) sizes[Math.floor(Math.random() * 3)] += 1;
  return entryFor(sizes);
}

const buttons = [...document.querySelectorAll("[data-case]")];
const caseEntry = (button) => entryFor(button.dataset.case.split(","));

function loadSizes(sizes) {
  const steps = buildSteps(sizes);
  buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.case === `${sizes.m},${sizes.n},${sizes.k}`)));
  setScene(sizes, steps[steps.length - 1].moves);
  return steps;
}

const example = caseEntry(buttons[1]);
const showSteps = mountPlayer(loadSizes(check(example).input), draw);
const load = mountInput({
  example,
  random,
  check,
  read: () => ({ m: byId("own-m").value, n: byId("own-n").value, k: byId("own-k").value }),
  write: (entry) => { for (const letter of ["m", "n", "k"]) byId("own-" + letter).value = entry[letter]; },
  run: (sizes, play) => showSteps(loadSizes(sizes), play),
});
buttons.forEach((button) => button.addEventListener("click", () => load(caseEntry(button))));
