# When does remembering food help?

**C2 recovered the population loss from C1. Its advantage over reactive foraging remains uncertain.** A much simpler rule helped when food sources were concentrated in a few stationary patches.

![Extinction rates in two landscapes](extinction.svg)

## Three strategies across the original adversity study

| Strategy | Mean population | Mean meals | Extinct at 5 food/s | Extinct at 2.5 food/s |
|---|---:|---:|---:|---:|
| C0 · reactive | 20.159 | 683.0 | 12/900 | 205/900 |
| C1 · recent location | 19.613 | 658.3 | 6/900 | 301/900 |
| C2 · predictive | 20.155 | 685.6 | 3/900 | 198/900 |

The primary outcome averages living cells across all 4,800 ticks, including zeros after extinction. C2 gained 0.542 cells over C1 (95% interval +0.332 to +0.753). Relative to C0 the difference was −0.003 (−0.195 to +0.188). Under scarcity, C2 reduced extinction by 11.4 percentage points relative to C1 (3.8 to 19.1 points lower). Against C0 the difference was −0.8 points (−7.6 to +6.0).

C2 started 34,746 routes compared with 670,159 for C1. Just 384 C2 trips ended when the nearest visible food was within 30 units of the intended site. This records a sighting, not a meal. The conservative rule mainly avoided trips. We have no evidence that it learned a reliable replenishment schedule.

We matched [C0](../adversity/runs.csv), [C1](../spatial/runs.csv) and [C2](runs.csv) by 100 seeds, 2 food rates, 3 volatility settings and 3 trade policies. Each run starts with 18 cells and 210 food pieces and lasts 160 seconds. Seeds align initial conditions within a landscape. Subsequent draws can diverge as choices change.

## What does the forecast use?

All strategies prioritize visible food. C0 otherwise explores. C1 revisits recent places and drops empty sites. C2 and Repeat require two meals within 30 units of a site's last meal, retain empty checks and wait three seconds after a meal or empty check. They keep three sites for 18 seconds after the latest meal at each site. Repeat picks the most recent eligible site. C2 picks the highest score above 2 energy units.

- Each site records mean energy per meal, meal count, empty checks and the gap between meals, smoothed with equal weight on the previous estimate and the newest gap.
- Estimated readiness is one minus exponential decay over the elapsed time since the latest observation plus expected travel time, using the estimated meal gap floored at half a second as the time scale.
- Confidence starts from (meals − 1) / (meals + empty checks) and halves every 12 seconds since the last meal.
- The score is mean reward × readiness × confidence minus travel energy at current speed along the shortest wrapped path to the site.

These are heuristic estimates. A meal gap can reflect nearby uneaten food or absence from the site. Cells have no access to hidden food, future weather or patch centres. Forecasting itself has no energy charge. Each world uses a single strategy, so the study measures population performance. It does not measure selection between heritable strategies.

## Landscape check and independent replication

With contextual trading, 2.5 food/s and 100% volatility, we tested four strategies on [100 fresh seeds](check.csv) and [100 additional seeds](replicate.csv). Each batch contains 800 worlds. The standard landscape has 13 drifting centres, speed 6 and 58% clustering. The concentrated landscape has three fixed centres and 100% clustering. Regional redistribution and droughts remain active. The comparison changes several properties together.

| Extinction | C0 | C1 | Repeat | C2 |
|---|---:|---:|---:|---:|
| Standard · first batch | 33% | 26% | 24% | 23% |
| Concentrated · first batch | 51% | 31% | 23% | 49% |
| Standard · replication | 24% | 31% | 30% | 21% |
| Concentrated · replication | 44% | 29% | 27% | 39% |

In the replication, Repeat reduced extinction by 17 points versus C0 in the concentrated landscape (95% interval 3.8 to 30.2 points lower). Its effect shifted by −23 points between landscapes (−41.5 to −4.5). Repeat also sustained 0.70 more cells than C0 there (+0.17 to +1.24). The 12-point extinction gap between Repeat and C2 in that landscape remains uncertain (−25.3 to +1.3 points for Repeat minus C2). C1 also performed well there. We cannot attribute the benefit uniquely to requiring two meals.

The next test could vary only the number of patches, keeping drift and clustering fixed. A separate calibration test could compare predicted reward with observed energy after each trip.

## Reproduce

Run from the repository root with Node and Python 3. The last command alone analyzes the committed data. [Summary](summary.csv) reports C2 minus each control. The script also prints Repeat comparisons and interactions. We average within each seed before computing paired 95% t intervals across 100 seeds. Subgroup analyses are exploratory with no multiple-testing adjustment.

```sh
node experiments/prediction/run.js > experiments/prediction/runs.csv
node experiments/prediction/check.js > experiments/prediction/check.csv
node experiments/prediction/check.js --replicate > experiments/prediction/replicate.csv
python3 experiments/prediction/analyze.py
node --test
```

In the Laboratory select C0 vs C2, fresh founders, first seed 438416, one pair, 160 seconds, 2.5 food/s and 100% volatility with default parameters. Mean cells should read 14.73 and 13.74. To explore the concentrated landscape, set World → Food patches to 3, Food → Clustering to 100 and Climate → Patch speed to 0, then apply and restart. Choose C0 vs Repeat and vary the seed.
