# Does cognitive upkeep change which families spread?

**Charging for memory and prediction increased the share of time lived by reactive families in both landscapes.** In standard worlds their share rose from 39.1% to 45.4% (+6.2 percentage points, paired 95% interval +4.4 to +8.0). In clustered worlds it rose from 38.0% to 41.2% (+3.3 points, +1.0 to +5.5).

## Share of total time alive by current strategy

| Strategy | Founders | Standard, free | Standard, paid | Clustered, free | Clustered, paid |
|---|---:|---:|---:|---:|---:|
| Reactive | 36.2% | 37.6% | 43.7% | 34.1% | 38.2% |
| Spatial | 14.4% | 12.7% | 12.5% | 14.8% | 15.5% |
| Repeat | 12.3% | 12.4% | 10.9% | 14.3% | 13.3% |
| Predictive | 37.2% | 37.4% | 32.9% | 36.7% | 33.0% |

Each living cell contributes one observation per tick. We divide by total living observations in each world before averaging worlds equally. A cell that changes strategies contributes to each for the time it used it. The separate family measure groups the same observations by the strategy its founding ancestor started with, including the founder itself. This distinction matters when mutation or exchange changes a strategy.

## Population outcomes

| Landscape | Mean population, free → paid | Extinction, free → paid | Paired change in extinction risk |
|---|---:|---:|---:|
| Standard | 14.29 → 12.98 | 26% → 29% | +3 points (−9.4 to +15.4) |
| Clustered | 15.75 → 13.67 | 32% → 47% | +15 points (+3.2 to +26.8) |

Upkeep lowers the predicted net reward of a trip and reduces available energy. The experiment measures both effects together. The [rules](../../README.md#individual-cognition) exempt reactive cells from the added charge. Founders already vary in cognition, and the share of time alive reflects survival as well as division. These runs cannot establish spontaneous origins of intelligence or long-term fixation. The effects depend on the chosen cost schedule.

## Design and replay

100 new seeds × two landscapes × two upkeep values (0 and 12). Within each landscape, paired worlds share 18 initial cells, 210 food pieces, dynamic weather, 100% volatility, 2.5 food/s, mutual exchange and 160 seconds at 30 ticks/s. Standard worlds use 13 drifting centres at speed 6 and 58% clustering. Clustered worlds use three stationary centres and 100% clustering, with regional redistribution and droughts still active. Future random draws can diverge after behaviour changes. Intervals use paired differences across 100 seeds with 99 degrees of freedom. They are exploratory and unadjusted for multiple comparisons.

[Raw runs](runs.csv) · [Summary and paired intervals](summary.csv)

Run from the repository root. The analysis reads existing CSV data independently.

```sh
node experiments/cognition/run.js > experiments/cognition/runs.csv
python3 experiments/cognition/analyze.py
node --test
```

In **Laboratory → Evolving cognition**, run one fresh pair at seed 424525 using the study defaults. Both worlds end with 14 cells. Four are reactive with free upkeep and twelve with paid upkeep. Neither population starts with a spatial founder, yet both spend some time using that strategy.
