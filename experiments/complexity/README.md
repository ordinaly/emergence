# The cost of memory and the uncertainty of food sources

The most reproducible effect was the **cost penalty**. In our first experiment, raising cognitive upkeep by one unit reduced the mean population by about 0.20 cells. A new batch estimated 0.17 fewer cells per unit. Neither study establishes a universal break-even point.

![Estimated effects of evolving memory by environment and upkeep](effects.svg)

## What changes between worlds?

Each food placement selects one of K stationary sources uniformly, then adds local scatter. Using [Shannon entropy](https://people.lids.mit.edu/yp/homepage/data/itbook-export.pdf), the source label carries H = log₂ K bits. One source gives zero bits of label uncertainty even though the food coordinates still vary. Source overlap, local density, seasonal fluctuations and what a cell can sense all affect predictability. H captures only one aspect of environmental complexity.

We generated 18 matched founders and 210 initial food particles per world. The base rate is 2.5 food/s with 100% volatility, seasonal variation and no regional contrast or drought. Separate seeded streams control source centres and food locations. Movement can change subsequent behavioural draws. The food cap remains in effect. New protocols use this controlled generator, so their results need separate baselines from v0.14.

The control keeps all ten traits and trade rules but sets usable spatial memory to zero. The evolving arm allows three slots subject to inherited limits, with mutation, exchange and upkeep. Forecasts include the cost of travel. We measure the total effect of enabling this system at each price.

## From simulation to formula

For a matched pair, let N be the number alive. Our outcome is the difference in time averages, including zeros after extinction.

$$
D = \frac{1}{4800}\sum_{t=1}^{4800}(N_{evolving}(t)-N_{reactive}(t)).
$$

We generated 60 seeds across 5 landscape sizes and 4 conditions per size (one shared control and upkeep u = 0, 6, 12). The first 40 seed indices trained an ordinary least squares model. All observations for the remaining 20 seeds stayed together for evaluation. With h = H − 2 and c = u − 6, the fitted model was

$$
\widehat D=-0.654-0.0526h-0.2137c+0.00933hc.
$$

| Model | RMSE on 15 held-out condition means | RMSE on individual pairs |
|---|---:|---:|
| Constant | 1.077 | 3.453 |
| Upkeep alone | 0.597 | 3.335 |
| Upkeep, entropy and interaction | 0.628 | 3.341 |

Adding H did not improve prediction here. The simpler training fit was **D ≈ 0.628 − 0.214u**. Individual pairs remain highly variable. Across all 60 seeds, averaging across the five landscapes within each seed, the measured gains were +0.451, −0.754 and −2.000 cells at 0, 6 and 12. The endpoint slope was −0.204 cells per unit (95% interval −0.232 to −0.176). The difference in the cost effect between 16 and 1 sources was +0.67 cells (−0.23 to +1.56).

### A prediction that failed

The training line crosses zero near 2.94. On 80 further seeds we compared upkeep 0 and 3 against reactive controls across 1, 4, 8 and 16 sources. At 3, mean gain was **−0.642** cells (−1.018 to −0.265). At zero it was −0.119 (−0.489 to +0.251). The independent slope was −0.174 (−0.284 to −0.064). The eight-source free-memory gain fell from +1.316 in the initial grid to +0.024 (−0.663 to +0.711). The follow-up omitted two sources, so its average targets a slightly different landscape mix.

All intervals are paired t intervals across seeds. Grid comparisons are exploratory, with no multiplicity adjustment. The price is a simulator parameter, not a physical energy unit. See [the actual energy rule](../../README.md#individual-cognition).

## Can memory appear from reactive founders?

Set every founder's investment to 1 while retaining variation in the other four cognitive traits. No founder can store a meal. A mutation can unlock a slot. Here is how often at least one cell had usable memory.

| Sources | Upkeep | At any tick | At 160 seconds |
|---|---:|---:|---:|
| 1 | 0 | 58/60 | 36/60 |
| 1 | 12 | 58/60 | 32/60 |
| 16 | 0 | 59/60 | 45/60 |
| 16 | 12 | 59/60 | 45/60 |

This measures activation of a programmed ability. Appearance alone does not show a fitness advantage. All four intervals for the population difference included zero.

## Does a perturbation grow?

We shifted only the first founder east in four-source worlds at upkeep 12. We compared population counts at one-second intervals for 160 seconds. Each shift reuses the same 60 unperturbed trajectories.

| Shift in a 1,000-unit-wide world | Counts ever differed | Gap reached 5 | Survival outcome changed |
|---|---:|---:|---:|
| 0.001 | 6/60 | 6/60 | 0/60 |
| 0.1 | 41/60 | 38/60 | 12/60 |
| 1 | 47/60 | 46/60 | 15/60 |

The test shows finite sensitivity. Discrete thresholds, deaths, and subsequent changes in the order of random draws can amplify differences. A population count discards most of the state. This test estimates no [Lyapunov exponent](https://www.scholarpedia.org/article/Lyapunov_exponent) and cannot certify deterministic chaos.

## Reproduce

[Main data](runs.csv) · [Grid summary](summary.csv) · [Independent check](confirm.csv). The main file contains 1,200 grid worlds, 240 level-one worlds and 180 shifted worlds. The independent check adds 960 worlds. Cost −1 marks a disabled control, with actual upkeep zero. Paths are stored only for the sensitivity comparison. Run from the repository root with Node and Python 3. The analysis can read the committed data directly.

```sh
node experiments/complexity/run.js > experiments/complexity/runs.csv
node experiments/complexity/run.js --confirm > experiments/complexity/confirm.csv
python3 experiments/complexity/analyze.py
node --test
```

In Laboratory, choose **Sensitivity to initial position**, seed 27429, one pair, 4 sources, upkeep 12 and shift 0.1. The original population goes extinct and the shifted one finishes with eight cells. Use **Cost vs source complexity** to change source count, upkeep or initial investment. The displayed grid is a fixed reference. Custom runs appear below it.
