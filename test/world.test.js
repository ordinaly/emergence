const test = require('node:test')
const assert = require('node:assert/strict')
const World = require('../dist/world.js')

function advance(world, seconds) {
  for (let i = 0; i < seconds * 30; i++) world.step()
}

test('seeded runs agree and population balances after two minutes', () => {
  const a = new World()
  const b = new World()
  advance(a, 120)
  advance(b, 120)
  assert.deepEqual(a, b)
  assert.ok(a.births > 0 && a.deaths > 0)
  assert.equal(a.life.length, 18 + a.births - a.deaths)
})

test('food grows without organisms and respects capacity', () => {
  const w = new World(47, 0)
  advance(w, 1)
  assert.equal(w.food.length, 215)
  advance(w, 70)
  assert.equal(w.food.length, 550)
  assert.equal(w.life.length, 0)
})

test('a meal across the boundary triggers equal division', () => {
  const w = new World(47, 0)
  w.food = []
  w.add(999, 50, 100)
  w.grow(1, 50)
  w.step()
  assert.equal(w.meals, 1)
  assert.equal(w.life.length, 2)
  assert.equal(w.life[0].cells[0].energy, w.life[1].cells[0].energy)
  assert.equal(w.life[1].gen, 2)
})

test('without food a cell eventually starves', () => {
  const w = new World(47, 1)
  w.food = []
  w.rate = 0
  advance(w, 22)
  assert.equal(w.deaths, 1)
  assert.equal(w.life.length, 0)
})

function encounter() {
  const w = new World(47, 0)
  w.food = []
  w.rate = 0
  w.add(999, 50)
  w.add(1, 50)
  const [a, b] = w.life
  a.genes = {speed: 2, sight: 4}
  b.genes = {speed: 5, sight: 4}
  w.p.policy = "automatic"
  w.tick = 90
  return w
}

test('trade across the seam swaps a trait without a birth and charges both cells', () => {
  const w = encounter()
  w.step()
  w.step()
  w.step()
  assert.equal(w.trades, 1)
  assert.equal(w.births, 0)
  assert.deepEqual(w.life.map(o => o.genes.speed), [5, 2])
  assert.ok(w.life.every(o => o.cells[0].energy < 60 && o.cells[0].energy > 59))
  w.trade()
  assert.equal(w.trades, 1)
})

test('identical, depleted or distant partners do not exchange', () => {
  for (const change of [b => b.genes.speed = 2, b => b.cells[0].energy = 11, b => b.cells[0].x = 300]) {
    const w = encounter()
    change(w.life[1])
    w.trade()
    assert.equal(w.trades, 0)
  }
})

test('exchange can be switched off independently of division', () => {
  const w = new World()
  w.exchangeEnabled = false
  advance(w, 30)
  assert.equal(w.trades, 0)
  assert.ok(w.births > 0)
})

test('offspring inherit the post-trade genome by value with bounded mutation', () => {
  const w = encounter()
  w.trade()
  const a = w.life[0]
  a.cells[0].energy = 114
  w.step()
  const child = w.life[2]
  assert.notEqual(child.genes, a.genes)
  for (const key of ['speed', 'sight']) {
    assert.ok(Math.abs(child.genes[key] - a.genes[key]) <= 1)
    assert.ok(child.genes[key] >= 1 && child.genes[key] <= 5)
  }
})

function offer() {
  const w = encounter()
  Object.assign(w.p, {policy: 'mutual', variation: 2, urgency: 0})
  const [a,b] = w.life
  a.bias = 1
  b.bias = -1
  return w
}

test('both partners can gain from a swap, including the one taking lower speed', () => {
  const w = offer()
  w.trade()
  assert.equal(w.trades, 1)
  assert.deepEqual(w.life.map(o=>o.genes.speed), [5,2])
  assert.equal(w.events[0].left,10)
  assert.equal(w.events[0].right,10)
})

test('one veto preserves traits and energy and sets the retry delay', () => {
  const w = offer()
  w.life[1].bias = 1
  w.trade()
  assert.equal(w.rejected,1)
  assert.equal(w.trades,0)
  assert.deepEqual(w.life.map(o=>o.genes.speed), [2,5])
  assert.ok(w.life.every(o=>o.cells[0].energy===62 && o.ready===180))
  assert.ok(w.events[0].left>0 && w.events[0].right<0)
})

test('a score equal to the configured minimum is insufficient', () => {
  const w = offer()
  w.p.margin = 10
  w.trade()
  assert.equal(w.rejected,1)
})

test('depleted energy shifts the same individual toward sight', () => {
  const w = new World()
  const o = w.life[0]
  o.bias = 0
  o.cells[0].energy = 100
  const high = w.ideal(o,'sight')
  o.cells[0].energy = 20
  assert.ok(w.ideal(o,'sight') > high)
})

test('custom world can start with no food and no movement', () => {
  const w = new World(88,2,{food:0,rate:0,pace:0,energy:45})
  const c = w.life[0].cells[0]
  const x = c.x
  advance(w,1)
  assert.equal(w.food.length,0)
  assert.ok(Math.abs(x-c.x)<1e-9)
  assert.ok(c.energy<45)
})

test('a profitable speed increase favours future increases and discourages reversal', () => {
  const w = offer()
  const o = w.life[0]
  w.trade()
  for (let i=1;i<=90;i++) {
    w.tick++
    w.observe(o,0.1)
  }
  assert.equal(o.samples,1)
  assert.ok(Math.abs(o.lesson.after-3)<1e-8)
  assert.ok(w.adjustment(o,'speed',2)<0)
  assert.equal(w.adjustment(o,'sight',1),0)
  w.p.weight=0
  assert.equal(Math.abs(w.adjustment(o,'speed',2)),0)
})

test('a poor outcome after losing speed favours recovering speed', () => {
  const w = offer()
  const o = w.life[1]
  w.trade()
  for(let i=0;i<90;i++){w.tick++;w.observe(o,-0.1)}
  assert.ok(w.adjustment(o,'speed',5)>0)
})

test('an overlapping swap cancels the first observation and shortens the next', () => {
  const w=offer(),o=w.life[0]
  w.trade()
  for(let i=0;i<45;i++){w.tick++;w.observe(o,0.1)}
  w.beginTrial(o,'sight',3)
  for(let i=0;i<45;i++){w.tick++;w.observe(o,0.1)}
  assert.equal(o.samples,1)
  assert.equal(o.lesson.seconds,1.5)
  assert.equal(o.memory.speed,0)
  assert.ok(Math.abs(o.memory.sight)<1e-10)
})

test('memory veto changes a mutual decision without charging the cell', () => {
  const w=offer()
  w.p.weight=12
  w.p.contextWeight=0 // Isolate the original general-memory veto.
  w.life[0].memory.speed=-1
  w.trade()
  assert.equal(w.changed,1)
  assert.equal(w.trades,0)
  assert.equal(w.life[0].cells[0].energy,62)
})

test('offspring start without personal experience', () => {
  const w=offer(),o=w.life[0]
  o.memory.speed=1
  w.add(0,0,50,2,o)
  assert.equal(w.life.at(-1).memory.speed,0)
})

test('zero influence reproduces the previous seed 47 run while recording outcomes', () => {
  const w=new World(47,18,{weight:0,tradeMutation:0})
  advance(w,120)
  assert.deepEqual([w.trades,w.rejected,w.life.length,w.changed],[17,122,31,0])
  assert.ok(w.lessons>0)
})

test('context samples wraparound neighbours and food, excluding self',()=>{
  const w=offer(),a=w.life[0]
  w.grow(1,50)
  w.grow(2,50)
  w.add(2,50)
  const c=w.context(a)
  assert.deepEqual([c.food,c.others,c.bucket],[2,2,7])
  a.cells[0].energy=20
  assert.equal(w.context(a).bucket,6)
})

test('outcomes attach to the pre-swap context, not the later location',()=>{
  const w=offer(),a=w.life[0],prior=w.context(a)
  w.p.contextWeight=100
  w.trade()
  w.grow(1,50)
  w.grow(2,50)
  for(let i=0;i<90;i++){w.tick++;w.observe(a,0.1)}
  assert.ok(w.recall(a,'speed',prior)>0)
  assert.equal(w.recall(a,'speed',w.context(a)),0)
  assert.equal(a.lesson.context.id,prior.id)
})

test('a local preference can reverse the general veto',()=>{
  const w=offer(),a=w.life[0]
  w.p.weight=12
  a.memory.speed=-1
  a.contexts[w.context(a).id]={speed:1,sight:0}
  w.trade()
  assert.equal(w.contextChanges,1)
  assert.equal(w.trades,1)
})

test('matching combinations change the retained trait and isolate the other learner',()=>{
  const w=offer(),[a,b]=w.life
  Object.assign(w.p,{tradeMutation:100,triggerGap:1,mutation:0})
  w.trade()
  assert.equal(w.matches,1)
  assert.equal(w.mutationCount,1)
  assert.equal(a.genes.speed,5)
  assert.equal(Math.abs(a.genes.sight-4),1)
  assert.equal(a.trial,null)
  assert.ok(b.trial)
  w.add(50,50,60,2,a)
  assert.deepEqual(w.life.at(-1).genes,a.genes)
  assert.equal(w.life.at(-1).mutationCount,0)
})

test('mutation respects bounds, including level 1 and 5',()=>{
  for(const level of [1,5]){
    const w=offer(),a=w.life[0]
    w.p.tradeMutation=100
    a.genes={speed:level,sight:level}
    w.mutateAfterSwap(a,{key:'speed',mutations:[]})
    assert.equal(a.genes.sight,level===1?2:4)
  }
})

test('declines, disabled mutations and mismatched gaps cannot change retained traits',()=>{
  for(const mode of ['decline','off','mismatch']){
    const w=offer()
    w.p.triggerGap=mode==='mismatch'?0:1
    w.p.tradeMutation=mode==='off'?0:100
    if(mode==='decline')w.p.margin=15
    w.trade()
    assert.equal(w.matches,mode==='off'?1:0)
    assert.equal(w.mutationCount,0)
    assert.deepEqual(w.life.map(o=>o.genes.sight),[4,4])
  }
})
