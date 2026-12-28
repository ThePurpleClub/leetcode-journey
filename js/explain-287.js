import { initTheme } from "./theme.js";

const NUMS = [1, 3, 4, 2, 2];
const NODE_X = [45, 150, 370, 255, 520];
const STEP_MS = 1700;
const SPEEDS = [1, 2, 0.5];
const NOTES_KEY = "journey-notes-287";
const byId = (id) => document.getElementById(id);

// Runs the Java solution on NUMS and records one frame per visible move.
// `lines` are the 1-based lines of the solution shown on the page.
function buildSteps(nums) {
  const steps = [];
  let slow = nums[0];
  let fast = nums[0];
  let part = "Part 1: find a meeting point";
  const add = (lines, read, text, done = false) => steps.push({ lines, read, text, done, part, slow, fast });

  add([3, 4], 0, `Both pointers start at nums[0], which is ${slow}.`);
  let round = 0;
  do {
    round += 1;
    let from = slow;
    slow = nums[from];
    add([8], from, `Round ${round}: slow = nums[${from}] = ${slow}.`);
    from = fast;
    fast = nums[from];
    add([9], from, `Round ${round}: fast takes its first hop, nums[${from}] = ${fast}.`);
    from = fast;
    fast = nums[from];
    add([9], from, `Round ${round}: fast takes its second hop, nums[${from}] = ${fast}.`);
    add([10], -1, slow === fast
      ? `Both are at ${slow}, so the first loop ends.`
      : `slow is ${slow} and fast is ${fast}, so keep looping.`);
  } while (slow !== fast);

  part = "Part 2: find where the loop starts";
  round = 0;
  slow = nums[0];
  add([13], 0, `Slow goes back to nums[0], which is ${slow}. Fast stays at ${fast}.`);
  add([14], -1, `slow is ${slow} and fast is ${fast}, so enter the second loop.`);
  while (slow !== fast) {
    round += 1;
    let from = slow;
    slow = nums[from];
    add([15], from, `Round ${round}: slow = nums[${from}] = ${slow}.`);
    from = fast;
    fast = nums[from];
    add([16], from, `Round ${round}: fast = nums[${from}] = ${fast}. It now takes only one hop.`);
    add([14], -1, slow === fast
      ? `They meet at ${slow}, where the loop starts, so the second loop ends.`
      : `slow is ${slow} and fast is ${fast}, so keep looping.`);
  }
  add([19], -1, `Return fast, which is ${fast}. Indexes 3 and 4 both hold 2, so two arrows point to node 2.`, true);
  return steps;
}

const steps = buildSteps(NUMS);
const last = steps.length - 1;
const slots = [...byId("slots").children];
const nodes = [...document.querySelectorAll(".node")];
const lines = [...byId("code").querySelectorAll(".line")];
let index = 0;
let speed = 0;
let timer = 0;

function place(marker, node, y) {
  // Nodes 2 and 4 sit on the loop, so their labels shift aside to keep the arrows visible.
  const shift = node === 2 ? -28 : node === 4 ? 28 : 0;
  marker.style.transform = `translate(${NODE_X[node] + shift}px, ${y}px)`;
}

function show() {
  const step = steps[index];
  place(byId("slow"), step.slow, 70);
  place(byId("fast"), step.fast, 160);
  slots.forEach((slot, i) => {
    slot.classList.toggle("is-read", !step.done && i === step.read);
    slot.classList.toggle("is-answer", step.done && NUMS[i] === step.fast);
  });
  nodes.forEach((node) => node.classList.toggle("is-answer", step.done && Number(node.dataset.node) === step.fast));
  lines.forEach((line, i) => line.classList.toggle("is-on", step.lines.includes(i + 1)));
  byId("values").replaceChildren(...[step.part, "slow = " + step.slow, "fast = " + step.fast].map((text) => {
    const chip = document.createElement("span");
    chip.textContent = text;
    return chip;
  }));
  byId("caption").textContent = step.text;
  byId("count").textContent = `Step ${index + 1} of ${steps.length}`;
  byId("step").value = String(index);
  byId("step").setAttribute("aria-valuetext", `Step ${index + 1} of ${steps.length}`);
  byId("prev").disabled = index === 0;
  byId("next").disabled = index === last;
  byId("play").textContent = timer ? "Pause" : index === last ? "Replay" : "Play";
}

function stop() {
  clearTimeout(timer);
  timer = 0;
  byId("caption").setAttribute("aria-live", "polite");
}

function schedule() {
  timer = setTimeout(() => {
    index += 1;
    if (index === last) stop();
    else schedule();
    show();
  }, STEP_MS / SPEEDS[speed]);
}

function goTo(next) {
  stop();
  index = Math.min(last, Math.max(0, next));
  show();
}

byId("play").addEventListener("click", () => {
  if (timer) {
    stop();
  } else {
    if (index === last) index = 0;
    byId("caption").setAttribute("aria-live", "off");
    schedule();
  }
  show();
});
byId("prev").addEventListener("click", () => goTo(index - 1));
byId("next").addEventListener("click", () => goTo(index + 1));
byId("step").addEventListener("input", (event) => goTo(Number(event.target.value)));
byId("speed").addEventListener("click", () => {
  speed = (speed + 1) % SPEEDS.length;
  const label = SPEEDS[speed] + "×";
  byId("speed").textContent = label;
  byId("speed").setAttribute("aria-label", `Speed ${label}. Change speed`);
  if (timer) {
    clearTimeout(timer);
    schedule();
  }
});

const notes = byId("notes");
try {
  notes.value = localStorage.getItem(NOTES_KEY) || "";
} catch { /* private mode */ }
notes.addEventListener("input", () => {
  try {
    localStorage.setItem(NOTES_KEY, notes.value);
    byId("notes-hint").textContent = "Saved in this browser only.";
  } catch {
    byId("notes-hint").textContent = "This browser is blocking storage, so notes won't be saved.";
  }
});

byId("step").max = String(last);
initTheme();
show();
