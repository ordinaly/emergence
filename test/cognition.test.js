const test=require('node:test')
const assert=require('node:assert/strict')
const World=require('../dist/world')
const engine=require('../dist/trials')
const {Metrics}=require('../dist/metrics')
const config={...World.defaults,evolve:1,sites:3,predict:1,dynamic:true,rate:2.5,volatility:100}
const plan={mode:'upkeep',config,exchange:true,duration:160}
test('individual policies coexist and inputs change energy and memory',()=>{
  const w=new World(47,18,config),o=w.life[0]
  assert.deepEqual(w.minds(),{reactive:3,spatial:2,repeat:3,predictive:10})
  Object.assign(o.genes,{capacity:5,investment:3,persistence:2,sensitivity:4,caution:3})
  assert.equal(w.slots(o),2)
  assert.equal(w.retention(o),12)
  const s={x:o.cells[0].x+5,y:o.cells[0].y,tick:-90,hits:3,misses:0,reward:12,interval:2}
  const score=w.forecast(o,s)
  o.genes.sensitivity=5
  assert.ok(w.forecast(o,s)>score)
  assert.ok(w.mindCost(o)>0)
  o.genes.capacity=1
  assert.equal(w.mindCost(o),0)
  assert.equal(w.strategy(o),'reactive')
})
test('division copies levels and founder identity, never experience',()=>{
  const w=new World(47,1,{...config,mindMutation:0})
  const a=w.life[0]
  a.memory.capacity=1
  a.places.push({x:1,y:1,tick:0})
  w.add(10,10,50,2,a)
  const b=w.life[1]
  assert.equal(b.origin,a.origin)
  assert.equal(b.memory.capacity,0)
  assert.deepEqual(b.places,[])
  w.p.mindMutation=100
  w.add(20,20,50,2,a)
  for(const k of World.cognition){
    assert.equal(a.genes[k],b.genes[k])
    assert.equal(Math.abs(a.genes[k]-w.life[2].genes[k]),1)
  }
  assert.equal(w.mindMutations,5)
})
test('a capacity trade changes strategy and drops inaccessible memories without changing family',()=>{
  const w=new World(4,0,{...config,maturity:0,policy:'automatic',mindTrade:0})
  w.add(1,1);w.add(2,2)
  const [a,b]=w.life
  Object.assign(a.genes,{capacity:4,investment:4,sensitivity:2})
  b.genes={...a.genes,capacity:1}
  w.remember(a,{x:50,y:50})
  const origin=a.origin
  w.trade()
  assert.equal(w.trades,0)
  w.p.mindTrade=1
  w.trade()
  assert.equal(w.mindSwaps,1)
  assert.equal(a.origin,origin)
  assert.deepEqual([w.strategy(a),w.strategy(b)],['reactive','repeat'])
  assert.deepEqual(a.places,[])
  assert.deepEqual(b.places,[])
  assert.ok(Number.isFinite(w.events[0].left))
})
test('population bank validates both formats and transplants ten levels',()=>{
  const donor=engine.snapshot(new World(91,5,config))
  const restored=engine.prepare({...plan,population:engine.validate(donor)},22,1)
  assert.deepEqual(engine.snapshot(restored).cells,donor.cells)
  assert.equal(donor.cells[0].length,10)
  assert.throws(()=>engine.validate({...donor,format:'emergence-population-1'}))
  const old=engine.validate(engine.snapshot(new World(91,5)))
  const upgraded=engine.prepare({...plan,population:old},22,0)
  assert.deepEqual(engine.snapshot(upgraded).cells.map(r=>r.slice(0,5)),old.cells)
  assert.equal(engine.prepare({...plan,mode:'prediction'},22,1).p.evolve,0)
})
test('lab matches the study and includes founder shares and upkeep',()=>{
  const [a,b]=[0,1].map(arm=>engine.run(plan,424525,arm).result)
  assert.deepEqual([a.mindEnergy,a.meals,b.meals,b.mindSwaps,b.mindMutations],[0,608,615,8,28])
  assert.ok(Math.abs(b.mindEnergy-489.126)<1e-6)
  assert.equal(b.reactiveFamilyShare,100*65588/(61827+1590+6842+17500))
})
test('observations and lineage exports preserve ten-trait histories',()=>{
  const w=new World(47,18,config)
  w.metrics=new Metrics(w)
  for(let i=0;i<600;i++)w.step()
  assert.equal(w.metrics.keys.length,10)
  assert.match(w.metrics.archive.csv(w),/birth_caution/)
  const r=w.metrics.rows.at(-1)
  assert.equal(World.strategies.reduce((n,k)=>n+r[k+'Origin'],0),w.life.length)
  assert.equal(World.strategies.reduce((n,k)=>n+r[k],0),w.life.length)
})
