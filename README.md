# Data Structures & Algorithms Journey

A static practice tracker for Monica's NVIDIA interview prep. The page reads [`data/problems.json`](data/problems.json) and computes every stat from that file. There is no build step.

**Live site:** https://thepurpleclub.github.io/leetcode-journey/

![Data Structures & Algorithms Journey hero with the Space Needle and orbiting problem nodes](assets/screenshot.png)

The hero is a point-cloud Space Needle. Each tracked problem sits on the structure: green when solved, purple when still added. Hover a node for the problem number, title, difficulty, and status. Drag the needle to rotate it. A floating pill nav stays visible with links to Overview, Journey, and Problems plus a live solved count and a light/dark theme toggle. Behind the needle is a flat drawing of the downtown skyline and Mount Rainier, like the view from Kerry Park. Dark mode is a near-black Seattle night with an clover green (`#06da37`) Space Needle, pale green solved nodes, and violet added nodes. The first visit follows `prefers-color-scheme`; later visits keep the saved choice. As you scroll, the tower settles into place, solved stats count up, and the progress bars fill.

**Journey at a glance** is a four-card grid computed from the data file:

1. Total solved, with a circular solve-rate ring.
2. Difficulty breakdown for Easy, Medium, and Hard.
3. The most frequent topics.
4. The next unsolved problems, each linked to LeetCode.

An activity heatmap card sits below the grid. The full problem table follows, with search and pill filters for All, Solved, Added, Easy, Medium, and Hard.

## Problem explainers

A problem can have its own page with the solution, its time and space complexity, and a step-by-step animation. So far these are [#287 Find the Duplicate Number](problems/287.html), [#200 Number of Islands](problems/200.html), [#190 Reverse Bits](problems/190.html), [#141 Linked List Cycle](problems/141.html), [#142 Linked List Cycle II](problems/142.html), [Jensen's Robot Dance Show](problems/robot-dance-show.html), [#2571 Minimum Operations to Reduce an Integer to 0](problems/2571.html), [#20 Valid Parentheses](problems/20.html), and [Network Layer Execution Order](problems/network-layer-execution-order.html). Their titles in the table show **Watch and learn** and open those pages.

[#15 3Sum](problems/15.html), [#36 Valid Sudoku](problems/36.html), [#121 Best Time to Buy and Sell Stock](problems/121.html), [#347 Top K Frequent Elements](problems/347.html), [#412 Fizz Buzz](problems/412.html), [#1046 Last Stone Weight](problems/1046.html), [#3658 GCD of Odd and Even Sums](problems/3658.html), [#4010 Maximize Pair Strength Using GCD](problems/4010.html), and [Query a Header-Encoded Matrix](problems/query-header-encoded-matrix.html) have pages with no animation. Their titles show **See the solution**, because their lines in the data file have `"animated": false`.

Each animated page also has a **Try your own input** box that runs the animation on whatever you enter, and says in plain words what to change when the problem doesn't allow it or it won't fit the picture.

Each animated page is `problems/<number>.html` with its animation in `js/explain-<number>.js`. A problem without a LeetCode number uses a short name instead, such as `robot-dance-show`. The step controls are shared in `js/explain-player.js`, the input box in `js/explain-input.js`, and the arrow pictures in `js/explain-graph.js`. #141 and #142 also share `js/explain-list.js`. The robot page shows two solutions: the second one is in `js/explain-robot-formula.js`, and both draw their robots with `js/explain-robots.js`. The network page works out where its layers and arrows go in `js/explain-network.js`. The styles are in `css/explain.css`.

## Add or update a problem

Edit `data/problems.json`. Each problem is one line. Keep the surrounding `[ ]`, put a comma between lines, and do not leave a comma after the last problem.

To add a problem, copy a line and change it:

```json
{"number": 1, "title": "Two Sum", "url": "https://leetcode.com/problems/two-sum/", "difficulty": "Easy", "topics": ["Array", "Hash Table"], "status": "Added", "dateAdded": "2026-12-15", "source": {"name": "CodeJeet – NVIDIA", "url": "https://codejeet.com/company/nvidia"}}
```

To mark one solved, change that same line: set `"status"` to `"Solved"` and add `"dateSolved"` (`YYYY-MM-DD`). `"minutes"` and `"notes"` are optional.

| Field | Required | Values |
| --- | --- | --- |
| `number` | LeetCode only | LeetCode problem number. Leave it out for problems from other sites |
| `title` | yes | Problem title |
| `url` | yes | Link to the problem |
| `difficulty` | yes | `Easy`, `Medium`, or `Hard` |
| `topics` | yes | Array of topic names |
| `status` | yes | `Added`, `Attempted`, `Solved`, or `Revisit` |
| `dateAdded` | yes | `YYYY-MM-DD` |
| `dateSolved` | when solved | `YYYY-MM-DD` |
| `minutes` | no | Time spent |
| `notes` | no | Short reminder. Shown in the Next up callout when that problem is next |
| `explainer` | no | Path to an explainer page in `problems/`, such as `problems/287.html` |
| `animated` | no | `false` when the explainer page has no animation |
| `source.name` | yes | Where the problem came from |
| `source.url` | yes | Link to that list |

`Solved` counts toward the solve rate, the difficulty chart, and the solving streak. That streak is consecutive days with at least one solve, ending today, or yesterday if today has none yet. The activity heatmap counts a day you added a problem, and counts a solve twice as much. Its current and longest streaks are consecutive days you added or solved something.

Commit the file to `main`. GitHub Actions publishes the site.

## GitHub Pages

The workflow is [`.github/workflows/pages.yml`](.github/workflows/pages.yml). It deploys the repository root on every push to `main`.

Pages has to be switched on once, in the repo settings:

1. Open [Settings → Pages](https://github.com/ThePurpleClub/leetcode-journey/settings/pages).
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.

After the first successful run, the site is at https://thepurpleclub.github.io/leetcode-journey/.
