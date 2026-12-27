// Run from repo root. Reuse the original seed schedule and climate parameters.
const {Worker,isMainThread,parentPort}=require('node:worker_threads')
const World=require('../../dist/world')
const policies={fixed:{learning:0,weight:0},general:{contextWeight:0},contextual:{contextWeight:75}}
function run(seed,rate,volatility,policy,sites,options={}){
  const w=new World(seed,18,{dynamic:true,rate,volatility,sites,predict:1,...policies[policy],...options})
  // The repeat-only control uses the same records, wait and empty-check policy.
  let total=0,low=0
  for(let t=0;t<4800;t++){
    w.step()
    total+=w.life.length
    if(w.life.length<5)low++
  }
  return {seed,rate,volatility,policy,sites,meanPopulation:total/4800,minimum:w.minimum,
    final:w.life.length,extinct:Number(!w.life.length),secondsBelowFive:low/30,
    births:w.births,deaths:w.deaths,meals:w.meals,swaps:w.trades,
    signals:w.signals,returns:w.returns,emptyReturns:w.emptyReturns,returnSeconds:w.returnTicks/30}
}
function block(i){
  const seed=(Math.imul(i+1,2654435761)>>>0)%999999+1
  const rows=[]
  for(const rate of [5,2.5])for(const volatility of [0,50,100])
    for(const policy of Object.keys(policies))rows.push(run(seed,rate,volatility,policy,3))
  return rows
}
if(!isMainThread&&require.main===module){
  parentPort.on('message',i=>parentPort.postMessage({i,rows:block(i)}))
}else if(require.main===module){
  const blocks=100,workers=8
  let next=0,write=0
  const buffer=new Map()
  for(let k=0;k<workers;k++){
    const worker=new Worker(__filename)
    worker.on('message',({i,rows})=>{
      buffer.set(i,rows)
      if(next<blocks)worker.postMessage(next++)
      else worker.terminate()
      while(buffer.has(write)){
        const group=buffer.get(write)
        if(!write)console.log(Object.keys(group[0]).join(','))
        for(const r of group)console.log(Object.values(r).join(','))
        buffer.delete(write++)
        if(write%10===0)console.error(write+' / '+blocks+' blocks')
      }
    })
    worker.postMessage(next++)
  }
}
module.exports={run,block}
