import { activityCalendar, formatDate, plural, prepareProblems, safeHttpUrl, summarize } from "./stats.js";
import { mountLamb } from "./lamb.js";

const DOW = ["", "Mon", "", "Wed", "", "Fri", ""];
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

function pill(text, kind) {
  return el("span", { class: "pill pill-" + kind, text });
}

function problemLink(problem) {
  const label = "#" + problem.number + " " + problem.title;
  const href = safeHttpUrl(problem.url);
  if (!href) return el("span", { class: "problem-link", text: label });
  return el("a", { class: "problem-link", href, target: "_blank", rel: "noopener noreferrer", text: label });
}

function difficultyChart(rows) {
  const ns = "http://www.w3.org/2000/svg";
  const width = 520;
  const height = 210;
  const pad = { l: 28, r: 8, t: 16, b: 28 };
  const ceiling = Math.max(1, ...rows.map((row) => Math.max(row.tracked, row.solved)));
  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;
  const yOf = (value) => pad.t + plotH - (value / ceiling) * plotH;
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 " + width + " " + height);
  svg.setAttribute("class", "chart");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", rows.map((row) => row.label + " " + row.tracked + " tracked, " + row.solved + " solved").join(". "));
  for (let tick = 0; tick <= ceiling; tick += 1) {
    const y = yOf(tick);
    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", pad.l);
    line.setAttribute("x2", width - pad.r);
    line.setAttribute("y1", y);
    line.setAttribute("y2", y);
    line.setAttribute("class", "grid-line");
    svg.append(line);
  }
  const groupW = plotW / rows.length;
  const barW = Math.min(28, groupW * 0.22);
  rows.forEach((row, index) => {
    const center = pad.l + groupW * index + groupW / 2;
    [{ value: row.tracked, x: center - barW - 3, cls: "bar-tracked" }, { value: row.solved, x: center + 3, cls: "bar-solved" }].forEach((bar) => {
      const y = yOf(bar.value);
      const h = Math.max(0, yOf(0) - y);
      if (h > 0) {
        const rect = document.createElementNS(ns, "rect");
        rect.setAttribute("x", bar.x);
        rect.setAttribute("y", y);
        rect.setAttribute("width", barW);
        rect.setAttribute("height", h);
        rect.setAttribute("rx", "5");
        rect.setAttribute("class", bar.cls);
        svg.append(rect);
      }
    });
    const name = document.createElementNS(ns, "text");
    name.setAttribute("x", center);
    name.setAttribute("y", height - 8);
    name.setAttribute("text-anchor", "middle");
    name.setAttribute("class", "chart-label");
    name.textContent = row.label;
    svg.append(name);
  });
  return svg;
}

function topicList(topics) {
  const max = Math.max(1, ...topics.map((topic) => topic.tracked));
  return el("ul", { class: "topics" }, topics.map((topic, index) => el("li", {}, [
    el("span", { class: "topic-name", text: topic.label }),
    el("span", { class: "topic-track" }, [
      el("span", { class: "topic-fill", style: "--i:" + index + ";width:" + Math.round((topic.tracked / max) * 100) + "%" }),
    ]),
    el("span", { class: "topic-meta", text: topic.tracked + " · " + topic.solved + " solved" }),
  ])));
}

function heatmap(calendar) {
  const months = el("div", { class: "heat-months", "aria-hidden": "true" }, calendar.months.map((label) => (
    el("span", { class: label ? "heat-month" : "heat-month-slot", text: label })
  )));
  const weeks = el("div", { class: "heat-weeks" }, calendar.weeks.map((days, index) => (
    el("div", { class: "heat-week" }, days.map((day) => {
      const cell = el("span", {
        class: "heat-cell",
        "data-level": String(day.level),
        style: "--d:" + index,
        title: day.label + ". " + day.detail,
      });
      return cell;
    }))
  )));
  const dows = el("div", { class: "heat-dows", "aria-hidden": "true" }, DOW.map((label) => el("span", { text: label })));
  const scroll = el("div", { class: "heat-scroll" }, [months, el("div", { class: "heat-body" }, [dows, weeks])]);
  scroll.setAttribute("role", "img");
  scroll.setAttribute("aria-label", calendar.summary);
  requestAnimationFrame(() => { scroll.scrollLeft = scroll.scrollWidth; });
  return scroll;
}

function tableRows(problems, options) {
  return problems.map((problem) => {
    const cells = [
      ["Problem", problemLink(problem)],
      ["Difficulty", pill(problem.difficulty, problem.difficulty.toLowerCase())],
      ["Topics", document.createTextNode(problem.topics.join(", ") || "—")],
      ["Status", pill(problem.status, problem.status.toLowerCase())],
      ["Added", document.createTextNode(formatDate(problem.dateAdded))],
    ];
    if (options.showSolved) cells.push(["Solved", document.createTextNode(formatDate(problem.dateSolved))]);
    return el("tr", {}, cells.map(([label, child]) => {
      const td = el("td", { "data-label": label });
      td.append(child);
      return td;
    }));
  });
}

function renderTable(problems, summary) {
  const showSolved = summary.showSolvedCol;
  const head = ["Problem", "Difficulty", "Topics", "Status", "Added"];
  if (showSolved) head.push("Solved");
  const body = el("tbody", {}, tableRows(problems, { showSolved }));
  const table = el("table", { class: "problems" }, [
    el("caption", { class: "sr-only", text: "All tracked problems" }),
    el("thead", {}, [el("tr", {}, head.map((label) => el("th", { scope: "col", text: label })))]),
    body,
  ]);
  const filters = el("div", { class: "filters" }, [
    el("input", { id: "problem-search", type: "search", placeholder: "Search problems", "aria-label": "Search problems" }),
    el("select", { id: "problem-diff", "aria-label": "Filter by difficulty" }, ["All difficulties", "Easy", "Medium", "Hard"].map((label, index) => (
      el("option", { value: index === 0 ? "" : label, text: label })
    ))),
    el("select", { id: "problem-status", "aria-label": "Filter by status" }, ["All statuses", "Added", "Attempted", "Solved", "Revisit"].map((label, index) => (
      el("option", { value: index === 0 ? "" : label, text: label })
    ))),
  ]);
  const apply = () => {
    const query = filters.querySelector("#problem-search").value.trim().toLowerCase();
    const difficulty = filters.querySelector("#problem-diff").value;
    const status = filters.querySelector("#problem-status").value;
    const matched = problems.filter((problem) => {
      const hay = (problem.number + " " + problem.title + " " + problem.topics.join(" ")).toLowerCase();
      if (query && !hay.includes(query)) return false;
      if (difficulty && problem.difficulty !== difficulty) return false;
      if (status && problem.status !== status) return false;
      return true;
    });
    body.replaceChildren(...tableRows(matched, { showSolved }));
  };
  filters.addEventListener("input", apply);
  filters.addEventListener("change", apply);
  return el("div", {}, [filters, el("div", { class: "panel panel-table" }, [table])]);
}

function gauge(rate) {
  const ns = "http://www.w3.org/2000/svg";
  const radius = 68;
  const circ = 2 * Math.PI * radius;
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 180 180");
  svg.setAttribute("class", "gauge");
  const track = document.createElementNS(ns, "circle");
  track.setAttribute("cx", "90");
  track.setAttribute("cy", "90");
  track.setAttribute("r", String(radius));
  track.setAttribute("class", "gauge-track");
  const arc = document.createElementNS(ns, "circle");
  arc.setAttribute("cx", "90");
  arc.setAttribute("cy", "90");
  arc.setAttribute("r", String(radius));
  arc.setAttribute("class", "gauge-arc");
  arc.style.strokeDasharray = String(circ);
  arc.style.strokeDashoffset = String(circ);
  arc.dataset.offset = String(circ * (1 - rate / 100));
  svg.append(track, arc);
  const label = el("div", { class: "gauge-label" }, [
    el("strong", { text: rate + "%" }),
    el("span", { text: "solve rate" }),
  ]);
  return el("div", { class: "gauge-wrap" }, [svg, label]);
}

function activateGauge(root) {
  root.querySelectorAll(".gauge-arc").forEach((arc) => {
    arc.style.strokeDashoffset = arc.dataset.offset;
  });
}

function render(problems) {
  const summary = summarize(problems);
  const calendar = activityCalendar(problems);
  document.getElementById("hero-solved").textContent = summary.solved + " of " + summary.tracked + " solved";
  document.getElementById("hero-streak").textContent = plural(summary.streak, "day streak", "day streak").replace("day streak", summary.streak === 1 ? "day streak" : "day streak");
  document.getElementById("hero-streak").textContent = plural(summary.streak, "day", "days") + " streak";
  document.getElementById("pill-badge").textContent = summary.solved + " / " + summary.tracked + " solved";
  const momentum = document.getElementById("step-momentum");
  if (momentum) {
    momentum.textContent = summary.solved + " of " + summary.tracked + " problems are solved. The rate is " + summary.rate + "%, the streak is " + plural(summary.streak, "day", "days") + ", and " + (summary.next ? "#" + summary.next.number + " " + summary.next.title + " is next." : "the list is clear.");
  }

  const next = summary.next;
  const stepOne = el("div", { class: "glance-panel", "data-panel": "0" }, [
    gauge(summary.rate),
    el("ul", { class: "glance-stats" }, [
      el("li", {}, [el("strong", { text: String(summary.solved) }), el("span", { text: "Solved" })]),
      el("li", {}, [el("strong", { text: String(summary.tracked) }), el("span", { text: "Tracked" })]),
      el("li", {}, [el("strong", { text: plural(summary.streak, "day", "days") }), el("span", { text: "Streak" })]),
    ]),
    next ? el("div", { class: "next-callout" }, [
      el("p", { class: "kicker", text: "Next up" }),
      el("p", { class: "next-title", text: "#" + next.number + " " + next.title }),
      el("p", { text: summary.nextCopy }),
    ]) : el("p", { text: "Every tracked problem is solved." }),
  ]);
  const stepTwo = el("div", { class: "glance-panel", "data-panel": "1" }, [
    el("div", { class: "legend" }, [el("span", { text: "Tracked" }), el("span", { class: "legend-solved", text: "Solved" })]),
    difficultyChart(summary.byDifficulty),
    topicList(summary.topics),
  ]);
  const stepThree = el("div", { class: "glance-panel", "data-panel": "2" }, [
    el("p", { class: "heat-note", text: "One square a day. A solve counts double." }),
    heatmap(calendar),
    el("p", { class: "heat-streaks", text: "Current " + plural(calendar.currentStreak, "day", "days") + " · Longest " + plural(calendar.longestStreak, "day", "days") }),
  ]);

  const visual = document.getElementById("glance-visual");
  visual.replaceChildren(stepOne, stepTwo, stepThree);
  const mobile = document.getElementById("glance-mobile");
  mobile.replaceChildren(
    el("div", { class: "mobile-visual" }, [stepOne.cloneNode(true)]),
    el("div", { class: "mobile-visual" }, [stepTwo.cloneNode(true)]),
    el("div", { class: "mobile-visual" }, [stepThree.cloneNode(true)]),
  );

  document.getElementById("problems-mount").replaceChildren(renderTable(problems, summary));
  const lamb = mountLamb(document.getElementById("lamb-canvas"), document.getElementById("lamb-tip"));
  lamb.setProblems(problems);
  setupScrolly();
  setupScroll();
  requestAnimationFrame(() => activateGauge(document));
}

function setupScrolly() {
  const steps = [...document.querySelectorAll(".glance-step")];
  const panels = [...document.querySelectorAll("#glance-visual .glance-panel")];
  const tabs = [...document.querySelectorAll(".step-tab")];
  const set = (index) => {
    panels.forEach((panel, i) => panel.classList.toggle("is-on", i === index));
    tabs.forEach((tab, i) => {
      tab.classList.toggle("is-on", i === index);
      tab.setAttribute("aria-selected", i === index ? "true" : "false");
    });
    steps.forEach((step, i) => step.classList.toggle("is-on", i === index));
    if (index === 0) activateGauge(document.getElementById("glance-visual"));
  };
  set(0);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) set(Number(visible.target.dataset.step));
    }, { threshold: [0.45, 0.6], rootMargin: "-20% 0px -20% 0px" });
    steps.forEach((step) => observer.observe(step));
  }
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const index = Number(tab.dataset.step);
      set(index);
      steps[index].scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    });
  });
}

function setupScroll() {
  const stage = document.querySelector(".hero-stage");
  const hero = document.querySelector(".hero");
  const pill = document.getElementById("pill-nav");
  const onScroll = () => {
    const total = stage.offsetHeight - window.innerHeight;
    const scrolled = Math.min(Math.max(-stage.getBoundingClientRect().top, 0), Math.max(total, 0));
    const progress = total > 0 ? scrolled / total : 0;
    if (!reduce && window.innerWidth > 860) {
      hero.style.transform = "scale(" + (1 - progress * 0.08) + ")";
      hero.style.opacity = String(1 - progress * 0.42);
    } else {
      hero.style.transform = "";
      hero.style.opacity = "";
    }
    pill.classList.toggle("is-on", window.scrollY > window.innerHeight * 0.62);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

async function init() {
  const response = await fetch("data/problems.json", { cache: "no-cache" });
  const { problems } = prepareProblems(await response.json());
  render(problems);
}

init();
