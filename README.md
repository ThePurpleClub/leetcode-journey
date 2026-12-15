# LeetCode Journey

A static practice tracker for Monica's NVIDIA interview prep. It shows what is lined up, what is solved, and what is next. Every number on the page is computed from [`data/problems.json`](data/problems.json).

**Live site:** https://thepurpleclub.github.io/leetcode-journey/

![LeetCode Journey dashboard with an activity heatmap, three tracked problems, and Valid Sudoku next up](assets/screenshot.png)

## Add or update a problem

Edit `data/problems.json`. Each problem is one line. Keep the surrounding `[ ]`, put a comma between lines, and do not leave a comma after the last problem.

To add a problem, copy a line and change it:

```json
{"number": 1, "title": "Two Sum", "url": "https://leetcode.com/problems/two-sum/", "difficulty": "Easy", "topics": ["Array", "Hash Table"], "status": "Added", "dateAdded": "2026-12-15", "source": {"name": "CodeJeet – NVIDIA", "url": "https://codejeet.com/company/nvidia"}}
```

To mark one solved, change that same line: set `"status"` to `"Solved"` and add `"dateSolved"` (`YYYY-MM-DD`). `"minutes"` and `"notes"` are optional.

| Field | Required | Values |
| --- | --- | --- |
| `number` | yes | LeetCode problem number |
| `title` | yes | Problem title |
| `url` | yes | Link to the problem |
| `difficulty` | yes | `Easy`, `Medium`, or `Hard` |
| `topics` | yes | Array of topic names |
| `status` | yes | `Added`, `Attempted`, `Solved`, or `Revisit` |
| `dateAdded` | yes | `YYYY-MM-DD` |
| `dateSolved` | when solved | `YYYY-MM-DD` |
| `minutes` | no | Time spent |
| `notes` | no | Short reminder. Shown under the title, and on Next up |
| `source.name` | yes | Where the problem came from |
| `source.url` | yes | Link to that list |

`Solved` counts toward the solve rate, the difficulty chart, and the solving streak. That streak is consecutive days with at least one solve, ending today, or yesterday if today has none yet. The activity graph counts a day you added a problem, and counts a solve twice as much. Its current and longest streaks are consecutive days you added or solved something. Sections with nothing to show (for example Recently solved, while nothing is solved) stay hidden.

Commit the file to `main`. GitHub Actions publishes the site. There is no build step.

## GitHub Pages

The workflow is [`.github/workflows/pages.yml`](.github/workflows/pages.yml). It deploys the repository root on every push to `main`.

Pages has to be switched on once, in the repo settings:

1. Open [Settings → Pages](https://github.com/ThePurpleClub/leetcode-journey/settings/pages).
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.

After the first successful run, the site is at https://thepurpleclub.github.io/leetcode-journey/.
