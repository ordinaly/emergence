// Exploratory paired check. The first 200 seed indices were used previously.
const {run}=require('./run')
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads')
if(!isMainThread){
  const rows=[]
  for(let i=200+workerData;i<300;i+=5){
    const seed=(Math.imul(i+1,2654435761)>>>0)%999999+1
    for(const drift of [0,6])for(const sites of [0,3])
      rows.push({drift,...run(seed,2.5,100,'contextual',sites,drift)})
  }
  parentPort.postMessage(rows)
}else{
  Promise.all(Array.from({length:5},(_,workerData)=>new Promise((resolve,reject)=>{
    const worker=new Worker(__filename,{workerData})
    worker.once('message',resolve)
    worker.once('error',reject)
  }))).then(groups=>{
    console.log(Object.keys(groups[0][0]).join(','))
    for(const row of groups.flat())console.log(Object.values(row).join(','))
  })
}
