const test=require('node:test')
const assert=require('node:assert/strict')
const World=require('../dist/world')
const trials=require('../dist/trials')
function setup(){
  const w=new World(47,1,{predict:1,sites:3,food:0,rate:0,threshold:0})
  const o=w.life[0],c=o.cells[0]
  Object.assign(c,{x:50,y:50,a:0})
  w.remember(o,{x:100,y:50})
  w.tick=90
  return {w,o,c}
}
test('one meal is insufficient, repeated rewards and gaps are learned locally',()=>{
  const {w,o}=setup()
  assert.equal(w.revisit(o),false)
  w.remember(o,{x:105,y:50})
  const s=o.places[0]
  assert.equal(s.hits,2)
  assert.equal(s.interval,3)
  assert.equal(s.reward,16)
  w.tick=180
  const score=w.forecast(o,s)
  assert.ok(score>0)
  w.food.push({x:105,y:50})
  assert.equal(w.forecast(o,s),score)
  w.p.threshold=score
  assert.equal(w.revisit(o),false)
  w.p.threshold=0
  assert.ok(w.revisit(o))
})
test('an empty check reduces forecast and delays retry without erasing experience',()=>{
  const {w,o,c}=setup()
  w.remember(o,{x:100,y:50})
  w.tick=180
  const s=o.places[0],before=w.forecast(o,s)
  assert.ok(w.revisit(o))
  c.x=100
  assert.equal(w.revisit(o),false)
  c.x=50
  assert.equal(s.misses,1)
  assert.ok(w.forecast(o,s)<before)
  assert.equal(w.revisit(o),false)
  w.tick=630
  w.prune(o)
  assert.equal(o.places.length,0)
})
test('food near target counts as a sighting before consumption',()=>{
  const {w,o,c}=setup()
  w.remember(o,{x:100,y:50})
  w.tick=180
  w.revisit(o)
  c.x=80
  w.food.push({x:100,y:50})
  w.step()
  assert.deepEqual([w.signals,w.meals,w.emptyReturns],[1,0,0])
  assert.equal(o.destination,null)
})
test('paired lab modes reproduce archived strategies even when prediction is enabled',()=>{
  const plan={duration:160,exchange:true,config:{...World.defaults,sites:3,predict:1,rate:2.5,volatility:100}}
  for(const [mode,arm,meals,returns] of [['prediction',0,457,0],['forecast',0,400,201],['prediction',1,445,12]]){
    const {result:r}=trials.run({...plan,mode},438416,arm)
    assert.deepEqual([r.meals,r.returns],[meals,returns])
  }
  const {result:r}=trials.run({...plan,mode:'selective'},247127,0)
  assert.deepEqual([r.meals,r.returns,r.signals],[434,218,1])
})
