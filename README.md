# Emergence

A small artificial-life sandbox. Watch single-celled organisms forage, divide and compete for food in a continuous 2D world with wraparound edges.

## Run locally

Open [dist/index.html](dist/index.html) in a browser. No build or dependencies are required. To serve it locally with Python 3, run `python -m http.server 8000 --directory dist` and open http://localhost:8000.

## First experiment

Choose **Start with food only**, then **Add 5 organisms**. Use **Inspect** to follow one cell. Lower food growth to zero, watch its energy, then restore growth. The chart shows food and population over the last minute of simulated time.

## Model · v0.2

- [world.js](dist/world.js) runs 30 fixed steps per simulated second. The default is seed 47, 210 food particles and 18 organisms. Restart repeats that initial state.
- Each organism has one cell. Cells wander or steer toward nearby food, gaining 16 per meal. At 112 energy a cell divides, sharing its energy equally. At zero it dies.
- The world holds up to 550 food particles and 250 organisms. Division requires no partner. Multicellularity is future work.
- [ui.js](dist/ui.js) handles browser controls, the Canvas renderer and the population chart. The files in dist are the editable source.

## Verify

Run `node --test` with Node.js 20 or newer. The tests use built-in modules only.

See [LICENSE](LICENSE) for licensing terms.

## Genetic economy

Speed and sight each range from 1 to 5. Faster cells move farther per tick, and higher sight extends food detection. Both increase energy use. Each offspring copies its parent's current traits, with a 10% chance per trait of attempting a one-level change in either direction, clamped to the range.

Every three ticks, eligible cells within 35 world units swap one randomly chosen differing trait. Both must have at least 12 energy and be at least three seconds old. Each pays two energy and waits eight seconds before trading again. A swap conserves the two values and changes their owners. No offspring are created. Encounters are automatic, with no bargaining or guarantee of mutual benefit.

Purple rings mark trades. Inspect a cell to see its traits and trade count. Toggle **Allow trait swaps**, then restart to replay seed 47 with that setting. Compare births and deaths as well as the final population. A single seed cannot establish whether trading improves survival.
