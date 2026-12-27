// Read-only observations. Never draw random numbers or mutate the simulation.
const traits=['speed','sight','curiosity','sociability','riskTolerance']
const allTraits=traits.concat((typeof module==='undefined'?World:require('./world')).cognition)
const levels=()=>Array(5).fill(0)
const bins=()=>Object.fromEntries(allTraits.map(k=>[k,levels()]))
function countGenes(hist,o){
  for(const key of Object.keys(o.genes))hist[key][o.genes[key]-1]++
}
function census(w){
  const genes=bins(),profiles=new Set()
  for(const o of w.life){
    countGenes(genes,o)
    profiles.add(traits.slice(2).map(k=>o.genes[k]).join(''))
  }
  return {genes,profiles:profiles.size}
}
// Connected components at a fixed radius. Ignore singletons when counting groups.
function proximity(life,radius=35){
  const n=life.length,parent=life.map((_,i)=>i),sizes=life.map(()=>1)
  function root(i){
    while(parent[i]!==i)i=parent[i]
    return i
  }
  let pairs=0
  for(let i=0;i<n;i++)for(let j=0;j<i;j++){
    const a=life[i].cells[0],b=life[j].cells[0]
    const dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y)
    if(Math.min(dx,1000-dx)**2+Math.min(dy,700-dy)**2>radius**2)continue
    pairs++
    let u=root(i),v=root(j)
    if(u===v)continue
    if(sizes[u]<sizes[v])[u,v]=[v,u]
    parent[v]=u
    sizes[u]+=sizes[v]
  }
  const groups=sizes.filter((s,i)=>parent[i]===i&&s>1)
  const expected=n*(n-1)/2*Math.PI*radius**2/700000
  return {groups:groups.length,largest:Math.max(0,...groups),pairs,expected}
}
class Metrics{
  constructor(w){
    const Archive=typeof module==='undefined'?Lineage:require('./lineage.js')
    this.keys=w.p.evolve?allTraits:traits
    this.archive=new Archive()
    this.births=new Map()
    this.rows=[]
    this.outcomes=Object.fromEntries(allTraits.map(k=>[k,levels().map(()=>({ticks:0,meals:0,divisions:0,deaths:0,swaps:0}))]))
    for(const o of w.life)this.born(o,null,w.tick,w.season)
    this.record(w)
  }
  born(o,parent,tick,season){
    this.archive.born(o,parent,tick,season)
    if(!this.births.has(o.gen))this.births.set(o.gen,bins())
    countGenes(this.births.get(o.gen),o)
  }
  exposure(o,meal,division,death){
    for(const key of this.keys){
      const group=this.outcomes[key][o.genes[key]-1]
      group.ticks++
      if(meal)group.meals++
      if(division)group.divisions++
      if(death)group.deaths++
    }
  }
  swap(o){
    for(const key of this.keys)this.outcomes[key][o.genes[key]-1].swaps++
  }
  snapshot(w){
    const {genes,profiles}=census(w)
    const westCells=w.life.filter(o=>o.cells[0].x<500).length
    const westFood=w.food.filter(f=>f.x<500).length
    const row={...w.minds(),mindSwaps:w.mindSwaps,mindMutations:w.mindMutations,mindEnergy:w.mindEnergy,...this.archive.summary(w),minimum:w.minimum,minimumSeconds:w.minimumTick/30,season:w.season,volatile:Number(w.volatile),target:w.growthRate,grown:w.lastGrowth,
      drought:Number(!!w.drought),droughts:w.droughts,lostFood:w.lostFood,
      westCells,eastCells:w.life.length-westCells,westFood,eastFood:w.food.length-westFood,
      seconds:w.tick/30,alive:w.life.length,food:w.food.length,profiles,
      signals:w.signals,returns:w.returns,emptyReturns:w.emptyReturns,returnSeconds:w.returnTicks/30,births:w.births,deaths:w.deaths,meals:w.meals,trades:w.trades,declined:w.rejected,
      mutations:w.mutationCount,memoryChanges:w.changed,contextChanges:w.contextChanges,
      riskChanges:w.riskChanges,...proximity(w.life)}
    for(const [k,n] of Object.entries(w.minds(true)))row[k+"Origin"]=n
    for(const key of this.keys)genes[key].forEach((count,i)=>row[key+(i+1)]=count)
    return row
  }
  record(w){
    const row=this.snapshot(w)
    if(this.rows.at(-1)?.seconds===row.seconds)this.rows.pop()
    this.rows.push(row)
    if(this.rows.length>1801)this.rows.shift()
  }
  rate(key,metric){
    return this.outcomes[key].map(g=>g.ticks?g[metric]*1800/g.ticks:null)
  }
  csv(){
    return [Object.keys(this.rows[0]),...this.rows.map(r=>Object.values(r))].map(a=>a.join(',')).join('\n')+'\n'
  }
}
if(typeof module!=='undefined')module.exports={allTraits,Metrics,proximity,traits,census}
