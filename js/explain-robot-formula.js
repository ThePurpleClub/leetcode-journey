import { svg } from "./explain-player.js";
import { correctRobotFor, poseRobot, robotNames, robotNode } from "./explain-robots.js";

const STEP_MS = 3400;
const WAIT_Y = 112;
const SEAT_Y = 284;
const stage = document.getElementById("formula-stage");
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
const list = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);
const robotList = (seats) => `${seats.length === 1 ? "robot" : "robots"} ${list(seats)}`;

// The number each robot wears: the seat it wants, counting from 1.
function wantedSeats(sizes) {
  const seats = [];
  robotNames(sizes).forEach((_, spot) => { seats[correctRobotFor(sizes, spot)] = spot + 1; });
  return seats;
}

// Groups of robots that sit in each other's seats. A robot already in its own seat is in no group.
function findMixUps(sizes) {
  const seen = new Set();
  const groups = [];
  robotNames(sizes).forEach((_, first) => {
    const group = [];
    for (let robot = first; !seen.has(robot); robot = correctRobotFor(sizes, robot)) {
      seen.add(robot);
      group.push(robot);
    }
    if (group.length > 1) groups.push(group);
  });
  return groups;
}

// Shows the moves that solution 2 counts, then runs its code.
// `lines` are the 1-based lines of that solution on the page.
// `at[r]` is the seat robot r is in, counting from 0, or "waiting".
export function buildFormulaSteps(sizes) {
  const { m, n, k } = sizes;
  const total = m + n + k;
  const seats = wantedSeats(sizes);
  const mixUps = findMixUps(sizes);
  const mixUpOf = seats.map((_, robot) => mixUps.findIndex((group) => group.includes(robot)));
  const start = seats.map((_, robot) => robot);
  const inputs = [`m = ${m}`, `n = ${n}`, `k = ${k}`];
  const steps = [];
  let at = [...start];
  let sat = 0;
  let aside = 0;
  const add = (lines, text, values, { hopper = -1, colors = false } = {}) => steps.push({
    lines, text, values, hopper, index: steps.length, ms: STEP_MS, at: [...at], sat, aside,
    home: at.map((seat, robot) => seat === seats[robot] - 1), mixUps: colors ? mixUpOf : [],
  });

  // Plays every move: one robot steps aside, the others sit, then it sits.
  function seatEveryone(line) {
    mixUps.forEach((group, round) => {
      const waiting = group[0];
      let free = waiting;
      at[waiting] = "waiting";
      aside += 1;
      add([line], `Robot ${seats[waiting]} steps aside, because ${round === 0 ? "every seat is taken" : "every seat is taken again"}. Now seat ${free + 1} is free.`, inputs);
      for (const robot of group.slice(1)) {
        at[robot] = free;
        sat += 1;
        add([line], `Robot ${seats[robot]} sits in seat ${free + 1}. Now seat ${robot + 1} is free.`, inputs, { hopper: robot });
        free = robot;
      }
      at[waiting] = free;
      sat += 1;
      const left = mixUps.slice(round + 1).flat().map((robot) => seats[robot]).sort((a, b) => a - b);
      add([line], `Robot ${seats[waiting]} sits in seat ${free + 1}. ${left.length
        ? `But ${robotList(left)} are still in the wrong seats.`
        : "Everyone is in the right seat."}`, inputs);
    });
  }

  add([2], "Each robot wears the number of the seat it wants. Get everyone into the right seat in as few moves as possible.", inputs);

  if (m === k) {
    if (m === 0) {
      add([3], "Are teams A and C the same size? Yes, both have 0. Team B is already in the right seats.", [...inputs, "m == k is true"]);
      add([4], "Nobody has to move. Return 3 × 0 = 0.", inputs);
    } else {
      add([3], `Are teams A and C the same size? Yes, both have ${m}. ${n > 0 ? "So team B is already in the right seats, and each A just swaps with a C." : "So each A just swaps with a C."}`,
        [...inputs, "m == k is true"]);
      seatEveryone(4);
      add([4], `Each swap took 3 moves: one steps aside, the other sits, then the first sits. With ${plural(m, "swap")}, return 3 × ${m} = ${3 * m}.`, inputs);
    }
    steps[steps.length - 1].moves = 3 * m;
    return steps;
  }

  add([3], `Are teams A and C the same size? No, ${m} and ${k}. So every robot is in the wrong seat. Let's watch them fix it.`, [...inputs, "m == k is false"]);
  seatEveryone(7);
  const count = mixUps.length;
  add([7], `All ${total} robots sat down once. That is m + n + k = ${total}. Someone also stepped aside ${count === 1 ? "1 time" : `${count} times`}, so it took ${total + count} moves.`, inputs);

  at = [...start];
  const groups = mixUps.map((group) => group.map((robot) => seats[robot]).sort((a, b) => a - b));
  add([7], count === 1
    ? "Why did someone step aside only once? Go back to the start. All the robots are in 1 big mix-up, and each mix-up needs one robot to step aside."
    : `Why did someone step aside ${count} times? Go back to the start. There are ${count} separate mix-ups: ${groups.map(robotList).join(", and ")}. Each one needs one robot to step aside.`,
  inputs, { colors: true });

  let a = m + n;
  let b = n + k;
  const trips = [[m, "A", n + k], [n, "B", Math.abs(k - m)], [k, "C", m + n]].filter(([size]) => size > 0);
  add([7], `The code counts mix-ups without moving anyone. ${trips.map(([, team, far], i) => `${i ? "" : "Team "}${team} is ${plural(far, "seat")} away`).join(", ")}. The biggest number that divides ${trips.length === 2 ? "both" : "them all"} is the number of mix-ups. gcd finds it.`,
    [...inputs, `m + n = ${a}`, `n + k = ${b}`], { colors: true });

  for (let round = 0; b !== 0; round += 1) {
    const temp = b;
    const left = a % b;
    const text = `${round === 0 ? "gcd divides a by b and keeps what is left over" : "b is not 0, so divide again"}: ${a} ÷ ${b} leaves ${left}. Now a is ${temp} and b is ${left}.`;
    b = left;
    a = temp;
    add([12, 13, 14, 15], text, [`temp = ${temp}`, `a = ${a}`, `b = ${b}`], { colors: true });
  }
  add([12, 18], `b is 0, so stop. The answer is a, which is ${a}. That is ${plural(a, "mix-up")}, so someone steps aside ${a === 1 ? "1 time" : `${a} times`}.`,
    [`a = ${a}`, "b = 0"], { colors: true });
  at = seats.map((seat) => seat - 1);
  add([7], `${total} sat down + ${a} stepped aside = ${total + a} moves. Return ${total + a}.`, [...inputs, `gcd(${m + n}, ${n + k}) = ${a}`]);
  steps[steps.length - 1].moves = total + a;
  return steps;
}

let seats = [];
let frames = [];
let robots = [];
let sumGroup = null;
let center = 230;
let gap = 88;
const seatX = (seat) => center + (seat - (seats.length - 1) / 2) * gap;

export function setFormulaScene(sizes) {
  seats = wantedSeats(sizes);
  gap = seats.length > 5 ? 80 : 88;
  const width = Math.max(460, seats.length * gap + 20);
  center = width / 2;
  stage.setAttribute("viewBox", `0 0 ${width} 414`);
  frames = seats.map((_, seat) => svg("g", { class: "seat" }, [
    svg("rect", { x: seatX(seat) - 37, y: SEAT_Y - 98, width: 74, height: 104, rx: 12 }),
    svg("text", { class: "spot-name", x: seatX(seat), y: SEAT_Y + 28 }, [`seat ${seat + 1}`]),
    svg("text", { class: "mix-name", x: seatX(seat), y: SEAT_Y + 50 }),
  ]));
  robots = robotNames(sizes).map((name, robot) => {
    const node = robotNode(name);
    node.querySelector("text").textContent = String(seats[robot]);
    return node;
  });
  sumGroup = svg("g");
  stage.replaceChildren(
    svg("rect", { class: "waiting", x: center - 40, y: WAIT_Y - 98, width: 80, height: 104, rx: 12 }),
    svg("text", { class: "spot-name", x: center + 100, y: WAIT_Y - 42 }, ["waiting spot"]),
    ...frames, ...robots, sumGroup,
  );
}

export function drawFormula(step) {
  robots.forEach((node, robot) => {
    const waiting = step.at[robot] === "waiting";
    node.style.transform = `translate(${waiting ? center : seatX(step.at[robot])}px, ${waiting ? WAIT_Y : SEAT_Y}px)`;
    // Two identical animations take turns, so back-to-back hops both play.
    node.firstChild.setAttribute("class", robot === step.hopper ? `hop-${1 + (step.index % 2)}` : "hop");
    poseRobot(node, step.home[robot]);
  });
  frames.forEach((node, seat) => {
    const mixUp = step.mixUps[step.at.indexOf(seat)] ?? -1;
    node.setAttribute("class", "seat" + (mixUp < 0 ? "" : ` mix-${mixUp + 1}`) + (step.home[step.at.indexOf(seat)] ? " is-done" : ""));
    node.querySelector(".mix-name").textContent = mixUp < 0 ? "" : `mix-up ${mixUp + 1}`;
  });
  const sum = [[step.sat, "sat down"], "+", [step.aside, "stepped aside"], "=", [step.sat + step.aside, "moves"]];
  sumGroup.replaceChildren(...sum.flatMap((part, i) => {
    const x = center + (i - 2) * 80;
    if (typeof part === "string") return [svg("text", { class: "sum-sign", x, y: 376 }, [part])];
    return [
      svg("text", { class: "sum-number", x, y: 380 }, [String(part[0])]),
      svg("text", { class: "tag", x, y: 404 }, [part[1]]),
    ];
  }));
  const line = seats.map((_, seat) => {
    const robot = step.at.indexOf(seat);
    return `seat ${seat + 1} has ${robot < 0 ? "nobody" : `robot ${seats[robot]}`}`;
  }).join(", ");
  const waiting = step.at.indexOf("waiting");
  stage.setAttribute("aria-label", `Now ${line}. Waiting: ${waiting < 0 ? "nobody" : `robot ${seats[waiting]}`}. ${step.sat} sat down plus ${step.aside} stepped aside is ${plural(step.sat + step.aside, "move")}.`);
}
