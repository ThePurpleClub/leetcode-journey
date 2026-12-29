const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const STATUSES = ["Added", "Attempted", "Solved", "Revisit"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ADDED_WEIGHT = 1;
const SOLVED_WEIGHT = 2;
const CALENDAR_DAYS = 26 * 7;

function canonical(value, allowed, fallback) {
  const found = allowed.find((item) => item.toLowerCase() === String(value ?? "").trim().toLowerCase());
  if (found) return found;
  const text = String(value ?? "").trim();
  return text || fallback;
}

export function formatDate(iso) {
  if (!iso) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso).trim());
  if (!match) return String(iso);
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return String(iso);
  return month + " " + Number(match[3]) + ", " + match[1];
}

export function plural(count, one, many) {
  return count + " " + (count === 1 ? one : many);
}

function dayNumber(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso).trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return Math.round(Date.UTC(year, month - 1, day) / 86400000);
}

function todayNumber(now) {
  return Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
}

function isoFromDay(day) {
  const date = new Date(day * 86400000);
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dateNum = String(date.getUTCDate()).padStart(2, "0");
  return date.getUTCFullYear() + "-" + month + "-" + dateNum;
}

function weekdayOf(day) {
  return new Date(day * 86400000).getUTCDay();
}

function nameList(items) {
  const names = items.map((item) => item.title);
  if (names.length <= 1) return names[0] || "";
  if (names.length === 2) return names[0] + " and " + names[1];
  return names.slice(0, -1).join(", ") + ", and " + names[names.length - 1];
}

function levelFor(weight, max) {
  if (weight <= 0 || max <= 0) return 0;
  const ratio = weight / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

function describeActivity(added, solved) {
  const solvedLabels = new Set(solved.map((item) => item.label));
  const both = added.filter((item) => solvedLabels.has(item.label));
  const bothLabels = new Set(both.map((item) => item.label));
  const addedOnly = added.filter((item) => !bothLabels.has(item.label));
  const solvedOnly = solved.filter((item) => !bothLabels.has(item.label));
  const parts = [];
  if (both.length) parts.push(nameList(both) + " added and solved");
  if (addedOnly.length) parts.push(nameList(addedOnly) + " added");
  if (solvedOnly.length) parts.push(nameList(solvedOnly) + " solved");
  return parts.join(". ");
}

function minutesOf(value) {
  if (value == null || value === "") return null;
  const number = typeof value === "number" ? value : Number(String(value).trim());
  return Number.isFinite(number) ? number : null;
}

// Only pages inside this site's problems/ folder are allowed.
function explainerPath(value) {
  const path = String(value ?? "").trim();
  return /^problems\/[\w-]+\.html$/.test(path) ? path : "";
}

export function prepareProblems(raw) {
  if (!Array.isArray(raw)) {
    throw new Error("data/problems.json must be a JSON array, with one problem object per line.");
  }
  const warnings = [];
  const problems = [];
  raw.forEach((item, index) => {
    const where = "Problem " + (index + 1);
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      warnings.push(where + " is not an object and was skipped.");
      return;
    }
    const title = String(item.title ?? "").trim();
    if (!title) {
      warnings.push(where + " is missing a title and was skipped.");
      return;
    }
    const number = item.number ?? ""; // Only LeetCode problems have one.
    const source = item.source && typeof item.source === "object" ? item.source : {};
    problems.push({
      number,
      title,
      label: number === "" ? title : "#" + number + " " + title,
      url: item.url ? String(item.url).trim() : "",
      difficulty: canonical(item.difficulty, DIFFICULTIES, "Unknown"),
      topics: Array.isArray(item.topics) ? item.topics.filter(Boolean).map((topic) => String(topic)) : [],
      status: canonical(item.status, STATUSES, "Added"),
      dateAdded: item.dateAdded ? String(item.dateAdded).trim() : "",
      dateSolved: item.dateSolved ? String(item.dateSolved).trim() : "",
      minutes: minutesOf(item.minutes),
      notes: item.notes ? String(item.notes).trim() : "",
      explainer: explainerPath(item.explainer),
      animated: item.animated !== false,
      source: {
        name: source.name ? String(source.name).trim() : "",
        url: source.url ? String(source.url).trim() : "",
      },
    });
  });
  return { problems, warnings };
}

function activityDays(problems, now = new Date()) {
  const today = todayNumber(now);
  const byDay = new Map();
  const touch = (day) => {
    if (day == null || day > today) return null;
    let entry = byDay.get(day);
    if (!entry) {
      entry = { added: [], solved: [] };
      byDay.set(day, entry);
    }
    return entry;
  };
  for (const problem of problems) {
    const added = touch(dayNumber(problem.dateAdded));
    if (added) added.added.push({ label: problem.label, title: problem.title });
    if (problem.status !== "Solved") continue;
    const solved = touch(dayNumber(problem.dateSolved));
    if (solved) solved.solved.push({ label: problem.label, title: problem.title });
  }
  return { today, byDay };
}

export function activityStreaks(problems, now = new Date()) {
  const { today, byDay } = activityDays(problems, now);
  const days = new Set(byDay.keys());
  let cursor = days.has(today) ? today : today - 1;
  let current = 0;
  while (days.has(cursor)) {
    current += 1;
    cursor -= 1;
  }
  const sorted = [...days].sort((a, b) => a - b);
  let longest = 0;
  let run = 0;
  let previous = null;
  for (const day of sorted) {
    run = previous != null && day === previous + 1 ? run + 1 : 1;
    if (run > longest) longest = run;
    previous = day;
  }
  return { current, longest };
}

export function activityCalendar(problems, now = new Date()) {
  const { today, byDay } = activityDays(problems, now);
  const streaks = activityStreaks(problems, now);
  let earliest = null;
  for (const day of byDay.keys()) {
    if (earliest == null || day < earliest) earliest = day;
  }
  let start = today - (CALENDAR_DAYS - 1);
  start -= weekdayOf(start);
  if (earliest != null) {
    const earliestSunday = earliest - weekdayOf(earliest);
    if (earliestSunday < start) start = earliestSunday;
  }

  const weeks = [];
  for (let weekStart = start; weekStart <= today; weekStart += 7) {
    const days = [];
    for (let offset = 0; offset < 7; offset += 1) {
      const day = weekStart + offset;
      if (day > today) break;
      const entry = byDay.get(day) || { added: [], solved: [] };
      const weight = entry.added.length * ADDED_WEIGHT + entry.solved.length * SOLVED_WEIGHT;
      const date = new Date(day * 86400000);
      const detail = weight === 0 ? "No problems added or solved" : describeActivity(entry.added, entry.solved);
      days.push({
        iso: isoFromDay(day),
        label: WEEKDAYS[date.getUTCDay()] + ", " + formatDate(isoFromDay(day)),
        month: date.getUTCMonth(),
        dayOfMonth: date.getUTCDate(),
        weight,
        detail,
        active: weight > 0,
      });
    }
    if (days.length) weeks.push(days);
  }

  let max = 0;
  for (const week of weeks) {
    for (const day of week) if (day.weight > max) max = day.weight;
  }
  for (const week of weeks) {
    for (const day of week) day.level = levelFor(day.weight, max);
  }

  const months = weeks.map((days, index) => {
    const firstOfMonth = days.find((day) => day.dayOfMonth === 1);
    if (index === 0 || firstOfMonth) {
      const named = firstOfMonth || days[0];
      return MONTHS[named.month];
    }
    return "";
  });

  const activeDays = [];
  for (const week of weeks) {
    for (const day of week) if (day.active) activeDays.push(day.label + ": " + day.detail);
  }
  const range = formatDate(isoFromDay(start)) + " to " + formatDate(isoFromDay(today));
  const summary = activeDays.length
    ? "Activity from " + range + ". " + activeDays.join(". ") + "."
    : "Activity from " + range + ". No problems added or solved in this range.";

  return {
    weeks,
    months,
    summary,
    currentStreak: streaks.current,
    longestStreak: streaks.longest,
    hasActivity: byDay.size > 0,
  };
}

export function solvingStreak(problems, now = new Date()) {
  const days = new Set();
  for (const problem of problems) {
    if (problem.status !== "Solved" || !problem.dateSolved) continue;
    const day = dayNumber(problem.dateSolved);
    if (day != null) days.add(day);
  }
  const today = todayNumber(now);
  let cursor = days.has(today) ? today : today - 1;
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor -= 1;
  }
  return streak;
}

export function nextUpCopy(problem, solvedCount) {
  if (problem.notes) {
    if (solvedCount === 0) {
      const gap = /[.!?]$/.test(problem.notes) ? " " : ". ";
      return problem.notes + gap + "A clean pass here is your first solve.";
    }
    return problem.notes;
  }
  const topics = problem.topics.join(", ");
  const meta = topics ? problem.difficulty + " · " + topics : problem.difficulty;
  return meta + ". A good one to knock out next.";
}

export function summarize(problems, now = new Date()) {
  const tracked = problems.length;
  const solvedList = problems.filter((problem) => problem.status === "Solved");
  const solved = solvedList.length;
  const rate = tracked === 0 ? 0 : Math.round((solved / tracked) * 100);
  const streak = solvingStreak(problems, now);

  const seen = new Set(problems.map((problem) => problem.difficulty));
  const labels = DIFFICULTIES.filter((label) => seen.has(label));
  for (const label of [...seen].filter((item) => !DIFFICULTIES.includes(item)).sort()) labels.push(label);
  const byDifficulty = labels.map((label) => ({
    label,
    tracked: problems.filter((problem) => problem.difficulty === label).length,
    solved: problems.filter((problem) => problem.difficulty === label && problem.status === "Solved").length,
  }));

  const topicMap = new Map();
  for (const problem of problems) {
    for (const topic of problem.topics) {
      const current = topicMap.get(topic) || { tracked: 0, solved: 0 };
      current.tracked += 1;
      if (problem.status === "Solved") current.solved += 1;
      topicMap.set(topic, current);
    }
  }
  const topics = [...topicMap.entries()]
    .map(([label, value]) => ({ label, tracked: value.tracked, solved: value.solved }))
    .sort((a, b) => b.tracked - a.tracked || a.label.localeCompare(b.label));

  const next = problems.find((problem) => problem.status !== "Solved") || null;
  const recent = solvedList
    .filter((problem) => problem.dateSolved)
    .slice()
    .sort((a, b) => b.dateSolved.localeCompare(a.dateSolved) || String(a.number).localeCompare(String(b.number)))
    .slice(0, 5);

  const sources = [];
  const seenSources = new Set();
  for (const problem of problems) {
    if (!problem.source.name || !problem.source.url) continue;
    const key = problem.source.name + "\n" + problem.source.url;
    if (seenSources.has(key)) continue;
    seenSources.add(key);
    sources.push(problem.source);
  }

  let lead;
  if (tracked === 0) {
    lead = "No problems yet. Add one to data/problems.json to start the journey.";
  } else if (solved === 0) {
    lead = plural(tracked, "problem is", "problems are") + " lined up and the first solve is the next milestone.";
  } else {
    lead = "You have solved " + solved + " of " + tracked + " tracked problems. Keep the momentum going.";
  }

  return {
    tracked,
    solved,
    rate,
    streak,
    streakDetail: streak === 0 ? "Solve one today to start it" : "",
    lead,
    byDifficulty,
    topics,
    next,
    nextCopy: next ? nextUpCopy(next, solved) : "",
    recent,
    showSolvedCol: solved > 0,
    showMinutes: problems.some((problem) => problem.minutes != null),
    sources,
  };
}

export function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return url.href;
  } catch {
    return "";
  }
  return "";
}
