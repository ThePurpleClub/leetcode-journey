import { svg } from "./explain-player.js";
import { correctRobotFor, robotNames, robotNode } from "./explain-robots.js";

const stage = document.getElementById("formula-stage");
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// Which cart trip moves each robot. 0 means the robot never moves.
function cartTrips(sizes) {
  const trips = robotNames(sizes).map(() => -1);
  let trip = 0;
  trips.forEach((_, first) => {
    if (trips[first] !== -1) return;
    if (correctRobotFor(sizes, first) === first) {
      trips[first] = 0;
      return;
    }
    trip += 1;
    for (let spot = first; trips[spot] === -1; spot = correctRobotFor(sizes, spot)) trips[spot] = trip;
  });
  return trips;
}

// Runs solution 2 and records one frame per visible step.
// `lines` are the 1-based lines of that solution on the page.
export function buildFormulaSteps(sizes) {
  const { m, n, k } = sizes;
  const steps = [];
  const total = m + n + k;
  const trips = cartTrips(sizes);
  const tripTags = trips.map((trip) => (trip ? `trip ${trip}` : "stays"));
  const inputs = [`m = ${m}`, `n = ${n}`, `k = ${k}`];
  const add = (lines, text, values, picture = {}) => steps.push({ lines, text, values, tags: [], sum: [], ...picture });

  const spotTags = trips.map((trip) => (trip ? "wrong spot" : "stays"));
  if (m === k) {
    add([3], `Are teams A and C the same size? Yes, both have ${m}.${n > 0 ? " So team B is already in the right place." : ""}`,
      [...inputs, "m == k is true"], { tags: spotTags });
    add([4], m === 0
      ? "There is no team A or C to swap, so nobody moves. Return 3 × 0 = 0."
      : `Each A swaps with a C: A gets on the cart, C takes its spot, then A takes C's old spot. That is 3 moves for each swap. Return 3 × ${m} = ${3 * m}.`,
    inputs, { tags: spotTags, sum: [[3, "moves a swap"], "×", [m, m === 1 ? "swap" : "swaps"], "=", [3 * m, "moves"]], moves: 3 * m });
    return steps;
  }

  add([3], `Are teams A and C the same size? No, ${m} and ${k}. So every robot is in the wrong spot.`,
    [...inputs, "m == k is false"], { tags: spotTags });
  const sum = (count, answer) => [[total, "one each"], "+", [count, count === 1 ? "cart trip" : "cart trips"], "=", [answer, "moves"]];
  let a = m + n;
  let b = n + k;
  add([7], `Each of the ${total} robots moves once: m + n + k = ${total}. Each cart trip adds 1 more move. To count the trips, call gcd(${a}, ${b}).`,
    [...inputs, `m + n = ${a}`, `n + k = ${b}`], { tags: spotTags, sum: sum("?", "?"), a, b });

  while (b !== 0) {
    const left = a % b;
    const fits = Math.floor(a / b);
    add([12], `b is ${b}, not 0, so keep going. ${fits === 0
      ? `A group of ${b} doesn't fit into ${a}, so ${a === 1 ? "the 1 is" : `all ${a} are`} left over.`
      : `You can make ${plural(fits, "group")} of ${b} from ${a}, with ${left} left over.`}`,
    [`a = ${a}`, `b = ${b}`, `a % b = ${left}`], { sum: sum("?", "?"), a, b, left });
    const temp = b;
    b = left;
    a = temp;
    add([13, 14, 15], `The old b moves up to a, so a = ${a}. The leftover becomes the new b, so b = ${b}.`,
      [`temp = ${temp}`, `a = ${a}`, `b = ${b}`], { sum: sum("?", "?"), a, b });
  }
  add([12], "b is 0 now, so the loop stops.", [`a = ${a}`, "b = 0"], { sum: sum("?", "?"), a, b });
  add([18], `Return a, which is ${a}. So the robots need ${plural(a, "cart trip")}.`, [`a = ${a}`, "b = 0"],
    { sum: sum(a, "?"), a, b, tags: tripTags });
  add([7], `${total} + ${a} = ${total + a}. Return ${total + a}. The labels show which cart trip moves each robot.`,
    [...inputs, `gcd(${m + n}, ${n + k}) = ${a}`], { sum: sum(a, total + a), a: m + n, b: n + k, tags: tripTags, moves: total + a });
  return steps;
}

let tags = [];
let sumGroup = null;
let boxGroup = null;
let center = 230;

export function setFormulaScene(sizes) {
  const names = robotNames(sizes);
  const gap = names.length > 5 ? 80 : 88;
  const width = Math.max(460, names.length * gap + 20);
  center = width / 2;
  const x = (spot) => center + (spot - (names.length - 1) / 2) * gap;
  stage.setAttribute("viewBox", `0 0 ${width} ${sizes.m === sizes.k ? 226 : 346}`);
  const robots = names.map((name, robot) => {
    const node = robotNode(name);
    node.setAttribute("transform", `translate(${x(robot)} 100)`);
    node.querySelector(".arms").setAttribute("d", "M-19 -45L-29 -33M19 -45L29 -33");
    node.querySelector(".mouth").setAttribute("d", "M-4 -59H4");
    node.querySelectorAll(".hands").forEach((hand) => hand.setAttribute("cy", -30));
    return node;
  });
  tags = names.map((_, robot) => svg("text", { class: "tag", x: x(robot), y: 124 }));
  sumGroup = svg("g");
  boxGroup = svg("g");
  stage.replaceChildren(...robots, ...tags, sumGroup, boxGroup);
}

// One row of boxes, with the last `left` of them marked as left over.
function boxRow(letter, count, y, left = 0) {
  const start = center - 180;
  return [
    svg("text", { class: "row-name", x: start, y: y + 26 }, [`${letter} = ${count}`]),
    ...Array.from({ length: count }, (_, i) => svg("rect", {
      class: "cell" + (i >= count - left ? " is-left" : ""), x: start + 88 + i * 46, y, width: 40, height: 38, rx: 8,
    })),
  ];
}

export function drawFormula(step) {
  tags.forEach((tag, robot) => { tag.textContent = step.tags[robot] ?? ""; });
  sumGroup.replaceChildren(...step.sum.flatMap((part, i) => {
    const x = center + (i - 2) * 76;
    if (typeof part === "string") return [svg("text", { class: "sum-sign", x, y: 182 }, [part])];
    return [
      svg("text", { class: "sum-number", x, y: 184 }, [String(part[0])]),
      svg("text", { class: "tag", x, y: 208 }, [part[1]]),
    ];
  }));
  boxGroup.replaceChildren(...(step.a === undefined ? [] : [...boxRow("a", step.a, 240, step.left), ...boxRow("b", step.b, 292)]));
  const parts = step.sum.map((part) => (typeof part === "string" ? part : `${part[0]} ${part[1]}`)).join(" ");
  const boxes = step.a === undefined ? "" : ` a is ${step.a} and b is ${step.b}.`;
  stage.setAttribute("aria-label", `The robots in their starting line.${parts ? ` ${parts}.` : ""}${boxes}`);
}
