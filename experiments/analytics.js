// Run with node experiments/analytics.js. Pool counts and exposure across seeds.
const World=require('../dist/world')
const {Metrics,traits}=require('../dist/metrics')
const totals=new Metrics(new World(1,0)).outcomes
let profiles=0,alive=0,seen=0,higher=0
for(let seed=1;seed<=30;seed++){
  const w=new World(seed)
  const m=w.metrics=new Metrics(w)
  for(let tick=0;tick<3600;tick++)w.step()
  profiles+=m.rows.at(-1).profiles
  alive+=w.life.length
  const rates=m.rate('curiosity','meals')
  if(rates[0]!=null&&rates[4]!=null){
    seen++
    if(rates[4]>rates[0])higher++
  }
  for(const key of traits)m.outcomes[key].forEach((group,i)=>{
    for(const field in group)totals[key][i][field]+=group[field]
  })
}
console.log({meanProfiles:profiles/30,meanAlive:alive/30,highCuriosityAteMore:higher,comparableSeeds:seen})
for(const key of traits){
  console.log(key)
  console.table(totals[key].map(({ticks,meals,divisions,swaps},i)=>({
    level:i+1,cellMinutes:(ticks/1800).toFixed(2),mealsPerMinute:(1800*meals/ticks).toFixed(2),
    divisionsPerMinute:(1800*divisions/ticks).toFixed(2),swapsPerMinute:(1800*swaps/ticks).toFixed(2)
  })))
}
