import { activityCalendar, formatDate, plural, prepareProblems, safeHttpUrl, summarize } from "./stats.js";
import { mountLamb } from "./lamb.js";

const DOW = ["", "Mon", "", "Wed", "", "Fri", ""];
const CHIPS = ["All", "Solved", "Added", "Easy", "Medium", "Hard"];
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const RING = 2 * Math.PI * 14;
const GAUGE_R = 54;
const GAUGE_C = 2 * Math.PI * GAUGE_R;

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

function topicPills(topics) {
  if (!topics.length) return document.createTextNode("—");
  return el("div", { class: "topic-pills" }, topics.map((topic) => el("span", { class: "topic-pill", text: topic })));
}

function heatmap(calendar) {
  const months = el("div", { class: "heat-months", "aria-hidden": "true" }, calendar.months.map((label) => (
    el("span", { class: label ? "heat-month" : "heat-month-slot", text: label })
  )));
  const weeks = el("div", { class: "heat-weeks" }, calendar.weeks.map((days, index) => (
    el("div", { class: "heat-week" }, days.map((day) => el("span", {
      class: "heat-cell",
      "data-level": String(day.level),
      style: "--d:" + index,
      title: day.label + ". " + day.detail,
    })))
  )));
  const dows = el("div", { class: "heat-dows", "aria-hidden": "true" }, DOW.map((label) => el("span", { text: label })));
  const scroll = el("div", { class: "heat-scroll" }, [months, el("div", { class: "heat-body" }, [dows, weeks])]);
  scroll.setAttribute("role", "img");
  scroll.setAttribute("aria-label", calendar.summary);
  requestAnimationFrame(() => { scroll.scrollLeft = scroll.scrollWidth; });
  return scroll;
}

function heatLegend() {
  return el("div", { class: "heat-legend", "aria-hidden": "true" }, [
    el("span", { text: "Less" }),
    ...[0, 1, 2, 3, 4].map((level) => el("i", { "data-level": String(level) })),
    el("span", { text: "More" }),
  ]);
}

function tableRows(problems, options) {
  return problems.map((problem) => {
    const cells = [
      ["Problem", problemLink(problem)],
      ["Difficulty", pill(problem.difficulty, problem.difficulty.toLowerCase())],
      ["Topics", topicPills(problem.topics)],
      ["Status", pill(problem.status, problem.status.toLowerCase())],
      ["Added", document.createTextNode(formatDate(problem.dateAdded)), "date-col"],
    ];
    if (options.showSolved) cells.push(["Solved", document.createTextNode(formatDate(problem.dateSolved)), "date-col"]);
    return el("tr", {}, cells.map(([label, child, extra]) => {
      const td = el("td", { "data-label": label, class: extra || null });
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
  const search = el("input", { id: "problem-search", type: "search", placeholder: "Search problems", "aria-label": "Search problems" });
  const chips = el("div", { class: "chip-row", role: "group", "aria-label": "Filter problems" }, CHIPS.map((label) => (
    el("button", { type: "button", class: "chip" + (label === "All" ? " is-on" : ""), "data-filter": label, "aria-pressed": label === "All" ? "true" : "false", text: label })
  )));
  let status = "";
  let difficulty = "";
  const syncChips = () => {
    chips.querySelectorAll(".chip").forEach((chip) => {
      const value = chip.dataset.filter;
      const on = value === "All" ? !status && !difficulty
        : value === status || value === difficulty;
      chip.classList.toggle("is-on", on);
      chip.setAttribute("aria-pressed", on ? "true" : "false");
    });
  };
  const apply = () => {
    const query = search.value.trim().toLowerCase();
    const matched = problems.filter((problem) => {
      const hay = (problem.number + " " + problem.title + " " + problem.topics.join(" ")).toLowerCase();
      if (query && !hay.includes(query)) return false;
      if (difficulty && problem.difficulty !== difficulty) return false;
      if (status && problem.status !== status) return false;
      return true;
    });
    body.replaceChildren(...tableRows(matched, { showSolved }));
  };
  chips.addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");
    if (!chip) return;
    const value = chip.dataset.filter;
    if (value === "All") {
      status = "";
      difficulty = "";
    } else if (value === "Solved" || value === "Added") {
      status = status === value ? "" : value;
    } else {
      difficulty = difficulty === value ? "" : value;
    }
    syncChips();
    apply();
  });
  search.addEventListener("input", apply);
  return el("div", {}, [
    el("div", { class: "filters" }, [search, chips]),
    el("div", { class: "panel panel-table" }, [table]),
  ]);
}

function gauge(rate, solved, tracked) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 148 148");
  svg.setAttribute("class", "gauge");
  const track = document.createElementNS(ns, "circle");
  track.setAttribute("cx", "74");
  track.setAttribute("cy", "74");
  track.setAttribute("r", String(GAUGE_R));
  track.setAttribute("class", "gauge-track");
  const arc = document.createElementNS(ns, "circle");
  arc.setAttribute("cx", "74");
  arc.setAttribute("cy", "74");
  arc.setAttribute("r", String(GAUGE_R));
  arc.setAttribute("class", "gauge-arc");
  arc.style.strokeDasharray = String(GAUGE_C);
  arc.style.strokeDashoffset = String(GAUGE_C);
  arc.dataset.offset = String(GAUGE_C * (1 - rate / 100));
  svg.append(track, arc);
  const label = el("div", { class: "gauge-label" }, [
    el("strong", { text: rate + "%" }),
    el("span", { text: "solve rate" }),
  ]);
  return el("div", { class: "gauge-wrap", "aria-label": solved + " of " + tracked + " solved" }, [svg, label]);
}

function activateRings(root) {
  const hero = document.getElementById("hero-ring");
  if (hero && hero.dataset.offset) hero.style.strokeDashoffset = hero.dataset.offset;
  root.querySelectorAll(".gauge-arc").forEach((arc) => {
    arc.style.strokeDashoffset = arc.dataset.offset;
  });
}

function difficultyCard(rows) {
  const byLabel = new Map(rows.map((row) => [row.label, row]));
  const labels = ["Easy", "Medium", "Hard"];
  return el("article", { class: "bento-card" }, [
    el("h3", { text: "Difficulty breakdown" }),
    el("ul", { class: "diff-list" }, labels.map((label) => {
      const row = byLabel.get(label) || { tracked: 0, solved: 0 };
      const width = row.tracked ? Math.round((row.solved / row.tracked) * 100) : 0;
      return el("li", { class: "diff-row" }, [
        el("span", { text: label }),
        el("span", { class: "diff-track" }, [
          el("span", { class: "diff-fill " + label.toLowerCase(), style: "width:" + width + "%" }),
        ]),
        el("span", { class: "diff-meta", text: row.solved + "/" + row.tracked }),
      ]);
    })),
  ]);
}

function topicsCard(topics) {
  const top = topics.slice(0, 6);
  const max = Math.max(1, ...top.map((topic) => topic.tracked));
  return el("article", { class: "bento-card" }, [
    el("h3", { text: "Top topics" }),
    top.length ? el("ul", { class: "topic-rank" }, top.map((topic, index) => el("li", {}, [
      el("span", { class: "topic-name", text: topic.label }),
      el("span", { class: "topic-meta", text: String(topic.tracked) }),
      el("span", { class: "topic-track" }, [
        el("span", { class: "topic-fill", style: "width:" + Math.round((topic.tracked / max) * 100) + "%;animation-delay:" + (index * 40) + "ms" }),
      ]),
    ]))) : el("p", { class: "empty-note", text: "No topics yet." }),
  ]);
}

function nextCard(problems) {
  const open = problems.filter((problem) => problem.status !== "Solved").slice(0, 3);
  return el("article", { class: "bento-card" }, [
    el("h3", { text: "Next up" }),
    open.length ? el("ul", { class: "next-list" }, open.map((problem) => {
      const href = safeHttpUrl(problem.url);
      const title = "#" + problem.number + " " + problem.title;
      const link = href
        ? el("a", { href, target: "_blank", rel: "noopener noreferrer", text: title })
        : el("span", { text: title });
      return el("li", { class: "next-item" }, [
        link,
        el("span", { text: problem.difficulty + " · " + problem.status }),
      ]);
    })) : el("p", { class: "empty-note", text: "Every tracked problem is solved." }),
  ]);
}

function renderBento(problems, summary) {
  const solvedCard = el("article", { class: "bento-card solved-card" }, [
    gauge(summary.rate, summary.solved, summary.tracked),
    el("div", { class: "solved-copy" }, [
      el("h3", { text: "Total solved" }),
      el("strong", { text: summary.solved + " / " + summary.tracked }),
      el("span", { text: summary.rate + "% of the tracked list" }),
    ]),
  ]);
  document.getElementById("bento").replaceChildren(
    solvedCard,
    difficultyCard(summary.byDifficulty),
    topicsCard(summary.topics),
    nextCard(problems),
  );
}

function renderHeat(calendar) {
  document.getElementById("heat-card").replaceChildren(
    el("div", { class: "heat-head" }, [
      el("h3", { text: "Activity heatmap" }),
      el("p", { class: "heat-note", text: "One square a day. A solve counts double." }),
    ]),
    heatmap(calendar),
    el("div", { class: "heat-foot" }, [
      el("p", { class: "heat-streaks", text: "Current " + plural(calendar.currentStreak, "day", "days") + " · Longest " + plural(calendar.longestStreak, "day", "days") }),
      heatLegend(),
    ]),
  );
}

function render(problems) {
  const summary = summarize(problems);
  const calendar = activityCalendar(problems);
  document.getElementById("hero-solved-text").textContent = summary.solved + " / " + summary.tracked + " Solved · " + summary.rate + "%";
  document.getElementById("hero-streak").textContent = plural(summary.streak, "day", "days") + " streak";
  document.getElementById("pill-badge").textContent = summary.solved + " / " + summary.tracked + " solved";
  const heroRing = document.getElementById("hero-ring");
  heroRing.style.strokeDasharray = String(RING);
  heroRing.style.strokeDashoffset = String(RING);
  heroRing.dataset.offset = String(RING * (1 - summary.rate / 100));

  renderBento(problems, summary);
  renderHeat(calendar);
  document.getElementById("problems-mount").replaceChildren(renderTable(problems, summary));
  const lamb = mountLamb(document.getElementById("lamb-canvas"), document.getElementById("lamb-tip"));
  lamb.setProblems(problems);
  setupScroll();
  requestAnimationFrame(() => requestAnimationFrame(() => activateRings(document)));
}

function setupScroll() {
  const stage = document.querySelector(".hero-stage");
  const hero = document.querySelector(".hero");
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
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();
}

async function init() {
  try {
    const response = await fetch("data/problems.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("Could not load data/problems.json");
    const { problems } = prepareProblems(await response.json());
    render(problems);
  } catch (error) {
    document.getElementById("hero-solved-text").textContent = "Could not load problems";
    console.error(error);
  }
}

init();
