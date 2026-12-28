import { mountList, walker } from "./explain-list.js";

// Runs the Java solution on the list and records one frame per visible move.
// `lines` are the 1-based lines of the solution shown on the page.
function buildSteps(list) {
  const { head, tail, next, name, value, where } = walker(list);
  const steps = [];
  let part = "Part 1: is there a loop?";
  let slow = head;
  let fast = head;
  const add = (lines, text, { extra = [], path = [], mover = "", answer } = {}) => steps.push({
    lines, text, path, mover, answer, slow, fast,
    values: [part, `slow = ${name(slow)}`, `fast = ${name(fast)}`, ...extra],
  });

  add([3, 4], head === null
    ? 'The list is empty, so head is null, which means "nothing there". Both runners are null too.'
    : `Both runners start at head, which is ${name(head)}.`, { extra: [`head = ${name(head)}`] });

  for (let round = 1; ; round += 1) {
    if (fast === null || next(fast) === null) {
      const reason = head === null ? "fast is null, so it has nowhere to go"
        : fast === null ? "fast is null, so it already ran off the end" : `${name(fast)} is the last one`;
      add([7], `Round ${round}: is there a node ahead of fast? No, ${reason}. So stop.`, { extra: fast === null ? [] : ["fast.next = null"] });
      add([22], `${head === null ? "There are no nodes" : "Fast reached the end"}, so this list has no loop. Return null.`);
      return steps;
    }
    add([7], `Round ${round}: is there a node ahead of fast? Yes, ${name(next(fast))}. So keep going.`,
      { extra: [`fast.next = ${name(next(fast))}`] });
    let from = slow;
    slow = next(from);
    add([8], `Slow takes 1 step: ${value(from)} → ${value(slow)}.`, { path: [from], mover: "slow" });
    from = fast;
    const middle = next(from);
    fast = next(middle);
    add([9], `Fast takes 2 steps: ${value(from)} → ${value(middle)} → ${value(fast)}.`, { path: [from, middle], mover: "fast" });
    if (slow === fast) break;
    add([11], `Are they on the same node? No, slow is ${where(slow)} and fast is ${where(fast)}. Go again.`,
      { extra: ["slow == fast is false"] });
  }
  add([11], `Both are on ${name(slow)}, so there is a loop. But ${name(slow)} is only where they met. Next, find where the loop starts.`,
    { extra: ["slow == fast is true"] });

  part = "Part 2: where does it start?";
  slow = head;
  add([13], `Slow goes back to head, which is ${name(slow)}. Fast stays on ${name(fast)}.`, { extra: [`head = ${name(head)}`] });
  let count = 0;
  while (slow !== fast) {
    count += 1;
    add([14], `Are they on different nodes? Yes, slow is ${where(slow)} and fast is ${where(fast)}. So keep going.`,
      { extra: ["slow != fast is true"] });
    let from = slow;
    slow = next(from);
    add([15], `Slow takes 1 step: ${value(from)} → ${value(slow)}.`, { path: [from], mover: "slow" });
    from = fast;
    fast = next(from);
    add([16], `Fast takes only 1 step now: ${value(from)} → ${value(fast)}.`, { path: [from], mover: "fast" });
  }
  add([14], count
    ? `Both are on ${name(slow)} now, so stop. Each of them took ${count} ${count === 1 ? "step" : "steps"} to get here.`
    : `Both are already on ${name(slow)}, so there are no steps to take.`, { extra: ["slow != fast is false"] });
  add([18], `Return slow, which is ${name(slow)}. That is where the loop starts: ${tail === slow ? "it points back to itself" : `${name(tail)} points back to it`}.`,
    { answer: slow });
  return steps;
}

mountList(buildSteps);
