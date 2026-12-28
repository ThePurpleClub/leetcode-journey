import { initTheme } from "./theme.js";

const STEP_MS = 1700;
const SPEEDS = [1, 2, 0.5];
const byId = (id) => document.getElementById(id);

// Runs the step controls shared by every page in problems/.
// Each step needs `lines` (1-based lines of the solution), `text`, and `values`.
// `draw(step)` updates the picture for that problem.
// Returns a function that swaps in another example's steps and starts from the first one.
export function mountPlayer(steps, draw) {
  let last = steps.length - 1;
  const lines = [...byId("code").querySelectorAll(".line")];
  let index = 0;
  let speed = 0;
  let timer = 0;

  function show() {
    const step = steps[index];
    const position = `Step ${index + 1} of ${steps.length}`;
    draw(step);
    lines.forEach((line, i) => line.classList.toggle("is-on", step.lines.includes(i + 1)));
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

  byId("step").max = String(last);
  initTheme();
  show();

  return (nextSteps) => {
    steps = nextSteps;
    last = steps.length - 1;
    byId("step").max = String(last);
    goTo(0);
  };
}
