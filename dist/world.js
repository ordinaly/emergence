class World {
 static behaviour = ['curiosity','sociability','riskTolerance']
 static cognition=['capacity','persistence','sensitivity','caution','investment']
 static strategies=['reactive','spatial','repeat','predictive']
 static defaults = {
   evolve:0,upkeep:12,mindMutation:10,mindTrade:1,
   predict:0,threshold:2,halfLife:12,sites:0,retention:18,wait:3,
   dynamic:false,year:80,seasonality:65,drift:6,contrast:35,
   regime:30,volatility:35,droughtEvery:45,droughtLength:12,droughtRadius:175,
   curiosityEffect:75,socialEffect:60,riskEffect:2,
   contextWeight:75,contextRadius:85,tradeMutation:35,triggerGap:0,
   horizon:3,learning:0.5,weight:5,
   seed:47,count:18,food:210,patches:13,cluster:58,rate:5,meal:16,reach:11,
   energy:62,split:112,mutation:10,basal:55,moveCost:3,eyeCost:6,
   pace:100,vision:100,turn:19,wander:34,
   radius:35,fee:2,reserve:12,delay:8,maturity:3,retry:3,
   variation:1.7,urgency:1.4,importance:4,margin:0,policy:'mutual'
 }
 constructor(seed=47,count=18,settings={}){
 this.p={...World.defaults,...settings,seed,count}
 this.behaviourSeed=seed^0x3cf729
 this.mindSeed=Math.imul(seed,0x9e3779b1)^0x376fe
 this.mindEnergy=this.mindSwaps=this.mindMutations=0
 this.signals=0
 this.returns=0
 this.emptyReturns=0
 this.returnTicks=0
 this.riskChanges=0
 this.rejected=0
 this.preferenceSeed=seed^0x6315
 this.seed=seed; this.food=[]; this.life=[]; this.tick=this.births=this.deaths=this.id=this.meals=0; this.rate=this.p.rate;this.credit=0
 this.climateSeed=seed^0x91be2
 this.stormSeed=seed^0x32ba7
 this.regionSeed=seed^0x79aed
 this.weather=1
 this.drought=null
 this.droughts=0
 this.lostFood=0
 this.grown=0
 this.lastGrowth=0
 this.tradeSeed=seed
 this.mutationSeed=seed^0xa7b95
 this.mutations=[]
 this.mutationCount=0
 this.matches=0
 this.contextChanges=0
 this.exchangeEnabled=true
 this.trades=0
 this.events=[]
 this.lessons=0
 this.changed=0
 this.recent=[]
 // Controlled landscapes keep food draws independent of behaviour and patch count.
 this.patchSeed=seed^0x9ae5c
 this.foodSeed=seed^0xe170b
 const point=()=>this.p.controlled?this.envRandom('patchSeed'):this.rand()
 this.patches=Array.from({length:this.p.patches},()=>[point()*1000,point()*700])
 this.climate()
 for(let i=0;i<this.p.food;i++)this.grow()
 for(let i=0;i<count;i++)this.add()
 this.minimum=this.life.length
 this.minimumTick=0
 }
 rand(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
 envRandom(stream){
   this[stream]=(Math.imul(this[stream],1664525)+1013904223)>>>0
   return this[stream]/4294967296
 }
 climate(){
   const p=this.p,t=this.tick/30
   const phase=t/p.year%1
   this.season=p.dynamic?['Spring','Summer','Autumn','Winter'][Math.floor(phase*4)]:'Stable'
   this.volatile=!!(p.dynamic&&p.volatility&&Math.floor(t/p.regime)%2)
   if(!this.volatile)this.weather=1
   else if(this.tick%150===0||this.tick%(30*p.regime)===0)
     this.weather=1+p.volatility/100*(2*this.envRandom('climateSeed')-1)
   this.growthRate=this.rate*(p.dynamic?1+p.seasonality/100*Math.sin(phase*2*Math.PI):1)*this.weather
   if(!p.dynamic)return
   if(this.tick&&p.drift)for(let i=0;i<this.patches.length;i++){
     const a=i*2.39996+this.p.seed
     const point=this.patches[i]
     point[0]=(point[0]+Math.cos(a)*p.drift/30+1000)%1000
     point[1]=(point[1]+Math.sin(a)*p.drift/30+700)%700
   }
   if(this.drought&&this.tick>=this.drought.end)this.drought=null
   if(this.tick&&p.droughtEvery&&p.droughtLength&&this.tick%(30*p.droughtEvery)===0){
     const [x,y]=this.patches[Math.floor(this.envRandom('stormSeed')*this.patches.length)]
     this.drought={x,y,r:p.droughtRadius,end:this.tick+30*p.droughtLength}
     this.droughts++
     const previous=this.food.length
     this.food=this.food.filter(f=>!this.inDrought(f.x,f.y))
     this.lostFood+=previous-this.food.length
   }
 }
 inDrought(x,y){
   const d=this.drought
   if(!d)return false
   const dx=Math.abs(d.x-x),dy=Math.abs(d.y-y)
   return Math.min(dx,1000-dx)**2+Math.min(dy,700-dy)**2<=d.r*d.r
 }
 mealValue(x){
   return this.p.meal*(1+(this.p.dynamic?(x<500?-1:1)*this.p.contrast/100:0))
 }
 grow(x,y){
 if(this.food.length>=550)return
 const natural=x==null&&this.tick>0
 const draw=()=>this.p.controlled?this.envRandom('foodSeed'):this.rand()
 if(x==null){let [a,b]=this.patches[Math.floor(draw()*this.p.patches)]
 if(draw()<this.p.cluster/100){x=a+(draw()+draw()-1)*100;y=b+(draw()+draw()-1)*90}
 else{x=draw()*1000;y=draw()*700}}
 x=(x+1000)%1000
 y=(y+700)%700
 if(natural&&this.p.dynamic&&x>=500&&this.envRandom('regionSeed')<this.p.contrast/100)x-=500
 if(this.inDrought(x,y))return
 this.food.push({x,y,r:1.8+draw()*2})
 if(natural)this.grown++
 }
 add(x=this.rand()*1000,y=this.rand()*700,energy=this.p.energy,gen=1,parent=null){
 if(this.life.length>=250)return
 const gene=value=>parent
   ? Math.max(1,Math.min(5,value+(this.rand()<this.p.mutation/100?(this.rand()<.5?-1:1):0)))
   : 1+Math.floor(this.rand()*5)
 const genes={speed:gene(parent?.genes.speed),sight:gene(parent?.genes.sight)}
 // Keep new draws independent of the original food, movement and trait streams.
 const next=()=>{
   this.behaviourSeed=(Math.imul(this.behaviourSeed,1664525)+1013904223)>>>0
   return this.behaviourSeed/4294967296
 }
 for(const name of World.behaviour){
   const inherited=parent?.genes[name]
   genes[name]=inherited===undefined ? 1+Math.floor(next()*5) :
     Math.max(1,Math.min(5,inherited+(next()<this.p.mutation/100?(next()<.5?-1:1):0)))
 }
 if(this.p.evolve)for(const key of World.cognition){
   const draw=()=>this.envRandom('mindSeed')
   let value=parent?parent.genes[key]:1+Math.floor(draw()*5)
   if(parent&&draw()<this.p.mindMutation/100){
     value+=value===1?1:value===5?-1:draw()<.5?-1:1
     this.mindMutations++
   }
   genes[key]=!parent&&this.p.coldStart&&key==='investment'?1:value
 }
 this.preferenceSeed=(Math.imul(this.preferenceSeed,1664525)+1013904223)>>>0
 const bias=this.preferenceSeed/2147483648-1
 this.life.push({id:++this.id,gen,genes,bias,places:[],destination:null,returns:0,action:"Newborn",
   memory:{speed:0,sight:0},contexts:{},mutationCount:0,samples:0,balance:0,history:new Float64Array(301),
   since:this.tick,trial:null,ready:this.tick+30*this.p.maturity,exchanges:0,cells:[{x,y,a:this.rand()*6.283,energy,flash:0}]})
 const newborn=this.life.at(-1)
 if(this.p.evolve){
   for(const key of World.cognition)newborn.memory[key]=0
   newborn.origin=parent?.origin??this.strategy(newborn)
 }
 this.metrics?.born(this.life.at(-1),parent,this.tick,this.season)
 }
 // Hunger shifts the preferred balance toward sight and away from costly speed.
 ideal(o,key){
   const p=this.p
   const hunger=1-2*Math.min(1,o.cells[0].energy/p.split)
   const tilt=p.variation*o.bias-p.urgency*hunger
   if(World.cognition.includes(key)){
     const preference=key==='caution'? -tilt:tilt
     return Math.max(1,Math.min(5,3+preference))
   }
   return Math.max(1,Math.min(5,3+(key==='speed'?tilt:-tilt)))
 }
 // Sample the local world at offer time, before paying or changing traits.
 context(o){
   const c=o.cells[0],radius=this.p.contextRadius
   const near=f=>{
     const x=Math.abs(c.x-f.x),y=Math.abs(c.y-f.y)
     return Math.min(x,1000-x)**2+Math.min(y,700-y)**2<=radius**2
   }
   let food=0,others=0
   for(const f of this.food)if(near(f))food++
   for(const other of this.life)if(other!==o&&near(other.cells[0]))others++
   const energy=c.energy
   const bucket=(food>=2?4:0)+(others>=2?2:0)+(energy>=this.p.split/2?1:0)
   return {food,others,energy,radius,bucket,id:radius+'-'+bucket}
 }
 recall(o,key,context){
   const local=o.contexts[context.id]?.[key]??0
   const mix=this.p.contextWeight/100
   return (1-mix)*o.memory[key]+mix*local
 }
 adjustment(o,key,incoming,context=this.context(o)){
   return this.p.weight*this.recall(o,key,context)*Math.sign(incoming-o.genes[key]) || 0
 }
 mutationRandom(){
   this.mutationSeed=(Math.imul(this.mutationSeed,1664525)+1013904223)>>>0
   return this.mutationSeed/4294967296
 }
 mutateAfterSwap(o,event){
   const {speed,sight}=o.genes
   if(Math.abs(speed-sight)!==this.p.triggerGap)return
   this.matches++
   if(this.mutationRandom()>=this.p.tradeMutation/100)return
   const key=event.key==='speed'?'sight':'speed'
   const from=o.genes[key]
   const step=from===1?1:from===5?-1:this.mutationRandom()<.5?-1:1
   const mutation={tick:this.tick,id:o.id,speed,sight,key,from,to:from+step}
   o.genes[key]=mutation.to
   o.mutationCount++
   o.lastMutation=mutation
   // Two traits changed. Do not attribute this outcome to just one.
   o.trial=null
   event.mutations.push(mutation)
   this.mutationCount++
   this.mutations.unshift(mutation)
   this.mutations.length=Math.min(50,this.mutations.length)
 }
 beginTrial(o,key,incoming,context=this.context(o)){
   // Use equal windows with no intervening accepted swap. An early swap
   // cancels any unfinished observation without delaying the next offer.
   const ticks=Math.min(this.p.horizon*30,this.tick-o.since)
   o.since=this.tick
   o.trial=null
   if(ticks<30 || !this.p.learning)return
   const previous=o.history[(this.tick-ticks)%301]
   o.trial={context,key,ticks,end:this.tick+ticks,start:o.balance,
     before:(o.balance-previous)*30/ticks,delta:incoming-o.genes[key]}
 }
 observe(o,net){
   o.balance+=net
   o.history[this.tick%301]=o.balance
   const trial=o.trial
   if(!trial || this.tick<trial.end)return
   o.trial=null
   if(!this.p.learning || o.cells[0].energy<=0)return
   const {key,ticks,before,delta}=trial
   const after=(o.balance-trial.start)*30/ticks
   const signal=Math.tanh((after-before)/3)*Math.sign(delta)
   o.memory[key]+=this.p.learning*(signal-o.memory[key])
   const context=trial.context
   const local=o.contexts[context.id]??={speed:0,sight:0}
   local[key+"Count"]=(local[key+"Count"]??0)+1
   local[key]??=0
   local[key]+=this.p.learning*(signal-local[key])
   o.samples++
   this.lessons++
   o.lesson={context,local:local[key],id:o.id,key,delta,before,after,seconds:ticks/30,value:o.memory[key],tick:this.tick}
   this.recent.unshift(o.lesson)
   this.recent.length=Math.min(50,this.recent.length)
 }
 // Uncertain offers matter less as relevant experience accumulates.
 risk(o,key,context){
   const count=o.contexts[context.id]?.[key+'Count']??0
   return this.p.riskEffect*(o.genes.riskTolerance-3)/2/(1+count)
 }
 roam(o){
   const c=o.cells[0],p=this.p
   // Curiosity changes heading persistence without changing travel speed.
   const persistence=(o.genes.curiosity-3)*p.curiosityEffect/200
   const drift=(this.rand()-.5)*p.wander/100*(1-persistence)
   const social=(o.genes.sociability-3)*p.socialEffect/200
   let target=null,best=((30+8*o.genes.sight)*p.vision/100)**2
   if(social)for(const other of this.life){
     if(other===o)continue
     const v=other.cells[0]
     let dx=v.x-c.x,dy=v.y-c.y
     dx-=1000*Math.round(dx/1000)
     dy-=700*Math.round(dy/700)
     const d=dx*dx+dy*dy
     if(d>0&&d<best){
       best=d
       target=Math.atan2(dy,dx)+(social<0?Math.PI:0)
     }
   }
   o.action=persistence>0?'Exploring':persistence<0?'Searching locally':'Wandering'
   if(target===null){c.a+=drift;return}
   o.action=social>0?'Approaching a neighbour':'Avoiding a neighbour'
   const diff=Math.atan2(Math.sin(target-c.a),Math.cos(target-c.a))
   const turn=Math.max(-p.turn/100,Math.min(p.turn/100,diff))
   c.a+=drift*(1-Math.abs(social))+turn*Math.abs(social)
 }
 baseQuote(o,key,incoming){
   const ideal=this.ideal(o,key)
   const improvement=Math.abs(o.genes[key]-ideal)-Math.abs(incoming-ideal)
   return this.p.importance*improvement-this.p.fee
 }
 trade(){
   const p=this.p
   const eligible=o=>o.ready<=this.tick&&o.cells[0].energy>=p.reserve&&o.cells[0].energy>p.fee
   for(let i=0;i<this.life.length;i++){
     const a=this.life[i],u=a.cells[0]
     if(!eligible(a))continue
     for(let j=i+1;j<this.life.length;j++){
       const b=this.life[j],v=b.cells[0]
       if(!eligible(b))continue
       const dx=Math.abs(u.x-v.x),dy=Math.abs(u.y-v.y)
       if(Math.min(dx,1000-dx)**2+Math.min(dy,700-dy)**2>p.radius**2)continue
       const tradable=p.evolve&&p.mindTrade?['speed','sight',...World.cognition]:['speed','sight']
       const options=tradable.filter(key=>a.genes[key]!==b.genes[key])
       if(!options.length)continue
       this.tradeSeed=(Math.imul(this.tradeSeed,1664525)+1013904223)>>>0
       const key=options[Math.floor(this.tradeSeed/4294967296*options.length)]
       const from=a.genes[key],to=b.genes[key]
       const ctxA=this.context(a),ctxB=this.context(b)
       const riskA=this.risk(a,key,ctxA),riskB=this.risk(b,key,ctxB)
       const rawA=this.baseQuote(a,key,to),rawB=this.baseQuote(b,key,from)
       const baseA=rawA+riskA,baseB=rawB+riskB
       const adjA=this.adjustment(a,key,to,ctxA),adjB=this.adjustment(b,key,from,ctxB)
       const direction=Math.sign(to-from)*p.weight
       const general=Math.min(baseA+direction*a.memory[key],baseB-direction*b.memory[key])>p.margin
       const left=baseA+adjA,right=baseB+adjB
       const automatic=p.policy==='automatic'
       const accepted=automatic||Math.min(left,right)>p.margin
       const baseline=Math.min(baseA,baseB)>p.margin
       const changed=!automatic&&baseline!==accepted
       if(changed)this.changed++
       const contextual=!automatic&&general!==accepted
       if(contextual)this.contextChanges++
       const riskChanged=!automatic&&accepted!==(Math.min(rawA+adjA,rawB+adjB)>p.margin)
       if(riskChanged)this.riskChanges++
       const event={riskA,riskB,riskChanged,ctxA,ctxB,contextual,mutations:[],adjA,adjB,changed,tick:this.tick,a:a.id,b:b.id,key,from,to,left,right,accepted,automatic,margin:p.margin}
       this.events.unshift(event)
       this.events.length=Math.min(50,this.events.length)
       for(const partner of [a,b]){
         partner.latest=event
         partner.ready=this.tick+30*(accepted?p.delay:p.retry)
         if(accepted){
           this.metrics?.swap(partner)
           this.beginTrial(partner,key,partner===a?to:from,partner===a?ctxA:ctxB)
           partner.cells[0].energy-=p.fee
           partner.lastTrade=this.tick
           partner.exchanges++
         }
       }
       if(accepted){
         a.genes[key]=to
         b.genes[key]=from
         if(World.cognition.includes(key)){
           this.mindSwaps++
           for(const o of [a,b]){
             o.destination=null
             this.prune(o)
           }
         }else{
           this.mutateAfterSwap(a,event)
           this.mutateAfterSwap(b,event)
         }
         this.trades++
       }else this.rejected++
       break
     }
   }
 }
 // A place is a fixed coordinate of a past meal. No access to patch centres.
 offset(c,site){
   let dx=site.x-c.x,dy=site.y-c.y
   dx-=1000*Math.round(dx/1000)
   dy-=700*Math.round(dy/700)
   return {dx,dy,d2:dx*dx+dy*dy}
 }
 slots(o){
   return this.p.evolve?Math.min(this.p.sites,o.genes.capacity-1,o.genes.investment-1):this.p.sites
 }
 strategy(o){
   if(!this.slots(o))return 'reactive'
   if(!this.p.evolve)return !this.p.predict?'spatial':this.p.repeatOnly?'repeat':'predictive'
   return o.genes.sensitivity===1?'spatial':o.genes.sensitivity===2?'repeat':'predictive'
 }
 retention(o){
   return this.p.retention*(this.p.evolve?o.genes.persistence/3:1)
 }
 mindCost(o){
   if(!this.p.evolve||!this.slots(o))return 0
   const g=o.genes
   return this.p.upkeep/1000*((g.investment-1)/4+this.slots(o)*g.persistence/20+(g.sensitivity-1)/4)
 }
 minds(founders=false){
   const counts={reactive:0,spatial:0,repeat:0,predictive:0}
   for(const o of this.life)counts[founders?o.origin??this.strategy(o):this.strategy(o)]++
   return counts
 }
 prune(o){
   const sites=o.places
   while(sites.length&&(sites.length>this.slots(o)||
         this.tick-sites.at(-1).tick>=30*this.retention(o)))sites.pop()
   if(o.destination&&!sites.includes(o.destination))o.destination=null
 }
 remember(o,f){
   if(!this.slots(o))return
   // Consolidate nearby meals. Never keep a reference to a moving resource.
   const site={x:f.x,y:f.y,tick:this.tick}
   if(this.p.predict||this.p.evolve){
     const prior=o.places.find(s=>this.offset(f,s).d2<=30**2)
     const gap=prior?(this.tick-prior.tick)/30:0
     site.hits=(prior?.hits??0)+1
     site.misses=prior?.misses??0
     site.reward=((prior?.reward??0)*(site.hits-1)+this.mealValue(f.x))/site.hits
     site.interval=site.hits<=2?gap:prior.interval*.5+gap*.5
   }
   o.places=o.places.filter(s=>this.offset(f,s).d2>30**2)
   o.places.unshift(site)
   this.prune(o)
 }
 // A heuristic learned only from this cell's observations. No patch or food lookup.
 forecast(o,s){
   if(!this.p.pace||!s.hits||s.hits<2)return 0
   const p=this.p,c=o.cells[0],g=o.genes
   const age=(this.tick-s.tick)/30
   const elapsed=(this.tick-(s.checked??s.tick))/30
   const travel=Math.sqrt(this.offset(c,s).d2)/((.49+.15*g.speed)*p.pace/100)
   const ready=1-Math.exp(-(elapsed+travel/30)/Math.max(.5,s.interval))
   const confidence=(s.hits-1)/(s.hits+s.misses)*2**(-age/(p.halfLife*(p.evolve?g.investment/3:1)))
   const cost=travel*(p.basal+p.moveCost*g.speed**2+p.eyeCost*g.sight)/1000
   return s.reward*confidence*ready*(p.evolve?(g.sensitivity-2)/2:1)-cost-travel*this.mindCost(o)
 }
 chooseSite(o,range){
   const p=this.p,c=o.cells[0]
   const strategy=this.strategy(o)
   let best=null,value=p.threshold*(p.evolve?o.genes.caution/3:1)
   for(const s of o.places){
     if(this.tick-(s.checked??s.tick)<30*p.wait||this.offset(c,s).d2<=range**2)continue
     if(strategy==='spatial')return s
     if(strategy==='repeat'){if(s.hits>=2)return s;continue}
     const score=this.forecast(o,s)
     if(score>value){best=s;value=score}
   }
   return best
 }
 revisit(o){
   const c=o.cells[0],p=this.p
   if(!p.sites||!o.places.length||!p.pace||!p.turn)return false
   const range=Math.max(p.reach,(30+8*o.genes.sight)*p.vision/100)
   if(!o.destination){
     const site=this.chooseSite(o,range)
     if(!site)return false
     o.destination=site
     o.returns++
     this.returns++
   }
   const {dx,dy,d2}=this.offset(c,o.destination)
   // Called only when no meal is visible. Discard a checked, empty location.
   if(d2<=range**2){
     if(this.strategy(o)!=='spatial'){
       o.destination.misses++
       o.destination.checked=this.tick
     }else o.places.splice(o.places.indexOf(o.destination),1)
     o.destination=null
     this.emptyReturns++
     return false
   }
   const angle=Math.atan2(dy,dx)-c.a
   c.a+=Math.max(-p.turn/100,Math.min(p.turn/100,Math.atan2(Math.sin(angle),Math.cos(angle))))
   o.action='Returning to a meal site'
   this.returnTicks++
   return true
 }
 step(){
 const p=this.p
 this.tick++
 this.climate()
 this.metrics?.archive.boundary(this)
 this.credit+=this.growthRate
 while(this.credit>=30){this.grow();this.credit-=30}
 for(let i=this.life.length-1;i>=0;i--){
 let o=this.life[i],c=o.cells[0],best=Math.max(p.reach,(30+8*o.genes.sight)*p.vision/100)**2,target=-1,angle
 for(let j=0;j<this.food.length;j++){
 let f=this.food[j],dx=f.x-c.x,dy=f.y-c.y
 dx-=1000*Math.round(dx/1000);dy-=700*Math.round(dy/700)
 let d=dx*dx+dy*dy
 if(d<best){best=d;target=j;angle=Math.atan2(dy,dx)}
 }
 c.flash=Math.max(0,c.flash-.05)
 const meal=best<p.reach**2?this.mealValue(this.food[target].x):0
 if(o.places.length)this.prune(o)
 if(target>=0){
   if(o.destination&&this.offset(this.food[target],o.destination).d2<=30**2)this.signals++
   o.destination=null
 }
 if(meal){this.remember(o,this.food[target]);o.action="Feeding";this.food.splice(target,1);c.energy+=meal;this.meals++;c.flash=1}
 else if(target>=0){o.action="Seeking food";c.a+=Math.max(-p.turn/100,Math.min(p.turn/100,Math.atan2(Math.sin(angle-c.a),Math.cos(angle-c.a))))
 }else if(!this.revisit(o))this.roam(o)
 const speed=(.49+.15*o.genes.speed)*p.pace/100
 c.x=(c.x+speed*Math.cos(c.a)+1000)%1000
 c.y=(c.y+speed*Math.sin(c.a)+700)%700
 const upkeep=this.mindCost(o)
 this.mindEnergy+=upkeep
 const cost=(p.basal+p.moveCost*o.genes.speed**2+p.eyeCost*o.genes.sight)/1000+upkeep
 c.energy=Math.min(Math.max(120,p.split),c.energy-cost)
 // Gross foraging return, excluding transfers to offspring and the separately priced fee.
 this.observe(o,meal-cost)
 const divides=c.energy>=p.split&&this.life.length<250
 this.metrics?.exposure(o,best<p.reach**2,divides,c.energy<=0)
 if(divides){c.energy/=2;this.add(c.x,c.y,c.energy,o.gen+1,o);this.life.at(-1).cells[0].a=c.a+Math.PI;this.births++}
 if(c.energy<=0){this.metrics?.archive.death(o,this.tick);this.life.splice(i,1);this.deaths++}
 }
 if(this.exchangeEnabled&&this.tick%3===0)this.trade()
 if(this.life.length<this.minimum){this.minimum=this.life.length;this.minimumTick=this.tick}
 if(this.tick%30===0){this.lastGrowth=this.grown;this.grown=0;this.metrics?.record(this)}
 }
}
if(typeof module!=='undefined')module.exports=World
