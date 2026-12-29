import { initTheme } from "./theme.js";

const STEP_MS = 1700;
const SPEEDS = [1, 2, 0.5];
const byId = (id) => document.getElementById(id);

// Runs the step controls shared by every page in problems/.
// Each step needs `lines` (1-based lines of the solution), `text`, and `values`.
// A step with a longer caption can set `ms` to stay on screen longer.
// `draw(step)` updates the picture for that problem.
// Returns a function that swaps in another input's steps and starts from the first one.
// It plays them right away when `play` is true, unless the visitor asked for reduced motion.
// Pass `nextCode` when the page has a second solution to light up instead.
export function mountPlayer(steps, draw) {
  let last = steps.length - 1;
  let code = byId("code");
  let lines = [...code.querySelectorAll(".line")];
  let index = 0;
  let speed = 0;
  let timer = 0;

  function show() {
    const step = steps[index];
    const position = `Step ${index + 1} of ${steps.length}`;
    draw(step);
    lines.forEach((line, i) => line.classList.toggle("is-on", step.lines.includes(i + 1)));
    followCode();
    byId("values").replaceChildren(...step.values.map((text) => {
      const chip = document.createElement("span");
      chip.textContent = text;
      return chip;
    }));
    byId("caption").textContent = step.text;
    byId("count").textContent = position;
    byId("step").value = String(index);
    byId("step").setAttribute("aria-valuetext", position);
    byId("prev").disabled = index === 0;
    byId("next").disabled = index === last;
    byId("play").disabled = last === 0;
    byId("play").textContent = timer ? "Pause" : index === last && last > 0 ? "Replay" : "Play";
  }

  // Keeps the running lines in view when the code box is shorter than the code.
  function followCode() {
    const box = code.parentElement;
    if (box.scrollHeight <= box.clientHeight) return;
    const on = lines.filter((line) => line.classList.contains("is-on"));
    if (!on.length) return;
    const top = on[0].offsetTop;
    const bottom = on[on.length - 1].offsetTop + on[on.length - 1].offsetHeight;
    if (top < box.scrollTop || bottom > box.scrollTop + box.clientHeight) {
      box.scrollTop = (top + bottom - box.clientHeight) / 2;
    }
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
    }, (steps[index].ms ?? STEP_MS) / SPEEDS[speed]);
  }

  function goTo(next) {
    stop();
    index = Math.min(last, Math.max(0, next));
    show();
  }

  function start() {
    if (index === last) index = 0;
    byId("caption").setAttribute("aria-live", "off");
    schedule();
    show();
  }

  byId("play").addEventListener("click", () => {
    if (timer) goTo(index);
    else start();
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

  byId("step").max = String(last);
  initTheme();
  show();

  return (nextSteps, play = false, nextCode = code) => {
    steps = nextSteps;
    code = nextCode;
    lines = [...code.querySelectorAll(".line")];
    last = steps.length - 1;
    byId("step").max = String(last);
    goTo(0);
    if (play && last > 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) start();
  };
}

export function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}
