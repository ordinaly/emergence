// Archive only compact records, never references to cells or their learning buffers.
class Lineage {
  constructor(){
    this.records=new Map()
    this.families=new Map()
    this.events=[]
    this.active={}
  }
  born(o,parent,tick,season){
    const ancestor=parent?this.records.get(parent.id):null
    const root=ancestor?.root??o.id
    if(!ancestor)this.families.set(root,{id:root,members:[],living:0,depth:1,winters:0,ended:null})
    const family=this.families.get(root)
    const row={id:o.id,root,parent:ancestor?.id??null,gen:o.gen,born:tick,
      region:o.cells[0].x<500?'West':'East',season,initial:{...o.genes},
      inheritedFrom:parent?{...parent.genes}:null,children:[],died:null}
    if(ancestor)ancestor.children.push(o.id)
    family.members.push(o.id)
    family.living++
    family.depth=Math.max(family.depth,o.gen)
    this.records.set(o.id,row)
  }
  death(o,tick){
    const r=this.records.get(o.id)
    r.died=tick
    r.final={...o.genes}
    r.swaps=o.exchanges
    r.mutations=o.mutationCount
    const f=this.families.get(r.root)
    if(--f.living===0)f.ended=tick
  }
  ancestors(id){
    const path=[]
    while(id!=null){
      const r=this.records.get(id)
      if(!r)break
      path.push(r)
      id=r.parent
    }
    return path.reverse()
  }
  summary(w){
    const counts=new Map(),birthTypes=new Set(),liveTypes=new Set()
    for(const o of w.life){
      const r=this.records.get(o.id)
      counts.set(r.root,(counts.get(r.root)??0)+1)
      birthTypes.add(Object.values(r.initial).join(','))
      liveTypes.add(Object.values(o.genes).join(','))
    }
    let squares=0
    for(const n of counts.values())squares+=n*n
    return {families:counts.size,effective:squares?w.life.length**2/squares:0,
      birthTypes:birthTypes.size,liveTypes:liveTypes.size}
  }
  cohort(w){
    const ids=new Set(),roots=new Set(),types=new Set()
    for(const o of w.life){
      const r=this.records.get(o.id)
      ids.add(o.id);roots.add(r.root);types.add(Object.values(r.initial).join(','))
    }
    return {ids,roots,types}
  }
  // Sample the population immediately before the first tick of each phase.
  boundary(w){
    for(const kind of ['Winter','Drought']){
      const token=kind==='Winter'?(w.season==='Winter'?1:0):(w.drought?w.droughts:0)
      const prev=this.active[kind]
      if((prev?.token??0)===token)continue
      const now=this.cohort(w)
      if(prev){
        prev.end=w.tick
        prev.endCount=now.ids.size
        prev.endTypes=now.types.size
        prev.survivors=[...prev.ids].filter(id=>now.ids.has(id)).length
        prev.kept=[...prev.roots].filter(id=>now.roots.has(id))
        prev.lostTypes=[...prev.types].filter(t=>!now.types.has(t))
        prev.recheck=w.tick+Math.round(w.p.year*30/4)
        if(kind==='Winter')for(const root of prev.kept)this.families.get(root).winters++
        delete prev.ids
        delete prev.types
        delete this.active[kind]
      }
      if(token){
        const event={kind,token,start:w.tick,count:now.ids.size,startTypes:now.types.size,...now}
        this.active[kind]=event
        this.events.unshift(event)
        this.events.length=Math.min(100,this.events.length)
      }
    }
    if(w.tick===this.nextCheck){
      for(const e of this.events)if(e.recheck===w.tick)e.recovery=this.cohort(w).types.size
    }
    if(!this.nextCheck||w.tick>=this.nextCheck||this.lastPhase!==w.season||this.lastDrought!==w.drought){
      this.nextCheck=Infinity
      for(const e of this.events)if(e.recheck>w.tick)this.nextCheck=Math.min(this.nextCheck,e.recheck)
      this.lastPhase=w.season
      this.lastDrought=w.drought
    }
  }
  csv(w){
    const live=new Map(w.life.map(o=>[o.id,o]))
    const keys=['speed','sight','curiosity','sociability','riskTolerance']
    if(w.p.evolve)keys.push(...w.constructor.cognition)
    const rows=[['id','founder','parent','generation','born_tick','death_tick','birth_region','birth_season','children','swaps','trade_mutations',
      ...['parent_at_division','birth','latest'].flatMap(p=>keys.map(k=>p+'_'+k))]]
    for(const r of this.records.values()){
      const o=live.get(r.id)
      rows.push([r.id,r.root,r.parent,r.gen,r.born,r.died,r.region,r.season,r.children.length,
        o?.exchanges??r.swaps,o?.mutationCount??r.mutations,...[r.inheritedFrom,r.initial,o?.genes??r.final].flatMap(g=>keys.map(k=>g?.[k]))])
    }
    return rows.map(row=>row.join(',')).join('\n')+'\n'
  }
}
if(typeof module!=='undefined')module.exports=Lineage
