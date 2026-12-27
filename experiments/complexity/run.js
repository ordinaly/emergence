const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads')
const World=require('../../dist/world')
const {landscape}=require('../../dist/trials')
const config={...World.defaults,sites:3,rate:2.5,volatility:100}
function run(seed,patches,cost,cold=false,epsilon=0){
  const p=landscape(config,patches,Math.max(0,cost),cost>=0,cold)
  const w=new World(seed,18,p)
  w.life[0].cells[0].x=(w.life[0].cells[0].x+epsilon)
  let total=0,active=0,first=-1,peak=0
  const path=[]
  for(let t=1;t<=4800;t++){
    w.step()
    const count=w.life.length
    total+=count
    let n=0
    for(const o of w.life)if(w.slots(o))n++
    if(n&&first<0)first=t
    active+=n
    peak=Math.max(peak,n)
    if(t%30===0)path.push(count)
  }
  return {seed,patches,cost,cold:+cold,epsilon,mean:total/4800,alive:w.life.length,meals:w.meals,
    energy:w.mindEnergy,activeShare:active/total,first,peak,finalActive:w.life.length-w.minds().reactive,path}
}
const confirm=process.argv.includes('--confirm')
if(!isMainThread){
  const rows=[]
  for(let i=workerData;i<(confirm?80:60);i+=8){
    const seed=(Math.imul(i+(confirm?661:601),2654435761)>>>0)%999999+1
    if(confirm){
      for(const k of [1,4,8,16])for(const c of [-1,0,3])rows.push(run(seed,k,c))
      continue
    }
    for(const k of [1,2,4,8,16]){
      for(const cost of [-1,0,6,12])rows.push(run(seed,k,cost))
      if(k===1||k===16)for(const cost of [0,12])rows.push(run(seed,k,cost,true))
      if(k===4)for(const e of [.001,.1,1])rows.push(run(seed,k,12,false,e))
    }
  }
  parentPort.postMessage(rows)
}else if(require.main===module){
  Promise.all(Array.from({length:8},(_,workerData)=>new Promise((resolve,reject)=>{
    const w=new Worker(__filename,{workerData,argv:process.argv.slice(2)})
    w.once('message',resolve)
    w.once('error',reject)
  }))).then(groups=>{
    const rows=groups.flat()
    console.log(Object.keys(rows[0]).slice(0,-1).join(',')+',populationBySecond')
    for(const {path,...r} of rows)console.log([...Object.values(r),r.patches===4&&r.cost===12?path.join(' '):''].join(','))
  })
}
module.exports=run
