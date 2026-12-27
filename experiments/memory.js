// Run with node experiments/memory.js. Paired worlds, no manual interventions.
const World = require('../dist/world.js')
console.log('seed,weight,swaps,observations,changed,alive')
for (let seed = 1; seed <= 30; seed++) {
  for (const weight of [0, 5]) {
    const w = new World(seed, 18, { curiosityEffect:0,socialEffect:0,riskEffect:0,weight, contextWeight: 0, tradeMutation: 0 })
    for (let i = 0; i < 3600; i++) w.step()
    console.log([seed,weight,w.trades,w.lessons,w.changed,w.life.length].join(','))
  }
}
