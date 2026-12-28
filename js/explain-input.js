const byId = (id) => document.getElementById(id);

export const problem = (title, fix) => ({ title, fix });
export const shorten = (text) => (text.length > 14 ? text.slice(0, 14) + "…" : text);
export const joinWords = (words) => (words.length < 3
  ? words.join(" and ")
  : words.slice(0, -1).join(", ") + ", and " + words[words.length - 1]);

// Splits "1, 2, 3", "[1,2,3]" or "nums = [1, 2, 3]" into its parts.
export const splitList = (text) => text
  .replace(/^\s*([a-z]+\s*=)?\s*\[?|\]?\s*;?\s*$/gi, "")
  .split(/[\s,]+/)
  .filter(Boolean);

// Runs the "try your own input" box shared by every page in problems/.
// `read()` returns what the visitor entered and `write(entry)` puts an entry in the box.
// `check(entry)` returns { input } when the Java can run it, or { title, fix } saying what to change.
// `run(input, play)` shows the animation for that input.
// Returns a function that puts an entry in the box and shows it.
export function mountInput({ read, write, check, run, example, random }) {
  const form = byId("own");
  const fields = [...form.querySelectorAll("input")];

  function showProblem(found) {
    const box = byId("own-error");
    fields.forEach((field) => field.setAttribute("aria-invalid", String(Boolean(found))));
    box.replaceChildren();
    if (!found) return;
    const message = document.createElement("p");
    const title = document.createElement("b");
    title.textContent = found.title;
    message.append(title, " " + found.fix);
    box.append(message);
  }

  function load(entry, play = false) {
    write(entry);
    showProblem(null);
    run(check(entry).input, play);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const found = check(read());
    showProblem(found.input ? null : found);
    if (found.input) run(found.input, true);
  });
  form.addEventListener("input", () => showProblem(null));
  byId("own-random").addEventListener("click", () => load(random(), true));
  byId("own-example")?.addEventListener("click", () => load(example));
  return load;
}
