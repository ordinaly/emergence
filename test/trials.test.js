const test=require('node:test')
const assert=require('node:assert/strict')
const {Worker}=require('node:worker_threads')
const engine=require('../dist/trials')
const World=require('../dist/world')
const base={mode:'climate',config:{...World.defaults},duration:40,exchange:true}
test('climate pairs share starting conditions, then reproduce an instrument-free run',()=>{
  const stable=engine.prepare(base,47,0),dynamic=engine.prepare(base,47,1)
  assert.deepEqual(stable.food,dynamic.food)
  assert.deepEqual(stable.life,dynamic.life)
  const w=new World(47,18,{dynamic:true})
  for(let t=0;t<1200;t++)w.step()
  const result=engine.run(base,47,1)
  assert.deepEqual(result.population,engine.snapshot(w))
  assert.equal(result.result.alive,18+result.result.births-result.result.deaths)
  assert.equal(result.series.at(-1).seconds,40)
})
test('transplant clones only levels into independent, matched new founders',()=>{
  const w=new World(45,8)
  w.life[0].memory.speed=1
  w.life[0].cells[0].energy=3
  const plan={...base,mode:'transplant',population:engine.snapshot(w)}
  const fresh=engine.prepare(plan,17,0),donor=engine.prepare(plan,17,1)
  assert.deepEqual(fresh.food,donor.food)
  assert.deepEqual(fresh.life.map(o=>o.cells),donor.life.map(o=>o.cells))
  assert.deepEqual(engine.snapshot(donor).cells,plan.population.cells)
  assert.equal(donor.life[0].memory.speed,0)
  assert.equal(donor.life[0].cells[0].energy,62)
  assert.equal(new Set(donor.life.map(o=>o.family)).size,8)
  assert.notDeepEqual(engine.snapshot(fresh).cells,plan.population.cells)
})
test('swap and memory comparisons change the intended setting',()=>{
  const a=engine.prepare({...base,mode:'exchange'},1,0)
  assert.equal(a.exchangeEnabled,false)
  const b=engine.prepare({...base,mode:'memory'},1,0)
  assert.equal(b.p.weight,0)
  assert.equal(engine.prepare({...base,mode:'memory'},1,1).p.weight,5)
})
test('invalid or empty populations are rejected and returned values do not alias',()=>{
  const s=engine.snapshot(new World(42,2))
  const copy=engine.validate(s)
  s.cells[0][0]=9
  assert.throws(()=>engine.validate(s))
  assert.throws(()=>engine.validate({...s,cells:[]}))
  assert.throws(()=>engine.validate({...s,cells:Array(251).fill(copy.cells[0])}))
  assert.ok(copy.cells[0][0]<=5)
})
test('paired summary computes standard error of differences',()=>{
  const pair=(a,b)=>[{result:{alive:a}},{result:{alive:b}}]
  const s=engine.summarize([pair(2,3),pair(7,10)],'alive')
  assert.equal(s.delta,2)
  assert.equal(s.se,1)
  assert.equal(engine.summarize([pair(2,2)],'alive').se,null)
})
test('parallel and serial results are identical across execution orders',async()=>{
  const path=require.resolve('../dist/trials')
  const jobs=[[48,1],[47,0],[48,0],[47,1]]
  const parallel=await Promise.all(jobs.map(([seed,arm])=>new Promise((resolve,reject)=>{
    const worker=new Worker(`
      const {parentPort,workerData:d}=require('node:worker_threads')
      parentPort.postMessage(require(d.path).run(d.plan,d.seed,d.arm))
    `,{eval:true,workerData:{path,seed,arm,plan:base}})
    worker.once('message',resolve)
    worker.once('error',reject)
  })))
  for(const i of [1,3,2,0])assert.deepEqual(parallel[i],engine.run(base,...jobs[i]))
})

test('adversity protocols reproduce the standalone study for identical settings',()=>{
  const {run}=require('../experiments/adversity/run.js')
  for(const [mode,arm,policy] of [['learning',0,'fixed'],['general',0,'general'],['learning',1,'contextual']]){
    const plan={...base,mode,duration:160,config:{...base.config,rate:2.5,volatility:100}}
    const result=engine.run(plan,438416,arm).result
    const row=run(438416,2.5,100,policy)
    for(const k of ['minimum','meanPopulation','memoryFlips','meals','secondsBelowFive','extinct']){
      assert.equal(result[k],row[k])
    }
    assert.equal(result.alive,row.final)
  }
})
