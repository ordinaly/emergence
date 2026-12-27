// Each pair differs only in the cost of running the individual foraging policy.
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads')
const World=require('../../dist/world')
function run(seed,landscape,upkeep){
  const settings=landscape==='standard'?{}:{patches:3,cluster:100,drift:0}
  const w=new World(seed,18,{dynamic:true,rate:2.5,volatility:100,sites:3,predict:1,evolve:1,upkeep,...settings})
  const row={seed,landscape,upkeep}
  for(const k of World.strategies){
    row[k+'Start']=w.minds()[k]
    row[k+'Ticks']=row[k+'FamilyTicks']=0
  }
  for(let t=0;t<4800;t++){
    w.step()
    for(const o of w.life){
      row[w.strategy(o)+'Ticks']++
      row[o.origin+'FamilyTicks']++
    }
  }
  return {...row,...w.minds(),alive:w.life.length,births:w.births,deaths:w.deaths,meals:w.meals,
    upkeepEnergy:w.mindEnergy,mindSwaps:w.mindSwaps,mindMutations:w.mindMutations}
}
if(!isMainThread){
  const rows=[]
  for(let i=500+workerData;i<600;i+=7){
    const seed=(Math.imul(i+1,2654435761)>>>0)%999999+1
    for(const landscape of ['standard','clustered'])for(const cost of [0,12])
      rows.push(run(seed,landscape,cost))
  }
  parentPort.postMessage(rows)
}else if(require.main===module){
  Promise.all(Array.from({length:7},(_,workerData)=>new Promise((resolve,reject)=>{
    const worker=new Worker(__filename,{workerData})
    worker.once('message',resolve)
    worker.once('error',reject)
  }))).then(groups=>{
    console.log(Object.keys(groups[0][0]).join(','))
    for(const row of groups.flat())console.log(Object.values(row).join(','))
  })
}
module.exports=run
