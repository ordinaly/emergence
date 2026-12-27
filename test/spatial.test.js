const test=require('node:test')
const assert=require('node:assert/strict')
const World=require('../dist/world')
const trials=require('../dist/trials')
function setup(){
  const w=new World(47,1,{sites:2,food:0,rate:0})
  const o=w.life[0],c=o.cells[0]
  Object.assign(c,{x:50,y:50,a:Math.PI/2})
  return {w,o,c}
}

test('meal sites merge across seams, forget oldest first and expire',()=>{
  const {w,o}=setup()
  for(const x of [500,990,5])w.remember(o,{x,y:50})
  assert.deepEqual(o.places.map(s=>s.x),[5,500])
  w.remember(o,{x:800,y:50})
  assert.deepEqual(o.places.map(s=>s.x),[800,5])
  w.tick=540
  w.prune(o)
  assert.equal(o.places.length,0)
})

test('wait, turn across wrap, then discard an empty target once',()=>{
  const {w,o,c}=setup()
  w.remember(o,{x:900,y:50})
  w.tick=89
  assert.equal(w.revisit(o),false)
  w.step()
  assert.ok(c.x<50)
  assert.equal(w.returns,1)
  c.x=902
  w.step()
  w.step()
  assert.equal(o.places.length,0)
  assert.equal(w.emptyReturns,1)
})

test('visible food interrupts a return and offspring start with no sites',()=>{
  const {w,o,c}=setup()
  w.remember(o,{x:300,y:50})
  w.tick=90
  w.step()
  assert.ok(o.destination)
  w.food.push({x:70,y:50})
  w.step()
  assert.equal(o.destination,null)
  assert.equal(o.action,'Seeking food')
  assert.equal(w.emptyReturns,0)
  c.energy=115
  w.step()
  assert.deepEqual(w.life[1].places,[])
  assert.equal(o.places.length,1)
})

test('laboratory reproduces both published contextual runs for seed 438416',()=>{
  const plan={mode:'spatial',duration:160,exchange:true,config:{...World.defaults,sites:3,rate:2.5,volatility:100}}
  const [a,b]=[0,1].map(arm=>trials.run(plan,438416,arm).result)
  assert.deepEqual([a.meanPopulation,a.alive,a.returns,a.meals],[14.730416666666667,7,0,457])
  assert.deepEqual([b.meanPopulation,b.alive,b.returns,b.emptyReturns,b.meals],[12.894375,3,201,180,400])
})
