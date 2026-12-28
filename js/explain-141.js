import { mountList, walker } from "./explain-list.js";

// Runs the Java solution on the list and records one frame per visible move.
// `lines` are the 1-based lines of the solution shown on the page.
function buildSteps(list) {
  const { head, next, name, value, where } = walker(list);
  const steps = [];
  let slow;
  let fast;
  const add = (lines, text, { extra = [], path = [], mover = "", answer } = {}) => steps.push({
    lines, text, path, mover, answer, slow, fast,
    values: [...(slow === undefined ? [] : [`slow = ${name(slow)}`, `fast = ${name(fast)}`]), ...extra],
  });

  const quickCheck = 'First, a quick check. null means "nothing there".';
  if (head === null) {
    add([4, 5], `${quickCheck} The list is empty, so head is null. There is nothing to follow, so return false.`, { extra: ["head = null"] });
    return steps;
  }
  const extra = [`head = ${name(head)}`, `head.next = ${name(next(head))}`];
  if (next(head) === null) {
    add([4, 5], `${quickCheck} head is ${name(head)} and nothing comes after it, so there is no loop. Return false.`, { extra });
    return steps;
  }
  add([4], `${quickCheck} head is ${name(head)} and it leads to ${next(head) === head ? "itself" : name(next(head))}, so there is a path to follow.`, { extra });
  slow = head;
  fast = head;
  add([7, 8], `Both runners start at head, which is ${name(head)}.`);

  for (let round = 1; ; round += 1) {
    if (fast === null || next(fast) === null) {
      add([11], `Round ${round}: is there a node ahead of fast? No, ${fast === null ? "fast is null, so it already ran off the end" : `${name(fast)} is the last one`}. So stop.`,
        { extra: fast === null ? [] : ["fast.next = null"] });
      add([17], "Fast reached the end, so this list has no loop. Return false.");
      return steps;
    }
    add([11], `Round ${round}: is there a node ahead of fast? Yes, ${name(next(fast))}. So keep going.`,
      { extra: [`fast.next = ${name(next(fast))}`] });
    let from = slow;
    slow = next(from);
    add([12], `Slow takes 1 step: ${value(from)} → ${value(slow)}.`, { path: [from], mover: "slow" });
    from = fast;
    const middle = next(from);
    fast = next(middle);
    add([13], `Fast takes 2 steps: ${value(from)} → ${value(middle)} → ${value(fast)}.`, { path: [from, middle], mover: "fast" });
    if (slow === fast) break;
    add([14], `Are they on the same node? No, slow is ${where(slow)} and fast is ${where(fast)}. Go again.`,
      { extra: ["slow == fast is false"] });
  }
  add([14], `Both are on ${name(slow)}. Fast can only end up back with slow if the path loops, so return true.`,
    { extra: ["slow == fast is true"], answer: slow });
  return steps;
}

mountList(buildSteps);
