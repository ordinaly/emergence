// Matched seeds, four conditions, two simulated minutes per run.
const World = require('../dist/world')
console.log('seed,context,probability,swaps,eligible,mutations,contextChanges,alive')
for(let seed=1;seed<=30;seed++){
  for(const contextWeight of [0,75]){
    for(const tradeMutation of [0,35]){
      const w=new World(seed,18,{curiosityEffect:0,socialEffect:0,riskEffect:0,contextWeight,tradeMutation})
      for(let i=0;i<3600;i++)w.step()
      console.log([seed,contextWeight,tradeMutation,w.trades,w.matches,
        w.mutationCount,w.contextChanges,w.life.length].join(','))
    }
  }
}
