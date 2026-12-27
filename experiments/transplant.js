// Train independent donors, then pair each with an equal-size fresh population
// in an unfamiliar stable world. Record extinct sources rather than replacing them.
const engine=require('../dist/trials')
const World=require('../dist/world')
const config={...World.defaults}
const plan={config,exchange:true,duration:160,mode:'climate'}
console.log('sourceSeed,testSeed,founders,freshAlive,transplantAlive,freshMinimum,transplantMinimum')
for(let seed=1;seed<=30;seed++){
  const population=engine.run(plan,seed,1).population
  if(!population.cells.length){console.log([seed,1000+seed,0,'','','',''].join(','));continue}
  const test={...plan,mode:'transplant',population}
  const [a,b]=[0,1].map(arm=>engine.run(test,1000+seed,arm).result)
  console.log([seed,1000+seed,population.cells.length,a.alive,b.alive,a.minimum,b.minimum].join(','))
}
