import { mountPlayer } from "./explain-player.js";
import { mountInput, problem, shorten } from "./explain-input.js";

const EXAMPLE = "{[]()}";
const MOST = 10;
const PARTNER = { ")": "(", "]": "[", "}": "{" };
const OPENING = Object.values(PARTNER);
const byId = (id) => document.getElementById(id);

// Runs the Java solution. An opening bracket takes one step: push it.
// A closing bracket takes two: look up its partner, then pop the top and compare.
// `lines` are the 1-based lines of the solution shown on the page.
// `marks` says how to color each bracket of the string, and `stack` holds the brackets, bottom first.
function buildSteps(s) {
  const steps = [];
  const stack = [];
  const places = [];
  const marks = Array(s.length).fill("");
  const add = (lines, text, values, extra = {}) => steps.push({
    lines, text, values, stack: [...stack], marks: [...marks], ms: 2600, ...extra,
  });

  add([3, 4, 7, 8, 9], "Start with an empty stack. The hash map pairs each closing bracket with its opening one.", [`s = "${s}"`]);
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const now = [`i = ${i}`, `c = '${c}'`];
    if (OPENING.includes(c)) {
      stack.push(c);
      places.push(i);
      marks[i] = "is-open";
      add([11, 12, 14, 15], `${c} is an opening bracket, so push it on top of the stack.`, now, { here: i, pushed: true });
      continue;
    }

    const wanted = PARTNER[c];
    add([11, 12, 14, 16], `${c} is a closing bracket. Its partner is ${wanted}, so ${wanted} should be on top of the stack.`, now, { here: i, key: c });
    if (!stack.length) {
      marks[i] = "is-wrong";
      add([18, 20], `The stack is empty, so there is nothing for ${c} to close. Return false.`, [...now, "stack.isEmpty() = true"], { here: i, key: c });
      return steps;
    }

    const popped = stack.pop();
    const place = places.pop();
    const compared = [...now, `hash.get(c) = '${wanted}'`, `stack.pop() = '${popped}'`];
    if (popped !== wanted) {
      marks[i] = marks[place] = "is-wrong";
      add([18, 19, 20], `Pop the top. It is ${popped}, not ${wanted}, so ${c} can't close it. Return false.`, compared, { here: i, key: c });
      return steps;
    }
    marks[i] = marks[place] = "is-matched";
    add([18, 19], `Pop the top. It is ${popped}, so ${popped} and ${c} match. Keep going.`, compared, { here: i, key: c });
  }
  add([11, 25], stack.length
    ? `The string is finished, but ${stack.join(" ")} ${stack.length === 1 ? "was" : "were"} never closed. Return false.`
    : "The string is finished and the stack is empty, so every bracket was closed. Return true.",
  [`stack.isEmpty() = ${!stack.length}`]);
  return steps;
}

function check(text) {
  const entry = text.replace(/^\s*(s\s*=)?|["'\s;]/gi, "");
  if (!entry) return problem("There are no brackets yet.", "Type some, like ([]).");
  const other = entry.match(/[^()[\]{}]/u);
  if (other) return problem(`"${shorten(other[0])}" isn't one of the brackets.`, "Use only ( ) [ ] { }.");
  if (entry.length > MOST) return problem(`${entry.length} brackets won't fit the picture.`, `Your Java can handle them, but try ${MOST} or fewer here.`);
  return { input: entry };
}

// Two to four pairs that match, with one bracket swapped about half the time.
function randomBrackets() {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  let s = "";
  for (let pairs = pick([2, 3, 4]); pairs > 0; pairs--) {
    const [close, open] = pick(Object.entries(PARTNER));
    s = pick([open + s + close, s + open + close]);
  }
  if (Math.random() < 0.5) return s;
  const at = Math.floor(Math.random() * s.length);
  return s.slice(0, at) + pick([..."()[]{}"].filter((c) => c !== s[at])) + s.slice(at + 1);
}

// The stack is as tall as it will ever need to be, so the page doesn't move as it fills.
function setScene(s) {
  const steps = buildSteps(s);
  byId("stack").style.setProperty("--deepest", Math.max(3, ...steps.map((step) => step.stack.length)));
  byId("brackets").replaceChildren(...[...s].map((c, i) => {
    const item = document.createElement("li");
    const bracket = document.createElement("b");
    const place = document.createElement("small");
    bracket.textContent = c;
    place.textContent = i;
    item.append(bracket, place);
    return item;
  }));
  byId("example").textContent = `${s === EXAMPLE ? "Example" : "Your brackets"}: s = "${s}"`;
  return steps;
}

function draw(step) {
  [...byId("brackets").children].forEach((item, i) => {
    item.className = step.marks[i];
    item.classList.toggle("is-here", i === step.here);
  });
  const items = step.stack.map((c) => {
    const item = document.createElement("li");
    item.textContent = c;
    return item;
  }).reverse();
  if (items.length) {
    items[0].classList.add("is-top");
    items[0].classList.toggle("is-new", Boolean(step.pushed));
  } else {
    const blank = document.createElement("li");
    blank.className = "is-blank";
    blank.textContent = "empty";
    items.push(blank);
  }
  byId("stack").replaceChildren(...items);
  for (const pair of byId("pairs").children) pair.classList.toggle("is-read", pair.dataset.key === step.key);
}

const showSteps = mountPlayer(setScene(EXAMPLE), draw);

const load = mountInput({
  example: EXAMPLE,
  random: randomBrackets,
  check,
  read: () => byId("own-input").value,
  write: (text) => { byId("own-input").value = text; },
  run: (input, play) => showSteps(setScene(input), play),
});
document.querySelectorAll("#own [data-case]").forEach((button) => {
  button.addEventListener("click", () => load(button.dataset.case, true));
});
