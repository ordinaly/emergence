class World {
 static defaults = {
   horizon:3,learning:0.5,weight:5,
   seed:47,count:18,food:210,patches:13,cluster:58,rate:5,meal:16,reach:11,
   energy:62,split:112,mutation:10,basal:55,moveCost:3,eyeCost:6,
   pace:100,vision:100,turn:19,wander:34,
   radius:35,fee:2,reserve:12,delay:8,maturity:3,retry:3,
   variation:1.7,urgency:1.4,importance:4,margin:0,policy:'mutual'
 }
 constructor(seed=47,count=18,settings={}){
 this.p={...World.defaults,...settings,seed,count}
 this.rejected=0
 this.preferenceSeed=seed^0x6315
 this.seed=seed; this.food=[]; this.life=[]; this.tick=this.births=this.deaths=this.id=this.meals=0; this.rate=this.p.rate;this.credit=0
 this.tradeSeed=seed
 this.exchangeEnabled=true
 this.trades=0
 this.events=[]
 this.lessons=0
 this.changed=0
 this.recent=[]
 this.patches=Array.from({length:this.p.patches},()=>[this.rand()*1000,this.rand()*700])
 for(let i=0;i<this.p.food;i++)this.grow()
 for(let i=0;i<count;i++)this.add()
 }
 rand(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
 grow(x,y){
 if(this.food.length>=550)return
 if(x==null){let [a,b]=this.patches[Math.floor(this.rand()*this.p.patches)]
 if(this.rand()<this.p.cluster/100){x=a+(this.rand()+this.rand()-1)*100;y=b+(this.rand()+this.rand()-1)*90}
 else{x=this.rand()*1000;y=this.rand()*700}}
 this.food.push({x:(x+1000)%1000,y:(y+700)%700,r:1.8+this.rand()*2})
 }
 add(x=this.rand()*1000,y=this.rand()*700,energy=this.p.energy,gen=1,parent=null){
 if(this.life.length>=250)return
 const gene=value=>parent
   ? Math.max(1,Math.min(5,value+(this.rand()<this.p.mutation/100?(this.rand()<.5?-1:1):0)))
   : 1+Math.floor(this.rand()*5)
 const genes={speed:gene(parent?.genes.speed),sight:gene(parent?.genes.sight)}
 this.preferenceSeed=(Math.imul(this.preferenceSeed,1664525)+1013904223)>>>0
 const bias=this.preferenceSeed/2147483648-1
 this.life.push({id:++this.id,gen,genes,bias,
   memory:{speed:0,sight:0},samples:0,balance:0,history:new Float64Array(301),
   since:this.tick,trial:null,ready:this.tick+30*this.p.maturity,exchanges:0,cells:[{x,y,a:this.rand()*6.283,energy,flash:0}]})
 }
 // Hunger shifts the preferred balance toward sight and away from costly speed.
 ideal(o,key){
   const p=this.p
   const hunger=1-2*Math.min(1,o.cells[0].energy/p.split)
   const tilt=p.variation*o.bias-p.urgency*hunger
   return Math.max(1,Math.min(5,3+(key==='speed'?tilt:-tilt)))
 }
 // A signed estimate for each trait. A beneficial decrease favours smaller values.
 adjustment(o,key,incoming){
   return this.p.weight*o.memory[key]*Math.sign(incoming-o.genes[key]) || 0
 }
 beginTrial(o,key,incoming){
   // Use equal windows with no intervening accepted swap. An early swap
   // cancels any unfinished observation without delaying the next offer.
   const ticks=Math.min(this.p.horizon*30,this.tick-o.since)
   o.since=this.tick
   o.trial=null
   if(ticks<30 || !this.p.learning)return
   const previous=o.history[(this.tick-ticks)%301]
   o.trial={key,ticks,end:this.tick+ticks,start:o.balance,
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
   o.samples++
   this.lessons++
   o.lesson={id:o.id,key,delta,before,after,seconds:ticks/30,value:o.memory[key],tick:this.tick}
   this.recent.unshift(o.lesson)
   this.recent.length=Math.min(50,this.recent.length)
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
       const options=['speed','sight'].filter(key=>a.genes[key]!==b.genes[key])
       if(!options.length)continue
       this.tradeSeed=(Math.imul(this.tradeSeed,1664525)+1013904223)>>>0
       const key=options[Math.floor(this.tradeSeed/4294967296*options.length)]
       const from=a.genes[key],to=b.genes[key]
       const baseA=this.baseQuote(a,key,to),baseB=this.baseQuote(b,key,from)
       const adjA=this.adjustment(a,key,to),adjB=this.adjustment(b,key,from)
       const left=baseA+adjA,right=baseB+adjB
       const automatic=p.policy==='automatic'
       const accepted=automatic||Math.min(left,right)>p.margin
       const baseline=Math.min(baseA,baseB)>p.margin
       const changed=!automatic&&baseline!==accepted
       if(changed)this.changed++
       const event={adjA,adjB,changed,tick:this.tick,a:a.id,b:b.id,key,from,to,left,right,accepted,automatic,margin:p.margin}
       this.events.unshift(event)
       this.events.length=Math.min(50,this.events.length)
       for(const partner of [a,b]){
         partner.latest=event
         partner.ready=this.tick+30*(accepted?p.delay:p.retry)
         if(accepted){
           this.beginTrial(partner,key,partner===a?to:from)
           partner.cells[0].energy-=p.fee
           partner.lastTrade=this.tick
           partner.exchanges++
         }
       }
       if(accepted){
         a.genes[key]=to
         b.genes[key]=from
         this.trades++
       }else this.rejected++
       break
     }
   }
 }
 step(){
 const p=this.p
 this.tick++
 this.credit+=this.rate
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
 if(best<p.reach**2){this.food.splice(target,1);c.energy+=p.meal;this.meals++;c.flash=1}
 else if(target>=0)c.a+=Math.max(-p.turn/100,Math.min(p.turn/100,Math.atan2(Math.sin(angle-c.a),Math.cos(angle-c.a))))
 else c.a+=(this.rand()-.5)*p.wander/100
 const speed=(.49+.15*o.genes.speed)*p.pace/100
 c.x=(c.x+speed*Math.cos(c.a)+1000)%1000
 c.y=(c.y+speed*Math.sin(c.a)+700)%700
 const cost=(p.basal+p.moveCost*o.genes.speed**2+p.eyeCost*o.genes.sight)/1000
 c.energy=Math.min(Math.max(120,p.split),c.energy-cost)
 // Gross foraging return, excluding transfers to offspring and the separately priced fee.
 this.observe(o,(best<p.reach**2?p.meal:0)-cost)
 if(c.energy>=p.split&&this.life.length<250){c.energy/=2;this.add(c.x,c.y,c.energy,o.gen+1,o);this.life.at(-1).cells[0].a=c.a+Math.PI;this.births++}
 if(c.energy<=0){this.life.splice(i,1);this.deaths++}
 }
 if(this.exchangeEnabled&&this.tick%3===0)this.trade()
 }
}
if(typeof module!=='undefined')module.exports=World
