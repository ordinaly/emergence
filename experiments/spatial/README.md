# Does returning to recent meals help cells survive?

The simple return rule reduced average population by **0.55 cells** across 1,800 matched pairs (95% paired interval −0.78 to −0.31). Under scarcity, 96 more worlds went extinct with memory enabled.

| Food per second | Mean population off → on | Extinctions off → on | Change in extinction risk (95% interval) |
|---|---:|---:|---:|
| 5 | 25.82 → 25.23 | 12 → 6 of 900 | −0.7 points (−1.9 to +0.6) |
| 2.5 | 14.50 → 14.00 | 205 → 301 of 900 | +10.7 points (+2.7 to +18.6) |

The endpoint alone tells a different story at normal supply. Final population rose from 22.57 to 24.88 even though mean population over time fell. Under scarcity, time below five cells rose from 67.25 to 76.17 seconds.

## What cells know

A cell stores its three most recent meal locations, merging observations within 30 units. Visible food takes priority. Otherwise the cell steers toward the newest eligible site beyond sensory range, taking the short route across world edges. It waits three seconds before considering a site, forgets after 18 seconds and removes a target when it comes within range with no food in sight. Newborns start empty. Movement costs and trade rules remain unchanged.

Of 670,159 return attempts, 550,403 (82.1%) ended in an empty check. Other attempts include interrupted trips, expiry and death. We cannot infer a success rate from these counters. Returning to a depleted location may displace exploration. The experiment measures this specific rule and cannot establish the general value of intelligence.

## Matched study

We paired [original controls](../adversity/runs.csv) with [memory runs](runs.csv) by seed, food rate, volatility (0, 50 or 100%) and trade policy (fixed, general or contextual). Each world starts with 18 founders and 210 food particles. The primary measure averages living cells over 4,800 ticks (160 seconds), including zeros after extinction. Shared seeds match initial conditions. Paths and random draws can diverge after decisions differ.

For each comparison we average paired differences within each of 100 seeds before computing a two-sided 95% t interval across seeds. [Summary](summary.csv) gives on minus off, with extinction expressed as a fraction. Subgroup intervals are exploratory without multiplicity adjustment. The difference in mean population effects between highest and lowest volatility was −0.04 cells (−0.43 to +0.34).

## Could moving patches explain the loss?

[400 further runs](drift.csv) used 100 fresh seeds, contextual trade, 2.5 food per second and 100% volatility. Each seed crossed memory off/on with patch drift 0 or 6. With fixed centres, memory reduced meals by 25.68 per run (−40.73 to −10.63). Moving centres gave a similar reduction of 24.05 (−39.32 to −8.78). The difference between population effects was −0.08 cells (−0.53 to +0.36). The meal penalty persisted with stationary centres, though smaller drift effects remain possible.

A next test could compare this rule with returning only after repeated meals in the same area, while tracking meals following a return.

## Reproduce from the repository root

Run the last command alone to analyze the committed data.

```sh
node experiments/spatial/run.js > experiments/spatial/runs.csv
node experiments/spatial/drift.js > experiments/spatial/drift.csv
python3 experiments/spatial/analyze.py
```

In the Laboratory choose **Spatial memory off vs on**, fresh founders, seed 438416, one pair, 2.5 food/s, 100% volatility and 160 seconds with default settings. Mean cells should be 14.73 and 12.89, with 201 return attempts and 180 empty checks in the enabled arm.
