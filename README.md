# Emergence

A small artificial-life sandbox. Watch single-celled organisms forage, divide and compete for food in a continuous 2D world with wraparound edges.

## Run locally

Open [dist/index.html](dist/index.html) in a browser. No build or dependencies are required. To serve it locally with Python 3, run `python -m http.server 8000 --directory dist` and open http://localhost:8000.

## First experiment

Choose **Start with food only**, then **Add 5 organisms**. Use **Inspect** to follow one cell. Lower food growth to zero, watch its energy, then restore growth. The chart shows food and population over the last minute of simulated time.

## Model · v0.15

- [world.js](dist/world.js) runs 30 fixed steps per simulated second. The default is seed 47, 210 food particles and 18 organisms. Restart repeats that initial state.
- Each organism has one cell. Cells wander or steer toward nearby food, gaining a base 16 per meal before regional modifiers. At 112 energy a cell divides, sharing its energy equally. At zero it dies.
- The world holds up to 550 food particles and 250 organisms. Division requires no partner. Multicellularity is future work.
- [ui.js](dist/ui.js) handles browser controls, the Canvas renderer and the population chart. The files in dist are the editable source.

## Complexity and sensitivity

Open **Laboratory → Cost vs source complexity** to compare evolving memory against reactive controls. Select a cell in the reference grid to set patch count and upkeep. Try starting every founder at investment level 1. **Sensitivity to initial position** shifts one founder and plots the mean absolute population gap across paired worlds. These protocols use stationary sources, independent food placement, no droughts and no regional contrast. [Study, fitted equations and replication](experiments/complexity/README.md).

## Individual cognition

The browser starts with mixed strategies. The coloured centre identifies a cell's current foraging rule. **Inspect** shows its founder's strategy, traits, memory and upkeep. **Analytics → Ecosystem** compares current strategies or founder groups over time. Use **Parameters → Cognition** to change upkeep, cognitive mutation or trading. Changing between fixed and evolving modes requires a restart. Node keeps earlier defaults for reproducibility.

All five additional levels range from 1 to 5. Founders draw levels independently. Offspring copy current levels with a default 10% chance per cognitive level of changing one step within bounds. Swaps transfer a level, cancel active routes and trim sites to the new limits. Neither trades nor births transfer personal memories. Cognitive offers use the speed preference bias and hunger adjustment, reversed for caution, with separate learned corrections per trait.

| Trait | Effect |
|---|---|
| Capacity | Site count is the minimum of the global limit, capacity minus one and investment minus one. Zero gives reactive foraging. |
| Persistence | Scales retention by level divided by three. |
| Sensitivity | Level 1 returns by recency, 2 requires repeated meals, 3–5 use predictive reward multipliers of 0.5, 1 and 1.5. |
| Caution | Scales the predictive energy threshold by level divided by three. |
| Investment | Limits sites and scales the confidence half-life by level divided by three. |

Reactive foraging incurs zero additional upkeep. Every other cell pays `upkeep / 1000 × ((investment − 1) / 4 + slots × persistence / 20 + (sensitivity − 1) / 4)` per tick. Forecasts include that cost over travel time. These are configurable simulation assumptions.

**Laboratory → Evolving cognition** compares free and paid upkeep with matched founders. [Read the 400-run study](experiments/cognition/README.md).

## Verify

Run `node --test` with Node.js 20 or newer. The tests use built-in modules only.

See [LICENSE](LICENSE) for licensing terms.

## Genetic economy

Speed and sight each range from 1 to 5. Faster cells move farther per tick, and higher sight extends food detection. Both increase energy use. Each offspring copies its parent's current traits, with a 10% chance per trait of attempting a one-level change in either direction, clamped to the range.

With default settings, every three ticks eligible cells within 35 world units consider swapping one randomly chosen differing trait. Both must have at least 12 energy and be at least three seconds old. After mutual approval, each pays two energy and waits eight seconds before trading again. The exchange itself conserves the two values. A subsequent mutation may change the retained trait. No offspring are created. A veto costs no energy and both cells wait three seconds before considering another offer.

Purple rings mark trades. Inspect a cell to see its traits and trade count. Toggle **Allow trait swaps**, then restart to replay seed 47 with that setting. Compare births and deaths as well as the final population. A single seed cannot establish whether trading improves survival.

## Subjective value

A cell receives a fixed, seeded preference bias between −1 and 1 at birth. This bias is independent of its inherited speed and sight. The following is a design hypothesis for the simulation. Personal experience adjusts the resulting score.

- Hunger = 1 − 2 × min(1, energy / division threshold).
- Tilt = preference strength × bias − hunger influence × hunger.
- Ideal speed = 3 + tilt and ideal sight = 3 − tilt, each clamped to 1–5.
- Base score = value per level × (old distance to ideal − proposed distance to ideal) − fee. Distance is absolute difference for the proposed trait.

**Mutual approval** requires both scores to exceed the minimum net gain. **Automatic swaps** ignores the scores. **Allow trait swaps** switches off the entire exchange mechanism when unchecked. Decisions shows up to 50 recent offers. The first cell owns the first listed value before the offer. Scores are rounded for display.

## Experiments

[Parameters](dist/settings.js) groups 57 numeric settings under Cognition, Spatial, Climate, Events, Value, Memory, Behaviour, Context, Genetics, Exchange, Food, Movement, Energy and World. The simulation pauses while a dialog is open. Apply live preserves existing cells and pending cooldowns. World changes require Apply & restart. Restart uses the current settings. Reloading the page restores defaults.

To isolate the effect of preferences, keep the seed fixed, restart with mutual approval, then repeat with personal preference strength, memory influence, risk adjustment and hunger influence both set to zero. With identical ideals and nonnegative fees and thresholds, no reciprocal single-trait swap can improve both scores above the threshold. Automatic mode provides a separate comparison.

## Experiential value

Open **Memory** to compare the last 50 completed observations. Inspect a cell to see its learned preferences. Each cell starts with zero memory, even when its parent has learned.

A swap starts a comparison of equal periods before and after the exchange (default three seconds each). Each period is limited by available history since birth or the last swap, with a one-second minimum. Another swap cancels unfinished observations. Cells that die before completion contribute no lesson.

Return is food collected minus upkeep per second, excluding division, energy caps and the separately priced fee. Each trait retains a signed moving average of sign(trait change) × tanh((after − before) / 3). Positive values favour higher levels. A new observation gets weight 0.5 by default. The offer score adds memory influence × blended trait memory × sign(proposed change). The decision counter compares each mutual offer against that same offer without this term.

Under **Parameters → Memory**, set influence to zero to keep recording without affecting choices. A zero learning rate freezes existing estimates. The observation window affects future swaps. Food patches, competition and changing conditions can all affect return, so this association cannot establish causation.

Run `node experiments/memory.js` for paired 120-second runs with seeds 1–30 and influence 0 versus 5. With the default influence, 19 offers changed outcome. Final populations increased in five pairs, decreased in five and matched in twenty.

## Context and trade mutations

**Parameters → Context** controls the observation radius (85 units by default) and the share of memory specific to the current situation (75%). Each cell records food and other cells within this wraparound radius before the swap. Two or more items of food, two or more neighbours and energy at or above half the division threshold each set one flag. The eight possible combinations have separate speed and sight estimates for each radius. An unseen combination contributes zero. General memory supplies the remaining share. Setting context weight to zero restores general recall. The context counter compares each mutual offer with the same offer using only general recall.

**Parameters → Genetics** separates mutation at birth from mutation after a swap. After each accepted trade, each participant checks whether the absolute difference between speed and sight equals the trigger gap. The default gap of zero selects equal levels. Each match has a 35% chance of shifting the retained trait by one level. Both directions are equally likely except at the limits, where movement is inward. A separate seeded random stream keeps this draw independent of food generation. Set the chance to zero to disable it.

Pink rings mark trade mutations. Open **Trade mutations** for the last 50 changes or **Decisions** for each offer's context. Mutated cells skip the current learning update because the effects of the two changes are entangled. Their new values can pass to offspring. Personal experience stays with the original cell. These are game rules for an artificial world.

Run `node experiments/context.js` to compare both features independently over 30 matched seeds at 120 seconds per run. With both features active, 44 of 143 eligible cell combinations mutated. Context changed 10 immediate trade outcomes relative to general recall on those same offers. These counts do not demonstrate improved survival.

## Five original traits

Each trait takes an integer from 1 to 5, giving 3,125 possible vectors. Founders draw all current levels independently. The three behavioural levels copy at division with the same per-trait birth mutation setting as speed and sight. Speed and sight swaps can trigger combination mutations. Evolving mode also lets cells trade cognitive levels. An independent random stream for the three additional traits preserves the earlier model when their effects are zero.

| Trait | Level 1 | Level 3 | Level 5 |
| --- | --- | --- | --- |
| Curiosity | More turns, local search | Ordinary wandering | Straighter exploration |
| Sociability | Avoid nearby cells | Ignore other cells while steering | Approach nearby cells |
| Risk tolerance | Discount uncertain offers | No adjustment | Favour uncertain offers |

Use **Inspect** to see the current action and all current levels. Under **Parameters → Behaviour**, each effect can be adjusted independently. Zero disables its influence without removing the inherited levels. A detected meal takes priority. Otherwise curiosity scales random turning, and sociability blends this wandering with steering relative to the nearest visible cell, including across world edges.

In mutual mode the risk adjustment is the configured strength times (risk tolerance − 3) / 2, divided by one plus the number of completed observations for that trait in the current context. Familiar situations therefore reduce the effect. The counter compares the same trade with and without both risk adjustments. Automatic swaps ignore these scores. This is a heuristic for uncertainty, not a prediction of the probability of harm.

The earlier experiment scripts disable the new effects to preserve their original baselines.

## Live analytics

Choose **Analytics** to switch views while the run continues. Pause to study one moment. Restart clears the measurements. The time selector only changes the line charts. Export CSV downloads the last 30 simulated minutes of one-second samples, including cumulative events, proximity statistics and counts at every living trait level. An open session keeps the data in memory.

- **Ecosystem** compares population and food or cumulative counts of births, deaths, exchanges and decision changes.
- **Spatial clustering** links pairs at most 35 units apart across wraparound edges. A group is a connected component with at least two members. The reference is the expected number of nearby pairs for uniformly and independently scattered cells at the same population size. Shared food sources and recent divisions can inflate proximity.
- **Trait frequencies** compares current levels with levels at birth. **Across generations** shows birth cohorts by lineage depth. Generation 1 includes manual additions. A dividing parent retains its generation and the new cell advances one level.
- **Outcomes by trait** divides total events by cell-minutes spent at that level across the run. Each exchange counts once per participant at their pre-trade level. Divisions count for the parent. Missing exposure displays a dash. Hover to see raw counts.
- **Behavioural diversity** counts distinct combinations of curiosity, sociability and risk tolerance among living cells. These are inherited profiles, not observed personality types.

Run `node experiments/analytics.js` to pool outcomes across 30 default worlds (seeds 1–30, 120 simulated seconds each). Rates are observational and can reflect correlated genes, family history, lifespan and local resources.


## Dynamic environments

The browser starts in Dynamic mode. Choose **Climate settings → Environment → Stable · v0.7 → Apply & restart** for a baseline with the same starting seed. The Node constructor keeps stable mode by default for prior experiments. Use `new World(47,18,{dynamic:true,sites:3,predict:1,evolve:1})` for the browser defaults.

- A year lasts 80 simulated seconds. The growth target follows a sine wave around the base rate with 65% amplitude. Calm and volatile periods alternate every 30 seconds. Volatile periods add a seeded fluctuation of up to 35% every five seconds.
- Patch centres drift at six units per second. Existing food stays put. New eastern food attempts have a 35% chance of moving west. Western meals yield 10.4 energy and eastern meals yield 21.6 by default. This combined treatment changes the overall energy supply.
- A drought centred on a seeded patch every 45 seconds clears food within 175 units and blocks new food there for 12 seconds, including manual additions. Droughts wrap across edges. A new event replaces any active one.
- Under **Analytics**, orange bands mark droughts. Food supply compares the current target with successful natural growth in the previous second. Regional distribution switches between food and living cells. The population low includes the starting population and every completed tick, even between chart samples.

Run `node experiments/climate.js` for 30 paired seeds over 160 simulated seconds. The mean minimum population was 4.7 in dynamic worlds and 17.47 under stable conditions. Mean final populations were 24.2 and 24.87 respectively. All 60 worlds retained living cells. These comparisons measure the combined settings. Change one parameter at a time to investigate individual mechanisms.

## Lineages and evolutionary analysis

Open **Analytics → Lineages**, or inspect a cell and choose **Trace family**. Select a founder (including extinct families), then follow the clickable path or direct offspring. Each initial or manually introduced cell starts a family. The parent retains its ID when dividing and the child gets a new ID. A family ends when its last living member dies.

- Compare the parent's traits at division with the child's birth levels to identify birth mutations. Compare the same child's initial and latest levels to see net changes during life. Swaps transfer traits without reassigning families. Intermediate changes can cancel each other.
- Effective families equals one divided by the sum of squared living family shares. It reaches the living family count when shares are equal. The empty population is shown as zero. Distinct birth combinations among living cells can rebound through mutation even as founder lines disappear.
- The regional table groups living cells by present location. Switch between their original and current trait means. Neither location nor founder membership controls for differences in food supply.
- The event panel retains up to 100 recent winters and droughts. It samples the whole world immediately before the first tick of the event and the first tick outside it. The survival denominators exclude later arrivals. Population and diversity totals include them. The follow-up checks diversity one quarter of the configured year after the event ends. Live edits can change timing and overlapping events can affect results.
- **Export ancestry CSV** writes one row per cell, including extinct lines, with ticks at 30 per second. Empty death fields indicate living cells. The in-memory archive grows with births until a restart or reload. The regular time-series CSV includes family and genetic diversity counts.

Run `node experiments/lineage.js` for 30 paired seeds, with no manual additions. The script reads completed one-second samples, so its counts can differ by a tick from event boundaries. At 160 seconds dynamic worlds averaged 24.2 cells and 3.3 living families, compared with 24.87 cells and 5.27 families in stable worlds. These are descriptive comparisons of the combined environmental settings, not evidence of individual trait advantages.

## Laboratory

Choose **Laboratory** in the header. The lab pauses the displayed world while open. **Return to world** lets it resume alongside a running study. Keep the tab open. The lab runs locally in a browser worker pool using the same World as the interactive simulation. For local development, use an HTTP server as described above.

Choose 1–500 consecutive seed pairs, 5–3,600 simulated seconds per run, and up to eight workers depending on reported device capacity. Each pair has two independent jobs. The run queue is bounded by worker count. Queue size does not determine parallelism. The current parameters are copied at launch. Matching seeds align initial conditions, but later random draws can diverge as behaviour changes.

| Experiment | A | B |
| --- | --- | --- |
| Evolving cognition | Mixed founders with free upkeep | Same founders with configured upkeep |
| Stable vs dynamic | Stable environment | Dynamic environment |
| Memory score off vs on | Zero direct memory score, experience still adjusts risk | Configured memory score |
| Fixed vs contextual learning | No learning updates | Learning with 75% contextual weight |
| General vs contextual learning | General recall | 75% contextual recall |
| Exchange off vs on | No swaps | Configured trading policy |
| Fresh vs transplanted | Random founders | Donor levels with equal founder count |

Use fresh founders, copy the currently living cells or load a saved donor. The climate comparison can place the same donor population in both environments. The fresh comparison tests donor traits against new founders in the selected environment. For a held-out test, pick seeds that did not produce the donor. Repeating one donor across many environments measures how that donor behaves. Generalizing to evolved populations requires independently generated donors.

**Population bank** stores one snapshot locally when storage is available. Download JSON to retain multiple donors. Version 2 saves all ten levels. A version 1 donor receives seeded cognitive levels in evolving mode. Fixed strategy comparisons use the original five levels. Each cell starts a new family with standard starting energy, randomized position, orientation and preference bias, and blank memory. In the lab, families count surviving starting lines, even when the donor cells were previously related. Snapshots are not resumable world saves.

**Results** shows means over complete pairs. The difference is B minus A. Paired SE is the sample standard deviation of differences divided by the square root of the number of pairs. Extinction differences use percentage points. Stop terminates active workers. Finished runs remain individually available, including unpaired results. Download before launching another batch or reloading. CSV contains one row per finished world with final trait means. Study JSON includes the parameter plan, donor, trajectories and final populations by pair and arm. The bank imports population JSON only.

Run `node experiments/transplant.js` to reproduce a held-out experiment. Thirty dynamic populations (seeds 1–30) ran for 160 seconds. Each surviving population seeded a stable trial of 160 seconds alongside equal-sized fresh controls (seeds 1001–1030). All donors survived. Transplants averaged 26.07 final cells versus 25.23 fresh, with paired difference +0.83 and SE 1.21. There were 16 higher, 13 lower and one tied result. This does not establish a consistent advantage.

## Learning under adversity

[Study, chart and raw data](experiments/adversity/README.md). In the Laboratory choose **Fixed vs contextual learning** or **General vs contextual learning** to set food and volatility independently for a paired dynamic comparison. Other settings come from the current world. Both protocols require mutual approval and enabled exchanges. Mean cells over time includes every tick, including zeros after extinction. Memory reversals count changes in mutual acceptance when the direct memory term is removed from the same offer. Learned risk adjustments are held constant in that count.

## Spatial memory

Select a cell to see remembered meals as blue circles and its current return route as a dashed line. Under **Parameters → Spatial**, adjust capacity (0–8 sites), delay and retention. Browser defaults use evolving cognition with a three-site ceiling, three-second delay and 18-second base retention. Disable evolving cognition and restart for v0.13. Set prediction to 0 for v0.12, or sites to zero for v0.11. Node defaults keep spatial memory off.

Choose **Laboratory → Spatial memory off vs on** for paired dynamic worlds with identical trade settings. The enabled arm uses three slots if the current setting is zero. [Study and reproduction instructions](experiments/spatial/README.md) cover the 1,800 pairs and an independent patch movement check.

## Predictive foraging

Under **Parameters → Spatial**, C2 uses repeated meals, observed timing, empty checks, fading confidence and travel costs to choose whether to revisit a site. The default threshold is 2 energy units and the confidence half-life is 12 seconds. In fixed mode switch prediction off for C1 or disable sites for C0. Switching prediction clears personal site histories. The inspector displays estimated net energy for sites with at least two meals.

In **Laboratory**, compare any pair of C0, C1 and C2. The Repeat control tests whether the two-meal rule alone is useful against C0 or C2. [Study, chart, data and methods](experiments/prediction/README.md).
