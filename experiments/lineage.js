// Sample at the first winter, spring and summer boundaries, then one year later.
const World=require('../dist/world')
const {Metrics}=require('../dist/metrics')
console.log('seed,mode,seconds,cells,families,effective,birthTypes,liveTypes')
for(let seed=1;seed<=30;seed++){
  for(const dynamic of [false,true]){
    const w=new World(seed,18,{dynamic})
    const m=w.metrics=new Metrics(w)
    for(let t=0;t<=5400;t++){
      if([0,1800,2400,3000,4200,4800,5400].includes(t)){
        const r=m.rows.at(-1)
        console.log([seed,dynamic?'dynamic':'stable',r.seconds,r.alive,r.families,r.effective,r.birthTypes,r.liveTypes].join(','))
      }
      if(t<5400)w.step()
    }
  }
}
