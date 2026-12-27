// Independent seeds. Keep the same low food input across both landscapes.
const {run}=require('./run')
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads')
if(!isMainThread){
  const rows=[]
  const start=process.argv.includes("--replicate")?400:300
  for(let i=start+workerData;i<start+100;i+=6){
    const seed=(Math.imul(i+1,2654435761)>>>0)%999999+1
    for(const landscape of ['standard','clustered']){
      const settings=landscape==='standard'?{}:{patches:3,cluster:100,drift:0}
      for(const arm of ['C0','C1','repeat','C2']){
        const options={...settings,predict:Number(arm==='C2'||arm==='repeat'),repeatOnly:arm==='repeat'}
        rows.push({landscape,arm,...run(seed,2.5,100,'contextual',arm==='C0'?0:3,options)})
      }
    }
  }
  parentPort.postMessage(rows)
}else{
  Promise.all(Array.from({length:6},(_,workerData)=>new Promise((resolve,reject)=>{
    const worker=new Worker(__filename,{workerData,argv:process.argv.slice(2)})
    worker.once('message',resolve)
    worker.once('error',reject)
  }))).then(groups=>{
    console.log(Object.keys(groups[0][0]).join(','))
    for(const row of groups.flat())console.log(Object.values(row).join(','))
  })
}
