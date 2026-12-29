import { activityCalendar, formatDate, plural, prepareProblems, safeHttpUrl, summarize } from "./stats.js";
import { mountLamb } from "./lamb.js?v=clover";
import { initTheme } from "./theme.js";

const DOW = ["", "Mon", "", "Wed", "", "Fri", ""];
const CHIPS = ["All", "Solved", "Added", "Easy", "Medium", "Hard"];
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const RING = 2 * Math.PI * 14;
const GAUGE_R = 54;
const GAUGE_C = 2 * Math.PI * GAUGE_R;
const COUNT_MS = 1400;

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
  const label = problem.label;
  if (problem.explainer) {
    return el("a", { class: "problem-link has-explainer", href: problem.explainer }, [
      el("span", { text: label }),
      el("span", { class: "watch-tag", text: problem.animated === false ? "See the solution" : "Watch and learn" }),
    ]);
  }
  const href = safeHttpUrl(problem.url);
  if (!href) return el("span", { class: "problem-link", text: label });
  return el("a", { class: "problem-link", href, target: "_blank", rel: "noopener noreferrer", text: label });
}

function topicPills(topics) {
  if (!topics.length) return document.createTextNode("—");
  return el("div", { class: "topic-pills" }, topics.map((topic) => el("span", { class: "topic-pill", text: topic })));
}

function easeOutCubic(value) {
  const t = Math.min(1, Math.max(0, value));
  return 1 - Math.pow(1 - t, 3);
}

function animateCount(duration, onFrame) {
  if (reduce) {
    onFrame(1);
    return;
  }
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration);
    onFrame(easeOutCubic(t));
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function whenVisible(node, callback) {
  if (!node) return;
  if (reduce || !("IntersectionObserver" in window)) {
    callback();
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    callback();
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  observer.observe(node);
}

function heatmap(calendar) {
  const tip = document.getElementById("heat-tip");
  const months = el("div", { class: "heat-months", "aria-hidden": "true" }, calendar.months.map((label) => (
    el("span", { class: label ? "heat-month" : "heat-month-slot", text: label })
  )));
  const weeks = el("div", { class: "heat-weeks" }, calendar.weeks.map((days, index) => (
    el("div", { class: "heat-week" }, days.map((day) => el("span", {
      class: "heat-cell",
      "data-level": String(day.level),
      "data-label": day.label,
      "data-detail": day.detail,
      style: "--d:" + index,
      title: day.label + ". " + day.detail,
    })))
  )));
  const dows = el("div", { class: "heat-dows", "aria-hidden": "true" }, DOW.map((label) => el("span", { text: label })));
  const scroll = el("div", { class: "heat-scroll" }, [months, el("div", { class: "heat-body" }, [dows, weeks])]);
  scroll.setAttribute("role", "img");
  scroll.setAttribute("aria-label", calendar.summary);
  const hideTip = () => { if (tip) tip.hidden = true; };
  const showTip = (event) => {
    const cell = event.target.closest(".heat-cell");
    if (!cell || !tip) {
      hideTip();
      return;
    }
    const title = document.createElement("strong");
    title.textContent = cell.dataset.label;
    const detail = document.createElement("span");
    detail.textContent = cell.dataset.detail;
    tip.replaceChildren(title, detail);
    tip.hidden = false;
    const left = Math.min(window.innerWidth - tip.offsetWidth - 12, Math.max(12, event.clientX + 14));
    const top = Math.max(tip.offsetHeight + 12, event.clientY - 10);
    tip.style.left = left + "px";
    tip.style.top = top + "px";
  };
  scroll.addEventListener("pointermove", showTip);
  scroll.addEventListener("pointerleave", hideTip);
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
    el("strong", { class: "count-rate", "data-count": String(rate), text: reduce ? rate + "%" : "0%" }),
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

function fillBars(root) {
  root.querySelectorAll("[data-fill]").forEach((bar) => {
    bar.style.width = bar.dataset.fill + "%";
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
          el("span", { class: "diff-fill " + label.toLowerCase(), "data-fill": String(width) }),
        ]),
        el("span", {
          class: "diff-meta",
          "data-solved": String(row.solved),
          "data-tracked": String(row.tracked),
          text: (reduce ? row.solved : 0) + "/" + row.tracked,
        }),
      ]);
    })),
  ]);
}

function topicsCard(topics) {
  const top = topics.slice(0, 6);
  const max = Math.max(1, ...top.map((topic) => topic.tracked));
  return el("article", { class: "bento-card" }, [
    el("h3", { text: "Top topics" }),
    top.length ? el("ul", { class: "topic-rank" }, top.map((topic) => el("li", {}, [
      el("span", { class: "topic-name", text: topic.label }),
      el("span", { class: "topic-meta", "data-count": String(topic.tracked), text: reduce ? String(topic.tracked) : "0" }),
      el("span", { class: "topic-track" }, [
        el("span", { class: "topic-fill", "data-fill": String(Math.round((topic.tracked / max) * 100)) }),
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
      const title = problem.label;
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
      el("strong", {
        class: "count-solved",
        "data-solved": String(summary.solved),
        "data-tracked": String(summary.tracked),
        text: (reduce ? summary.solved : 0) + " / " + summary.tracked,
      }),
      el("span", {
        class: "count-rate-copy",
        "data-count": String(summary.rate),
        text: (reduce ? summary.rate : 0) + "% of the tracked list",
      }),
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
      el("p", {
        class: "heat-streaks",
        "data-current": String(calendar.currentStreak),
        "data-longest": String(calendar.longestStreak),
        text: "Current " + plural(reduce ? calendar.currentStreak : 0, "day", "days") + " · Longest " + plural(reduce ? calendar.longestStreak : 0, "day", "days"),
      }),
      heatLegend(),
    ]),
  );
}

function playHeroCounts(summary) {
  const text = document.getElementById("hero-solved-text");
  const streak = document.getElementById("hero-streak");
  const badge = document.getElementById("pill-badge");
  animateCount(COUNT_MS, (t) => {
    const solved = Math.round(summary.solved * t);
    const rate = Math.round(summary.rate * t);
    const days = Math.round(summary.streak * t);
    text.textContent = solved + " / " + summary.tracked + " Solved · " + rate + "%";
    streak.textContent = plural(days, "day", "days") + " streak";
    badge.textContent = solved + " / " + summary.tracked + " solved";
  });
}

function playJourneyCounts(root) {
  root.querySelectorAll(".count-solved").forEach((node) => {
    const solved = Number(node.dataset.solved);
    const tracked = Number(node.dataset.tracked);
    animateCount(COUNT_MS, (t) => {
      node.textContent = Math.round(solved * t) + " / " + tracked;
    });
  });
  root.querySelectorAll(".count-rate, .count-rate-copy, .topic-meta[data-count]").forEach((node) => {
    const target = Number(node.dataset.count);
    const suffix = node.classList.contains("count-rate") ? "%"
      : node.classList.contains("count-rate-copy") ? "% of the tracked list"
      : "";
    animateCount(COUNT_MS, (t) => {
      node.textContent = Math.round(target * t) + suffix;
    });
  });
  root.querySelectorAll(".diff-meta").forEach((node) => {
    const solved = Number(node.dataset.solved);
    const tracked = Number(node.dataset.tracked);
    animateCount(COUNT_MS, (t) => {
      node.textContent = Math.round(solved * t) + "/" + tracked;
    });
  });
  const streaks = root.querySelector(".heat-streaks");
  if (streaks) {
    const current = Number(streaks.dataset.current);
    const longest = Number(streaks.dataset.longest);
    animateCount(COUNT_MS, (t) => {
      streaks.textContent = "Current " + plural(Math.round(current * t), "day", "days")
        + " · Longest " + plural(Math.round(longest * t), "day", "days");
    });
  }
}

function setupJourneyMotion() {
  const bento = document.getElementById("bento");
  const heat = document.getElementById("heat-card");
  whenVisible(bento, () => {
    fillBars(bento);
    activateRings(bento);
    playJourneyCounts(bento);
  });
  whenVisible(heat, () => playJourneyCounts(heat));
}

function render(problems) {
  const summary = summarize(problems);
  const calendar = activityCalendar(problems);
  const heroRing = document.getElementById("hero-ring");
  heroRing.style.strokeDasharray = String(RING);
  heroRing.style.strokeDashoffset = String(RING);
  heroRing.dataset.offset = String(RING * (1 - summary.rate / 100));

  renderBento(problems, summary);
  renderHeat(calendar);
  document.getElementById("problems-mount").replaceChildren(renderTable(problems, summary));
  const lamb = mountLamb(document.getElementById("lamb-canvas"), document.getElementById("lamb-tip"));
  lamb.setProblems(problems);
  setupScroll(lamb);
  setupJourneyMotion();
  playHeroCounts(summary);
  // The sections above the table render after load, so land on the right spot again.
  if (window.location.hash === "#problems") {
    document.getElementById("problems").scrollIntoView({ behavior: "instant" });
  }
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const hero = document.getElementById("hero-ring");
    if (hero && hero.dataset.offset) hero.style.strokeDashoffset = hero.dataset.offset;
  }));
}

function setupScroll(lamb) {
  const stage = document.querySelector(".hero-stage");
  const hero = document.querySelector(".hero");
  const onScroll = () => {
    const total = stage.offsetHeight - window.innerHeight;
    const scrolled = Math.min(Math.max(-stage.getBoundingClientRect().top, 0), Math.max(total, 0));
    const desktop = window.innerWidth > 860 && total > 0;
    const progress = desktop ? scrolled / total : 1;
    lamb.setScrollProgress(reduce ? 1 : progress);
    if (!reduce && desktop) {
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
  initTheme();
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
