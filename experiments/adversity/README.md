# Does learning help cells survive adverse environments?

**In these simulations, trade learning had no clear population advantage as food grew scarcer or more volatile.** Its direct contribution to trade decisions was small. The experiment tests one form of adaptive behaviour in Emergence, so it cannot answer whether intelligence in general helps survival.

![Mean paired change in living cells for two learning strategies across six environments](effects.svg)

## Main comparison

The 1,800 runs cross 100 matched seeds, two base food rates, three weather amplitudes and three policies. Each starts with 18 cells and 210 food pieces and lasts 160 simulated seconds (two years). This study uses the v0.10 world rules. The three policies share hunger responses, inherited behaviour and the ability to trade.

- **Fixed** sets both learning rate and memory influence to zero. Risk tolerance therefore never attenuates through experience.
- **General** learns from completed trades, attenuates risk with experience and pools return estimates across contexts.
- **Contextual** also adjusts risk but blends 75% local and 25% general estimates. A local match uses food, neighbour and energy categories. Cells cannot directly observe the season or forecast weather.

The primary outcome is mean living cells over all 4,800 ticks, including zeros after extinction. Each row below averages 100 worlds per policy. Food is the nominal base rate. Even at zero weather volatility, seasons, regional differences, drifting food and droughts remain active. During volatile periods the growth multiplier varies every five seconds by up to the specified percentage.

| Food/s | Volatility | Fixed | General | Contextual | Contextual minus fixed (95% interval) |
|---:|---:|---:|---:|---:|---:|
| 5 | 0% | 25.647 | 25.820 | 25.726 | +0.078 [−0.009, +0.166] |
| 5 | 50% | 25.843 | 25.756 | 25.764 | −0.079 [−0.205, +0.046] |
| 5 | 100% | 25.905 | 25.946 | 25.936 | +0.032 [−0.067, +0.130] |
| 2.5 | 0% | 14.480 | 14.483 | 14.431 | −0.049 [−0.117, +0.019] |
| 2.5 | 50% | 14.586 | 14.555 | 14.592 | +0.006 [−0.031, +0.043] |
| 2.5 | 100% | 14.434 | 14.515 | 14.437 | +0.003 [−0.003, +0.009] |

**Does adversity change the benefit?** Averaging the six within-seed differences before comparing seeds, contextual minus fixed was −0.001 cells [−0.035, +0.032]. General minus fixed was +0.030 [−0.053, +0.112]. Increasing volatility from 0% to 100% changed the contextual advantage by +0.003 [−0.070, +0.075], averaged over food rates. Halving food changed it by −0.023 [−0.090, +0.043], averaged over volatility. Neither pattern supports a consistent benefit.

**Extinction** was much more common at low food. Fixed and general each lost 4/300 populations at the higher rate and 68/300 at the lower rate. Contextual lost 4/300 and 69/300. These counts reuse the same seeds across environments.

## When did behaviour change?

Of 64,109 contextual offers, 11,307 involved at least one cell with a completed observation. Removing the direct memory term would have changed acceptance on 46 offers (0.072%), spread over 36 of 600 worlds. This same-offer diagnostic keeps risk adjustments fixed. General learning reversed 133 of 64,229 offers. Past swaps provide relatively few opportunities to apply a useful lesson. Experience can also reflect local food luck rather than the effect of changing a trait.

## Exploratory follow-up

With 100 fresh matched seeds, low food and 100% volatility, we compared meeting radii of 35 and 100 units, using fixed and contextual policies (400 additional runs). Contextual offers rose from 7,248 to 16,524. Direct reversals rose from 5 to 17. The contextual advantage changed by +0.048 cells [−0.079, +0.174]. Wider access to trades alone did not establish a benefit. This follow-up was chosen after inspecting the main results.

## Uncertainty and reproduction

Intervals use paired seed differences and the two-sided t multiplier for 99 degrees of freedom. Each seed contributes once per contrast. These approximate, unadjusted intervals describe variation across seeded simulations. Rare changes, many ties and short horizons limit interpretation. Matching aligns starting conditions and climate schedules. Once actions diverge, later movement and food placement can draw different random numbers. Low food does not reduce the initial food stock.

Run from the repository root with Node.js and Python 3. The scripts use standard libraries.

```sh
node experiments/adversity/run.js > experiments/adversity/runs.csv
node experiments/adversity/followup.js > experiments/adversity/followup.csv
python3 experiments/adversity/analyze.py
node --test
```

[Main runs](runs.csv) · [Condition summaries](summary.csv) · [Follow-up runs](followup.csv) · [Analysis](analyze.py)

For one browser check, choose **Laboratory → Fixed vs contextual learning**, use fresh founders, first seed 438416, one pair, 160 seconds, 2.5 food/s and 100% volatility. Both arms finish with seven cells. The scripts use dispersed seeds for the full study.

A useful next test would give cells a choice between revisiting a previously productive patch and exploring. Compare against a control with the same movement budget but no location memory. Measure food per cell-minute and time to the next meal after a drought.
