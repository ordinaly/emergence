const test=require('node:test')
const assert=require('node:assert/strict')
const World=require('../dist/world')
const engine=require('../dist/trials')
const config={...World.defaults,sites:3,rate:2.5,volatility:100}
const plan={mode:'complexity',config,exchange:true,duration:160,patches:4,cost:12}
test('controlled sources preserve founder placement and the food stream across behaviour draws',()=>{
  const a=engine.prepare(plan,47,0),b=engine.prepare(plan,47,1)
  const other=engine.prepare({...plan,patches:16},47,1)
  assert.deepEqual(a.food,b.food)
  assert.deepEqual(a.life.map(o=>o.cells),other.life.map(o=>o.cells))
  assert.deepEqual(a.patches,other.patches.slice(0,4))
  assert.deepEqual(engine.snapshot(a),engine.snapshot(b))
  assert.equal(a.minds().reactive,18)
  b.rand()
  a.grow();b.grow()
  assert.deepEqual(a.food,b.food)
  assert.equal(b.p.contrast+b.p.drift+b.p.droughtEvery,0)
})
test('only position changes at the start of the sensitivity test',()=>{
  const p={...plan,mode:'sensitivity',shift:.1}
  const [a,b]=[0,1].map(arm=>engine.prepare(p,27429,arm))
  a.life[0].cells[0].x+=.1
  assert.deepEqual(a,b)
  const r=engine.run(p,27429,1)
  assert.equal(r.series.length,161)
  assert.equal(r.result.alive,8)
  assert.equal(r.result.meals,600)
})
test('mixed and reactive trials reproduce the archived comparison',()=>{
  const [a,b]=[0,1].map(arm=>engine.run(plan,27429,arm).result)
  assert.deepEqual([a.meals,b.meals,a.alive,b.alive],[602,337,11,0])
  assert.equal(a.mindEnergy,0)
  assert.ok(b.mindEnergy>0)
})
test('level one suppresses all functional memory until mutation enables it',()=>{
  const p={...plan,coldStart:true,config:{...config,mindMutation:100}}
  const w=engine.prepare(p,47,1)
  assert.equal(w.minds().reactive,18)
  const parent=w.life.find(o=>o.genes.capacity>=3)
  w.add(2,3,50,2,parent)
  assert.equal(w.life.at(-1).origin,'reactive')
  assert.equal(w.slots(w.life.at(-1)),1)
})
