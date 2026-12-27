const test=require('node:test')
const assert=require('node:assert/strict')
const World=require('../dist/world')
const {Metrics}=require('../dist/metrics')
function setup(count=1,p={}){
  const w=new World(47,count,{food:0,rate:0,mutation:0,...p})
  w.metrics=new Metrics(w)
  return w
}
test('a changed parent passes on its current genome while the original stays archived',()=>{
  const w=setup(),a=w.metrics.archive,o=w.life[0]
  const original=o.genes.speed
  o.genes.speed=original===1?5:1
  o.cells[0].energy=115
  w.step()
  const child=w.life[1],r=a.records.get(child.id)
  assert.deepEqual(r.inheritedFrom,child.genes)
  assert.equal(a.records.get(o.id).initial.speed,original)
  assert.notEqual(r.initial.speed,original)
  child.genes.speed=original
  assert.notEqual(r.initial.speed,child.genes.speed)
  assert.equal(a.families.size,1)
  assert.deepEqual(a.ancestors(child.id).map(x=>x.id),[1,2])
})
test('a founder can die before a child and its family is lost only at the last death',()=>{
  const w=setup(),a=w.metrics.archive
  w.life[0].cells[0].energy=115
  w.step()
  w.life[0].cells[0].energy=0
  w.step()
  assert.equal(a.records.get(1).died,2)
  assert.equal(a.families.get(1).living,1)
  assert.equal(a.families.get(1).ended,null)
  w.life[0].cells[0].energy=0
  w.step()
  assert.equal(a.families.get(1).ended,3)
  assert.equal(a.summary(w).effective,0)
  w.add()
  assert.equal(a.records.get(3).root,3)
  assert.equal(a.families.size,2)
})
test('a winter can retain descendants without retaining any original cells',()=>{
  const w=setup(1,{dynamic:true,year:20,droughtEvery:0}),a=w.metrics.archive
  w.tick=449
  w.life[0].cells[0].energy=115
  w.step()
  w.life[0].cells[0].energy=0
  w.step()
  while(w.tick<600)w.step()
  const e=a.events[0]
  assert.equal(e.survivors,0)
  assert.deepEqual(e.kept,[1])
  assert.equal(a.families.get(1).winters,1)
  while(w.tick<e.recheck)w.step()
  assert.equal(e.recovery,1)
})
test('unequal family sizes reduce effective diversity and ancestry exports have consistent columns',()=>{
  const w=setup(2),a=w.metrics.archive
  w.add(0,0,50,2,w.life[0])
  assert.equal(a.summary(w).effective,9/5)
  const rows=a.csv(w).trim().split('\n').map(s=>s.split(','))
  assert.equal(rows.length,4)
  assert.ok(rows.every(r=>r.length===rows[0].length))
  assert.deepEqual(rows[3].slice(0,4),['3','1','1','2'])
})
test('family totals reconcile across two winters, repeated droughts and divisions',()=>{
  const w=setup(18,{food:210,rate:5,dynamic:true,mutation:10}),a=w.metrics.archive
  for(let i=0;i<5400;i++)w.step()
  assert.equal(a.records.size,w.id)
  const records=[...a.records.values()]
  assert.equal(records.filter(r=>r.died!=null).length,w.deaths)
  assert.equal(records.filter(r=>r.parent!=null).length,w.births)
  const winters=a.events.filter(e=>e.kind==='Winter')
  assert.equal(winters.length,2)
  for(const e of winters){
    assert.ok(e.recovery!=null)
    assert.ok(e.survivors<=e.count)
    assert.ok(e.kept.length<=e.roots.size)
  }
  for(const f of a.families.values()){
    assert.equal(f.living,records.filter(r=>r.root===f.id&&r.died==null).length)
    assert.equal(f.winters,winters.filter(e=>e.kept.includes(f.id)).length)
  }
})
