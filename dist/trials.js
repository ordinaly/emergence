// This module has no DOM dependencies. Browser workers and Node share the same runs.
function trialEngine(World){
  const keys=['speed','sight','curiosity','sociability','riskTolerance']
  const all=keys.concat(World.cognition)
  const active=w=>w.p.evolve?all:keys
  function snapshot(w){
    return {format:w.p.evolve?'emergence-population-2':'emergence-population-1',seed:w.p.seed,tick:w.tick,
      cells:w.life.map(o=>active(w).map(k=>o.genes[k]))}
  }
  function validate(s){
    const size=s?.format==='emergence-population-1'?5:s?.format==='emergence-population-2'?10:0
    if(!size||!Array.isArray(s.cells)||!s.cells.length||s.cells.length>250||
      !s.cells.every(row=>Array.isArray(row)&&row.length===size&&row.every(v=>Number.isInteger(v)&&v>=1&&v<=5))||
      ![s.seed,s.tick].every(v=>Number.isSafeInteger(v)&&v>=0))throw Error('Choose a nonempty Emergence population JSON with 1–250 cells.')
    return {format:s.format,seed:s.seed,tick:s.tick,cells:s.cells.map(r=>r.slice())}
  }
  class LabWorld extends World{
    add(x,y,energy,gen,parent){
      const size=this.life.length
      super.add(x,y,energy,gen,parent)
      if(size!==this.life.length){
        const o=this.life.at(-1)
        o.family=parent?.family??o.id
      }
    }
  }
  function landscape(config,patches,upkeep,enabled=true,coldStart=false){
    return {...config,dynamic:true,controlled:true,cluster:100,contrast:0,drift:0,droughtEvery:0,
      patches,upkeep,evolve:1,predict:1,sites:enabled?config.sites:0,coldStart}
  }
  function prepare(plan,seed,arm){
    let p={...plan.config}
    if(['complexity','sensitivity'].includes(plan.mode))
      p=landscape(p,plan.patches,plan.cost,plan.mode==='sensitivity'||!!arm,plan.coldStart)
    let exchange=plan.exchange
    const designs={spatial:['C0','C1'],prediction:['C0','C2'],forecast:['C1','C2'],
      selective:['repeat','C2'],repeat:['C0','repeat']}
    if(plan.mode==='upkeep'){
      p.dynamic=true
      p.evolve=1
      if(!arm)p.upkeep=0
    }
    if(Object.hasOwn(designs,plan.mode)){
      p.evolve=0
      const strategy=designs[plan.mode][arm]
      p.dynamic=true
      p.repeatOnly=strategy==='repeat'
      p.predict=Number(strategy==='C2'||p.repeatOnly)
      p.sites=strategy==='C0'?0:(p.sites||3)
    }
    if(plan.mode==='climate')p.dynamic=arm===1
    if(plan.mode==='learning'||plan.mode==='general'){
      p.dynamic=true
      p.contextWeight=arm===0&&plan.mode==='general'?0:75
      if(plan.mode==='learning'&&arm===0){p.learning=0;p.weight=0}
    }
    if(plan.mode==='memory')p.weight=arm?p.weight:0
    if(plan.mode==='exchange')exchange=arm===1
    const donor=plan.population
    const w=new LabWorld(seed,donor?donor.cells.length:p.count,p)
    w.exchangeEnabled=exchange
    if(donor&&(plan.mode!=='transplant'||arm===1)){
      w.life.forEach((o,i)=>{
        active(w).forEach((k,j)=>o.genes[k]=donor.cells[i][j]??o.genes[k])
        if(p.evolve)o.origin=w.strategy(o)
      })
    }
    if(plan.coldStart&&plan.mode==='complexity')for(const o of w.life){
      o.genes.investment=1
      o.origin=w.strategy(o)
    }
    if(plan.mode==='sensitivity'&&arm&&w.life.length){
      const c=w.life[0].cells[0]
      c.x=(c.x+plan.shift)%1000
    }
    return w
  }
  function measure(w){
    return {...w.minds(),seconds:w.tick/30,alive:w.life.length,
      families:new Set(w.life.map(o=>o.family)).size,
      profiles:new Set(w.life.map(o=>active(w).map(k=>o.genes[k]).join(''))).size}
  }
  function run(plan,seed,arm,progress=()=>{}){
    const w=prepare(plan,seed,arm),series=[measure(w)]
    const ticks={reactive:0,spatial:0,repeat:0,predictive:0},familyTicks={...ticks}
    let total=0,low=0
    const stride=Math.ceil(plan.duration/100)
    for(let sec=1;sec<=plan.duration;sec++){
      for(let t=0;t<30;t++){
        w.step()
        total+=w.life.length
        if(['upkeep','complexity'].includes(plan.mode))for(const o of w.life){
          ticks[w.strategy(o)]++
          familyTicks[o.origin]++
        }
        if(w.life.length<5)low++
      }
      if(plan.mode==='sensitivity'||sec%stride===0||sec===plan.duration)series.push(measure(w))
      if(sec%20===0)progress(sec)
    }
    const result={seed,arm,...series.at(-1),minimum:w.minimum,births:w.births,
      signals:w.signals,returns:w.returns,emptyReturns:w.emptyReturns,returnSeconds:w.returnTicks/30,
      meanPopulation:total/(30*plan.duration),secondsBelowFive:low/30,memoryFlips:w.changed,
      deaths:w.deaths,meals:w.meals,swaps:w.trades,extinct:Number(!w.life.length)}
    if(['upkeep','complexity'].includes(plan.mode))for(const k of World.strategies){
      result[k+'Share']=total?100*ticks[k]/total:0
      result[k+'FamilyShare']=total?100*familyTicks[k]/total:0
    }
    result.mindEnergy=w.mindEnergy
    result.mindSwaps=w.mindSwaps
    result.mindMutations=w.mindMutations
    for(const key of active(w))result[key]=w.life.length?w.life.reduce((s,o)=>s+o.genes[key],0)/w.life.length:null
    return {result,series,population:snapshot(w)}
  }
  function summarize(pairs,key){
    const n=pairs.length
    if(!n)return null
    const a=pairs.map(p=>p[0].result[key]),b=pairs.map(p=>p[1].result[key])
    const diff=b.map((v,i)=>v-a[i])
    const mean=vs=>vs.reduce((s,v)=>s+v,0)/n
    const delta=mean(diff)
    return {a:mean(a),b:mean(b),delta,more:diff.filter(d=>d>0).length,
      less:diff.filter(d=>d<0).length,tied:diff.filter(d=>d===0).length,
      se:n>1?Math.sqrt(diff.reduce((s,v)=>s+(v-delta)**2,0)/(n*(n-1))):null}
  }
  return {snapshot,validate,prepare,run,summarize,landscape}
}
if(typeof module!=='undefined')module.exports=trialEngine(require('./world.js'))
