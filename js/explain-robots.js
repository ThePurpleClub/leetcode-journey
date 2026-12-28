import { svg } from "./explain-player.js";

// Shared by both solutions on the Robot Dance Show page.

// Robot names in starting order: m A's, then n B's, then k C's.
export function robotNames({ m, n, k }) {
  const team = (letter, size) => Array.from({ length: size }, (_, i) => letter + (i + 1));
  return [...team("A", m), ...team("B", n), ...team("C", k)];
}

// Same as findCorrectRobot() in the Java: which robot belongs in this spot?
export function correctRobotFor({ m, n, k }, spot) {
  if (spot < k) return spot + m + n;
  if (spot < k + n) return spot - k + m;
  return spot - k - n;
}

export const teamClass = (name) => "team-" + name[0].toLowerCase();

export function robotNode(name) {
  return svg("g", { class: "robot " + teamClass(name) }, [
    svg("g", { class: "hop" }, [
      svg("path", { class: "wire", d: "M0 -74V-82" }),
      svg("circle", { class: "tip", cx: 0, cy: -84, r: 4 }),
      svg("path", { class: "arms" }),
      svg("circle", { class: "hands", cx: -29, r: 5.5 }),
      svg("circle", { class: "hands", cx: 29, r: 5.5 }),
      svg("path", { class: "legs", d: "M-9 -24V-4M9 -24V-4" }),
      svg("path", { class: "feet", d: "M-16 -2H-5M5 -2H16" }),
      svg("rect", { x: -16, y: -76, width: 32, height: 23, rx: 7 }),
      svg("circle", { class: "eyes", cx: -6, cy: -66, r: 3 }),
      svg("circle", { class: "eyes", cx: 6, cy: -66, r: 3 }),
      svg("path", { class: "mouth" }),
      svg("rect", { x: -20, y: -51, width: 40, height: 30, rx: 7 }),
      svg("text", { x: 0, y: -29 }, [name]),
    ]),
  ]);
}
