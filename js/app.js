import { activityCalendar, formatDate, plural, prepareProblems, safeHttpUrl, summarize } from "./stats.js";

const app = document.getElementById("app");

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else node.setAttribute(key, value === true ? "" : String(value));
  }
  for (const child of children) node.append(child);
  return node;
}

function problemLink(problem, className) {
  const label = "#" + problem.number + " " + problem.title;
  const href = safeHttpUrl(problem.url);
  if (!href) return el("span", { class: className, text: label });
  return el("a", {
    class: className,
    href,
    target: "_blank",
    rel: "noopener noreferrer",
    text: label,
  });
}

function pill(text, kind) {
  return el("span", { class: "pill pill-" + kind, text });
}

function problemCell(problem, showNotes) {
  const children = [problemLink(problem, "problem-link")];
  if (showNotes && problem.notes) children.push(el("p", { class: "problem-notes", text: problem.notes }));
  return el("div", { class: "problem-cell" }, children);
}

function statusPill(status) {
  const kind = ["Solved", "Attempted", "Revisit", "Added"].includes(status) ? status.toLowerCase() : "added";
  return pill(status, kind);
}

function difficultyPill(difficulty) {
  const known = { Easy: "easy", Medium: "medium", Hard: "hard" };
  return pill(difficulty, known[difficulty] || "unknown");
}

function table(problems, options) {
  const columns = options.compact
    ? [
        { key: "problem", label: "Problem" },
        { key: "difficulty", label: "Difficulty" },
        { key: "solved", label: "Solved" },
      ]
    : [
        { key: "problem", label: "Problem" },
        { key: "difficulty", label: "Difficulty" },
        { key: "topics", label: "Topics" },
        { key: "status", label: "Status" },
        { key: "added", label: "Added" },
      ];
  if (!options.compact && options.showSolved) columns.push({ key: "solved", label: "Solved" });
  if (!options.compact && options.showMinutes) columns.push({ key: "minutes", label: "Minutes" });

  const head = el("thead", {}, [
    el("tr", {}, columns.map((column) => el("th", { scope: "col", text: column.label }))),
  ]);
  const body = el("tbody", {}, problems.map((problem) => {
    const cells = {
      problem: problemCell(problem, !options.compact),
      difficulty: difficultyPill(problem.difficulty),
      topics: document.createTextNode(problem.topics.length ? problem.topics.join(", ") : "—"),
      status: statusPill(problem.status),
      added: document.createTextNode(formatDate(problem.dateAdded)),
      solved: document.createTextNode(formatDate(problem.dateSolved)),
      minutes: document.createTextNode(problem.minutes == null ? "—" : String(problem.minutes)),
    };
    return el("tr", {}, columns.map((column) => {
      const cell = el("td", { "data-label": column.label });
      if (column.key === "minutes" || column.key === "added" || column.key === "solved") cell.classList.add("num");
      cell.append(cells[column.key]);
      return cell;
    }));
  }));

  return el("table", { class: "problems" }, [
    el("caption", { class: "sr-only", text: options.caption }),
    head,
    body,
  ]);
}

function difficultyChart(rows, pixelWidth, animate) {
  const ns = "http://www.w3.org/2000/svg";
  const width = Math.max(260, Math.round(pixelWidth));
  const height = 228;
  const pad = { l: 32, r: 8, t: 22, b: 32 };
  const ceiling = Math.max(1, ...rows.map((row) => row.tracked));
  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;
  const yOf = (value) => pad.t + plotH - (value / ceiling) * plotH;

  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 " + width + " " + height);
  svg.setAttribute("class", animate ? "chart animate" : "chart");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Tracked versus solved by difficulty. " + rows.map((row) => {
    return row.label + ": " + row.tracked + " tracked, " + row.solved + " solved";
  }).join(". ") + ".");

  const ticks = [];
  if (ceiling <= 6) {
    for (let tick = 0; tick <= ceiling; tick += 1) ticks.push(tick);
  } else {
    const step = Math.ceil(ceiling / 4);
    for (let tick = 0; tick <= ceiling; tick += step) ticks.push(tick);
    if (ticks[ticks.length - 1] !== ceiling) ticks.push(ceiling);
  }

  for (const tick of ticks) {
    const y = yOf(tick);
    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", String(pad.l));
    line.setAttribute("x2", String(width - pad.r));
    line.setAttribute("y1", String(y));
    line.setAttribute("y2", String(y));
    line.setAttribute("class", tick === 0 ? "chart-axis" : "chart-grid");
    svg.append(line);
    const label = document.createElementNS(ns, "text");
    label.setAttribute("x", String(pad.l - 8));
    label.setAttribute("y", String(y + 4));
    label.setAttribute("text-anchor", "end");
    label.setAttribute("class", "chart-label");
    label.textContent = String(tick);
    svg.append(label);
  }

  const groupW = plotW / rows.length;
  const barW = Math.min(32, Math.max(12, groupW * 0.18));
  rows.forEach((row, index) => {
    const center = pad.l + groupW * index + groupW / 2;
    const bars = [
      { value: row.tracked, x: center - barW - 4, className: "bar-tracked" },
      { value: row.solved, x: center + 4, className: "bar-solved" },
    ];
    for (const bar of bars) {
      const y = yOf(bar.value);
      const h = Math.max(0, yOf(0) - y);
      if (h > 0) {
        const rect = document.createElementNS(ns, "rect");
        rect.setAttribute("x", String(bar.x));
        rect.setAttribute("y", String(y));
        rect.setAttribute("width", String(barW));
        rect.setAttribute("height", String(h));
        rect.setAttribute("rx", "5");
        rect.setAttribute("class", bar.className);
        rect.style.animationDelay = (index * 90) + "ms";
        svg.append(rect);
      }
      const value = document.createElementNS(ns, "text");
      value.setAttribute("x", String(bar.x + barW / 2));
      value.setAttribute("y", String(y - 6));
      value.setAttribute("text-anchor", "middle");
      value.setAttribute("class", "chart-value");
      value.textContent = String(bar.value);
      svg.append(value);
    }
    const name = document.createElementNS(ns, "text");
    name.setAttribute("x", String(center));
    name.setAttribute("y", String(height - 12));
    name.setAttribute("text-anchor", "middle");
    name.setAttribute("class", "chart-label");
    name.textContent = row.label;
    svg.append(name);
  });
  return svg;
}

function difficultyChartHost(rows) {
  const host = el("div", { class: "chart-host" });
  let drawn = 0;
  let animated = false;
  const draw = () => {
    const width = host.clientWidth;
    if (!width || Math.abs(width - drawn) < 2) return;
    drawn = width;
    const animate = !animated && !prefersReducedMotion();
    animated = true;
    host.replaceChildren(difficultyChart(rows, width, animate));
  };
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(draw).observe(host);
  } else {
    host.append(difficultyChart(rows, 520));
  }
  return host;
}

function legend() {
  return el("ul", { class: "legend" }, [
    el("li", {}, [el("span", { class: "swatch swatch-tracked", "aria-hidden": "true" }), document.createTextNode("Tracked")]),
    el("li", {}, [el("span", { class: "swatch swatch-solved", "aria-hidden": "true" }), document.createTextNode("Solved")]),
  ]);
}

function topicRows(topics) {
  const max = Math.max(1, ...topics.map((topic) => topic.tracked));
  return el("ul", { class: "topics" }, topics.map((topic, index) => {
    const width = Math.max(6, Math.round((topic.tracked / max) * 100));
    return el("li", { class: "topic" }, [
      el("span", { class: "topic-label", text: topic.label }),
      el("span", { class: "topic-track", "aria-hidden": "true" }, [
        el("span", { class: "topic-fill", style: "--i: " + index + "; width: " + width + "%" }),
      ]),
      el("span", { class: "topic-meta", text: plural(topic.tracked, "problem", "problems") + " · " + topic.solved + " solved" }),
    ]);
  }));
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function countText(kind, value) {
  if (kind === "percent") return value + "%";
  if (kind === "days") return plural(value, "day", "days");
  return String(value);
}

function metric(value, label, detail, count) {
  const shown = count && !prefersReducedMotion() ? countText(count.kind, 0) : value;
  const valueEl = el("p", { class: "metric-value", text: shown });
  if (count) {
    valueEl.dataset.countTo = String(count.to);
    valueEl.dataset.countKind = count.kind;
    valueEl.dataset.countFinal = value;
  }
  const children = [valueEl, el("p", { class: "metric-label", text: label })];
  if (detail) children.push(el("p", { class: "metric-detail", text: detail }));
  const card = el("div", { class: label === "Solved" ? "metric metric-solved" : "metric" }, children);
  if (label === "Solving streak") {
    card.title = "Consecutive days with at least one solve, ending today or yesterday.";
  }
  return card;
}

function animateCounts(root) {
  const nodes = [...root.querySelectorAll("[data-count-to]")];
  if (!nodes.length || prefersReducedMotion()) {
    for (const node of nodes) node.textContent = node.dataset.countFinal;
    return;
  }
  const started = performance.now();
  const duration = 720;
  const step = (now) => {
    const progress = Math.min(1, (now - started) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    for (const node of nodes) {
      const target = Number(node.dataset.countTo);
      node.textContent = countText(node.dataset.countKind, Math.round(target * eased));
    }
    if (progress < 1) requestAnimationFrame(step);
    else for (const node of nodes) node.textContent = node.dataset.countFinal;
  };
  requestAnimationFrame(step);
}

function sourceCard(source) {
  const href = safeHttpUrl(source.url);
  let pretty = source.url;
  try {
    const url = new URL(href);
    pretty = url.host + url.pathname.replace(/\/$/, "");
  } catch {
    pretty = source.url;
  }
  const card = el("a", { class: "source-card", href: href || source.url }, [
    el("span", { class: "source-name", text: source.name }),
    el("span", { class: "source-url", text: pretty }),
  ]);
  if (href) {
    card.target = "_blank";
    card.rel = "noopener noreferrer";
  }
  return card;
}

function renderDashboard(problems, warnings) {
  const summary = summarize(problems);
  const blocks = [];

  if (warnings.length) {
    blocks.push(el("div", { class: "banner", role: "status" }, warnings.map((warning) => el("p", { text: warning }))));
  }

  blocks.push(el("section", { class: "block" }, [
    el("h2", { text: "Progress" }),
    el("p", { class: "lead", text: summary.lead }),
    el("div", { class: "metrics" }, [
      metric(String(summary.tracked), "Problems tracked", "", { to: summary.tracked, kind: "number" }),
      metric(String(summary.solved), "Solved", "", { to: summary.solved, kind: "number" }),
      metric(summary.rate + "%", "Solve rate", "", { to: summary.rate, kind: "percent" }),
      metric(plural(summary.streak, "day", "days"), "Solving streak", summary.streakDetail, { to: summary.streak, kind: "days" }),
    ]),
  ]));

  const calendar = activityCalendar(problems);
  if (calendar.hasActivity) blocks.push(activitySection(calendar));

  if (summary.next) {
    const href = safeHttpUrl(summary.next.url);
    const children = [
      problemLink(summary.next, "callout-title"),
      el("p", { text: summary.nextCopy }),
    ];
    if (href) {
      const host = new URL(href).hostname;
      const label = host.includes("leetcode.com") ? "Open on LeetCode" : "Open problem";
      children.push(el("a", {
        class: "text-link",
        href,
        target: "_blank",
        rel: "noopener noreferrer",
        text: label,
      }));
    }
    blocks.push(el("section", { class: "block" }, [
      el("h2", { text: "Next up" }),
      el("div", { class: "callout" }, children),
    ]));
  }

  const charts = [];
  if (summary.byDifficulty.length) {
    charts.push(el("section", { class: "panel panel-pad" }, [
      el("h2", { text: "By difficulty" }),
      legend(),
      difficultyChartHost(summary.byDifficulty),
    ]));
  }
  if (summary.topics.length) {
    charts.push(el("section", { class: "panel panel-pad" }, [
      el("h2", { text: "Topics covered" }),
      topicRows(summary.topics),
    ]));
  }
  if (charts.length) blocks.push(el("div", { class: "chart-grid block" }, charts));

  if (summary.recent.length) {
    blocks.push(el("section", { class: "block" }, [
      el("h2", { text: "Recently solved" }),
      el("div", { class: "panel panel-table" }, [
        table(summary.recent, {
          caption: "Five most recently solved problems",
          compact: true,
        }),
      ]),
    ]));
  }

  if (problems.length) {
    blocks.push(el("section", { class: "block" }, [
      el("h2", { text: "All problems" }),
      el("div", { class: "panel panel-table" }, [
        table(problems, {
          caption: "All tracked problems",
          showSolved: summary.showSolvedCol,
          showMinutes: summary.showMinutes,
        }),
      ]),
    ]));
  }

  if (summary.sources.length) {
    blocks.push(el("section", { class: "block" }, [
      el("h2", { text: "Source list" }),
      el("div", { class: "source-list" }, summary.sources.map(sourceCard)),
    ]));
  }

  app.replaceChildren(...blocks);
  const scroller = app.querySelector(".heat-scroll");
  if (scroller) requestAnimationFrame(() => { scroller.scrollLeft = scroller.scrollWidth; });
  animateCounts(app);
}

const DOW_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];
let heatTip = null;

function heatTooltip() {
  if (!heatTip) {
    heatTip = el("div", { class: "heat-tip", role: "tooltip" });
    heatTip.hidden = true;
    document.body.append(heatTip);
  }
  return heatTip;
}

function showHeatTip(cell) {
  const tip = heatTooltip();
  tip.replaceChildren(
    el("p", { class: "heat-tip-date", text: cell.dataset.date }),
    el("p", { class: "heat-tip-detail", text: cell.dataset.detail }),
  );
  tip.hidden = false;
  const rect = cell.getBoundingClientRect();
  const tipRect = tip.getBoundingClientRect();
  const left = Math.max(8, Math.min(rect.left + rect.width / 2 - tipRect.width / 2, window.innerWidth - tipRect.width - 8));
  let top = rect.top - tipRect.height - 10;
  if (top < 8) top = rect.bottom + 10;
  tip.style.left = left + "px";
  tip.style.top = top + "px";
}

function hideHeatTip() {
  if (heatTip) heatTip.hidden = true;
}

function heatCell(day, weekIndex) {
  const active = day.active;
  const node = el(active ? "button" : "span", {
    class: "heat-cell",
    "data-level": String(day.level),
    "data-date": day.label,
    "data-detail": day.detail,
    style: "--d: " + weekIndex,
  });
  if (active) {
    node.type = "button";
    node.setAttribute("aria-label", day.label + ". " + day.detail);
  }
  node.addEventListener("pointerenter", () => showHeatTip(node));
  node.addEventListener("pointerleave", hideHeatTip);
  node.addEventListener("focus", () => showHeatTip(node));
  node.addEventListener("blur", hideHeatTip);
  return node;
}

function activitySection(calendar) {
  const months = el("div", { class: "heat-months", "aria-hidden": "true" }, calendar.months.map((label) => (
    el("span", { class: label ? "heat-month" : "heat-month-slot", text: label })
  )));
  const dows = el("div", { class: "heat-dows", "aria-hidden": "true" }, DOW_LABELS.map((label) => el("span", { text: label })));
  const weeks = el("div", { class: "heat-weeks" }, calendar.weeks.map((days, index) => (
    el("div", { class: "heat-week" }, days.map((day) => heatCell(day, index)))
  )));
  const graph = el("div", { class: "heat-scroll" }, [
    months,
    el("div", { class: "heat-body" }, [dows, weeks]),
  ]);
  graph.addEventListener("scroll", hideHeatTip);

  const scale = el("div", { class: "heat-scale", "aria-hidden": "true" }, [
    el("span", { text: "Less" }),
    el("span", { class: "heat-cell", "data-level": "0" }),
    el("span", { class: "heat-cell", "data-level": "1" }),
    el("span", { class: "heat-cell", "data-level": "2" }),
    el("span", { class: "heat-cell", "data-level": "3" }),
    el("span", { class: "heat-cell", "data-level": "4" }),
    el("span", { text: "More" }),
  ]);

  const streaks = el("div", { class: "heat-streaks" }, [
    metric(plural(calendar.currentStreak, "day", "days"), "Current streak", "Added or solved", { to: calendar.currentStreak, kind: "days" }),
    metric(plural(calendar.longestStreak, "day", "days"), "Longest streak", "Added or solved", { to: calendar.longestStreak, kind: "days" }),
  ]);

  return el("section", { class: "panel panel-pad block heat-panel" }, [
    el("div", { class: "heat-layout" }, [
      el("div", { class: "heat-main" }, [
        el("h2", { text: "Activity" }),
        el("p", { class: "sr-only", text: calendar.summary }),
        el("p", { class: "heat-note", text: "One square per day. Adding a problem lights it up; solving one counts double." }),
        graph,
        scale,
      ]),
      streaks,
    ]),
  ]);
}

function renderMessage(title, message) {
  app.replaceChildren(el("section", { class: "panel panel-pad block" }, [
    el("h2", { text: title }),
    el("p", { text: message }),
  ]));
}

function effectiveTheme() {
  const explicit = document.documentElement.getAttribute("data-theme");
  if (explicit === "light" || explicit === "dark") return explicit;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function syncThemeButton() {
  const button = document.getElementById("theme-toggle");
  if (!button) return;
  const next = effectiveTheme() === "dark" ? "light" : "dark";
  button.textContent = next === "dark" ? "Dark" : "Light";
  button.setAttribute("aria-label", "Switch to " + next + " mode");
}

function initTheme() {
  const button = document.getElementById("theme-toggle");
  syncThemeButton();
  button?.addEventListener("click", () => {
    const next = effectiveTheme() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* private mode */
    }
    syncThemeButton();
  });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (!document.documentElement.hasAttribute("data-theme")) syncThemeButton();
  });
}

async function init() {
  let response;
  try {
    response = await fetch("data/problems.json", { cache: "no-cache" });
  } catch {
    renderMessage(
      "Couldn't load the tracker",
      "Open this page through a web server so it can read data/problems.json. On GitHub Pages that happens automatically.",
    );
    return;
  }
  if (!response.ok) {
    renderMessage("Couldn't load the tracker", "data/problems.json returned " + response.status + ".");
    return;
  }
  let raw;
  try {
    raw = await response.json();
  } catch {
    renderMessage(
      "Couldn't read the problem list",
      "data/problems.json is not valid JSON. Check commas between problems, and don't leave a comma after the last one.",
    );
    return;
  }
  try {
    const { problems, warnings } = prepareProblems(raw);
    renderDashboard(problems, warnings);
  } catch (error) {
    renderMessage("Couldn't read the problem list", error instanceof Error ? error.message : "Unknown error.");
  }
}

initTheme();
init();
