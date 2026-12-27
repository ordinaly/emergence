// node experiments/adversity/run.js > experiments/adversity/runs.csv
const {Worker,isMainThread,parentPort}=require('node:worker_threads')
const World=require('../../dist/world')
const policies={
  fixed:{learning:0,weight:0},
  general:{contextWeight:0},
  contextual:{contextWeight:75}
}
const seconds=160
function run(seed,rate,volatility,policy,radius=35){
  const w=new World(seed,18,{dynamic:true,rate,volatility,radius,...policies[policy]})
  let total=0,low=0,offers=0,opportunities=0,extinctionTime=null
  // Count offers where at least one participant has a previous observation.
  const quote=w.baseQuote
  let first=null
  w.baseQuote=function(o,key,incoming){
    if(first===null)first=o
    else{
      offers++
      if(first.samples||o.samples)opportunities++
      first=null
    }
    return quote.call(this,o,key,incoming)
  }
  for(let i=1;i<=seconds*30;i++){
    w.step()
    total+=w.life.length
    if(w.life.length<5)low++
    if(!w.life.length&&extinctionTime===null)extinctionTime=i/30
  }
  if(offers!==w.trades+w.rejected)throw Error('Offer count mismatch')
  return {seed,rate,volatility,policy,meanPopulation:total/(seconds*30),minimum:w.minimum,
    final:w.life.length,extinct:Number(!w.life.length),extinctionTime,secondsBelowFive:low/30,
    births:w.births,deaths:w.deaths,meals:w.meals,offers,swaps:w.trades,
    lessons:w.lessons,experiencedOffers:opportunities,memoryFlips:w.changed,contextFlips:w.contextChanges}
}
function block(i){
  const seed=(Math.imul(i+1,2654435761)>>>0)%999999+1
  const rows=[]
  for(const rate of [5,2.5])for(const volatility of [0,50,100])
    for(const policy of Object.keys(policies))rows.push(run(seed,rate,volatility,policy))
  return rows
}
if(!isMainThread){
  parentPort.on('message',i=>parentPort.postMessage({i,rows:block(i)}))
}else if(require.main===module){
  const blocks=100,workers=6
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
