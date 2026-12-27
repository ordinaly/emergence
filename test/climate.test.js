const test=require('node:test')
const assert=require('node:assert/strict')
const World=require('../dist/world')
const {Metrics}=require('../dist/metrics')
function run(w,seconds){for(let i=0;i<seconds*30;i++)w.step()}

test('both modes start identically and stable mode preserves the original trajectory',()=>{
  const stable=new World(),dynamic=new World(47,18,{dynamic:true})
  assert.deepEqual(dynamic.life,stable.life)
  assert.deepEqual(dynamic.food,stable.food)
  assert.deepEqual(dynamic.patches,stable.patches)
  run(stable,120)
  assert.deepEqual([stable.life.length,stable.trades,stable.riskChanges],[27,13,10])
})

test('seasonal targets peak and fall and patch centres migrate independently of old meals',()=>{
  const w=new World(47,0,{dynamic:true,volatility:0,droughtEvery:0})
  const first=w.food[0],before={...first},point=w.patches[0].slice()
  run(w,20)
  assert.equal(w.growthRate,8.25)
  assert.notDeepEqual(w.patches[0],point)
  assert.deepEqual(first,before)
  run(w,40)
  assert.equal(w.season,'Winter')
  assert.equal(w.growthRate,1.75)
})

test('drought removes and blocks food across the wrap boundary then expires',()=>{
  const w=new World(1,0,{dynamic:true,drift:0,food:0,rate:0,patches:1,droughtEvery:5,droughtLength:2})
  w.patches[0]=[1,1]
  w.grow(999,699)
  w.grow(500,400)
  run(w,5)
  assert.equal(w.lostFood,1)
  w.grow(999,699)
  assert.equal(w.food.length,1)
  run(w,2)
  w.grow(999,699)
  assert.equal(w.food.length,2)
})

test('regional meal rewards are reflected in both energy and learning',()=>{
  for(const x of [250,750]){
    const w=new World(1,0,{dynamic:true,food:0,rate:0,basal:0,moveCost:0,eyeCost:0})
    w.add(x,100,30)
    w.grow(x,100)
    w.step()
    const expected=x===250?10.4:21.6
    assert.equal(w.life[0].balance,expected)
    assert.equal(w.life[0].cells[0].energy,30+expected)
  }
})

test('volatile and calm periods alternate and observations preserve deterministic runs',()=>{
  const a=new World(17,18,{dynamic:true}),b=new World(17,18,{dynamic:true})
  a.metrics=new Metrics(a)
  run(a,60)
  run(b,60)
  const rows=a.metrics.rows
  assert.ok(a.minimum<=Math.min(...rows.map(r=>r.alive)))
  assert.equal(rows.at(-1).minimum,a.minimum)
  assert.equal(rows[30].volatile,1)
  assert.equal(rows[60].volatile,0)
  assert.equal(rows[45].drought,1)
  assert.equal(rows[57].drought,0)
  for(const r of rows){
    assert.equal(r.westCells+r.eastCells,r.alive)
    assert.equal(r.westFood+r.eastFood,r.food)
  }
  delete a.metrics
  assert.deepEqual(a,b)
})
