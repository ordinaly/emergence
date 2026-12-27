const test=require('node:test')
const assert=require('node:assert/strict')
const World=require('../dist/world')
const {Metrics,traits,proximity,census}=require('../dist/metrics')
function tracked(n=18){
  const w=new World(47,n)
  w.metrics=new Metrics(w)
  return w
}
test('observations leave a seeded trajectory unchanged and reconcile totals',()=>{
  const a=tracked(),b=new World()
  for(let i=0;i<1800;i++){a.step();b.step()}
  const m=a.metrics
  delete a.metrics
  assert.deepEqual(a,b)
  for(const key of traits){
    const sum=field=>m.outcomes[key].reduce((n,g)=>n+g[field],0)
    assert.equal(sum('meals'),a.meals)
    assert.equal(sum('divisions'),a.births)
    assert.equal(sum('deaths'),a.deaths)
    assert.equal(sum('swaps'),2*a.trades)
    assert.equal([...m.births.values()].flatMap(h=>h[key]).reduce((a,b)=>a+b),a.id)
  }
  assert.equal(m.rows.length,61)
})
test('transitive groups cross world boundaries and exclude isolated cells',()=>{
  const w=tracked(0)
  for(const x of [980,5,30,500])w.add(x,4)
  const s=proximity(w.life)
  assert.deepEqual([s.groups,s.pairs,s.largest],[1,2,3])
  assert.ok(Math.abs(s.expected-6*Math.PI*35**2/700000)<1e-10)
})
test('birth traits stay fixed while live levels and exposure can change',()=>{
  const w=tracked(0)
  w.add(10,10)
  const o=w.life[0],start=o.genes.speed
  o.genes.speed=start===5?1:5
  assert.equal(w.metrics.births.get(1).speed[start-1],1)
  assert.equal(census(w).genes.speed[start-1],0)
  for(let i=0;i<900;i++)w.metrics.exposure(o,i===0,false,false)
  const rates=w.metrics.rate('speed','meals')
  assert.equal(rates[o.genes.speed-1],2)
  assert.equal(rates[start-1],null)
})
test('empty runs export bounded, consistent samples with zero counts',()=>{
  const w=tracked(0)
  for(let i=1;i<=1805;i++){w.tick=i*30;w.metrics.record(w)}
  w.metrics.record(w)
  assert.equal(w.metrics.rows[0].seconds,5)
  const rows=w.metrics.csv().trim().split('\n')
  assert.equal(rows.length,1802)
  assert.ok(rows.every(r=>r.split(',').length===rows[0].split(',').length))
  assert.equal(census(w).profiles,0)
})
