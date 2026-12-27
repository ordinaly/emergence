# Emergence

A small artificial-life sandbox. Watch single-celled organisms forage, divide and compete for food in a continuous 2D world with wraparound edges.

## Run locally

Open [dist/index.html](dist/index.html) in a browser. No build or dependencies are required. To serve it locally with Python 3, run `python -m http.server 8000 --directory dist` and open http://localhost:8000.

## First experiment

Choose **Start with food only**, then **Add 5 organisms**. Use **Inspect** to follow one cell. Lower food growth to zero, watch its energy, then restore growth. The chart shows food and population over the last minute of simulated time.

## Model · v0.1

- [world.js](dist/world.js) runs 30 fixed steps per simulated second. The default is seed 47, 210 food particles and 18 organisms. Restart repeats that initial state.
- Each organism has one cell. Cells wander or steer toward nearby food, spending 3 energy per second and gaining 16 per meal. At 112 energy a cell divides, sharing its energy equally. At zero it dies.
- The world holds up to 550 food particles and 250 organisms. All cells use the same rules. Mutation and multicellularity are future work.
- [ui.js](dist/ui.js) handles browser controls, the Canvas renderer and the population chart. The files in dist are the editable source.

## Verify

Run `node --test` with Node.js 20 or newer. The tests use built-in modules only.

See [LICENSE](LICENSE) for licensing terms.
