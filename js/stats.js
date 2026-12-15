const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const STATUSES = ["Added", "Attempted", "Solved", "Revisit"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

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

function minutesOf(value) {
  if (value == null || value === "") return null;
  const number = typeof value === "number" ? value : Number(String(value).trim());
  return Number.isFinite(number) ? number : null;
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
    if (item.number == null || item.number === "" || !String(item.title ?? "").trim()) {
      warnings.push(where + " is missing a number or title and was skipped.");
      return;
    }
    const source = item.source && typeof item.source === "object" ? item.source : {};
    problems.push({
      number: item.number,
      title: String(item.title).trim(),
      url: item.url ? String(item.url).trim() : "",
      difficulty: canonical(item.difficulty, DIFFICULTIES, "Unknown"),
      topics: Array.isArray(item.topics) ? item.topics.filter(Boolean).map((topic) => String(topic)) : [],
      status: canonical(item.status, STATUSES, "Added"),
      dateAdded: item.dateAdded ? String(item.dateAdded).trim() : "",
      dateSolved: item.dateSolved ? String(item.dateSolved).trim() : "",
      minutes: minutesOf(item.minutes),
      notes: item.notes ? String(item.notes).trim() : "",
      source: {
        name: source.name ? String(source.name).trim() : "",
        url: source.url ? String(source.url).trim() : "",
      },
    });
  });
  return { problems, warnings };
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
