import { formatDate, plural, prepareProblems, safeHttpUrl, summarize } from "./stats.js";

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

function difficultyChart(rows, pixelWidth) {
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
  svg.setAttribute("class", "chart");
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
  const draw = () => {
    const width = host.clientWidth;
    if (!width || Math.abs(width - drawn) < 2) return;
    drawn = width;
    host.replaceChildren(difficultyChart(rows, width));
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
  return el("ul", { class: "topics" }, topics.map((topic) => {
    const width = Math.max(6, Math.round((topic.tracked / max) * 100));
    return el("li", { class: "topic" }, [
      el("span", { class: "topic-label", text: topic.label }),
      el("span", { class: "topic-track", "aria-hidden": "true" }, [
        el("span", { class: "topic-fill", style: "width: " + width + "%" }),
      ]),
      el("span", { class: "topic-meta", text: plural(topic.tracked, "problem", "problems") + " · " + topic.solved + " solved" }),
    ]);
  }));
}

function metric(value, label, detail) {
  const children = [
    el("p", { class: "metric-value", text: value }),
    el("p", { class: "metric-label", text: label }),
  ];
  if (detail) children.push(el("p", { class: "metric-detail", text: detail }));
  const card = el("div", { class: "metric" }, children);
  if (label === "Solving streak") {
    card.title = "Consecutive days with at least one solve, ending today or yesterday.";
  }
  return card;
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
      metric(String(summary.tracked), "Problems tracked"),
      metric(String(summary.solved), "Solved"),
      metric(summary.rate + "%", "Solve rate"),
      metric(plural(summary.streak, "day", "days"), "Solving streak", summary.streakDetail),
    ]),
  ]));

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
