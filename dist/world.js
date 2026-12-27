class World {
 constructor(seed=47,count=18){
 this.seed=seed; this.food=[]; this.life=[]; this.tick=this.births=this.deaths=this.id=this.meals=0; this.rate=5;this.credit=0
 this.tradeSeed=seed
 this.exchangeEnabled=true
 this.trades=0
 this.events=[]
 this.patches=Array.from({length:13},()=>[this.rand()*1000,this.rand()*700])
 for(let i=0;i<210;i++)this.grow()
 for(let i=0;i<count;i++)this.add()
 }
 rand(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
 grow(x,y){
 if(this.food.length>=550)return
 if(x==null){let [a,b]=this.patches[Math.floor(this.rand()*13)]
 if(this.rand()<.58){x=a+(this.rand()+this.rand()-1)*100;y=b+(this.rand()+this.rand()-1)*90}
 else{x=this.rand()*1000;y=this.rand()*700}}
 this.food.push({x:(x+1000)%1000,y:(y+700)%700,r:1.8+this.rand()*2})
 }
 add(x=this.rand()*1000,y=this.rand()*700,energy=62,gen=1,parent=null){
 if(this.life.length>=250)return
 const gene=value=>parent
   ? Math.max(1,Math.min(5,value+(this.rand()<.1?(this.rand()<.5?-1:1):0)))
   : 1+Math.floor(this.rand()*5)
 const genes={speed:gene(parent?.genes.speed),sight:gene(parent?.genes.sight)}
 this.life.push({id:++this.id,gen,genes,ready:this.tick+90,exchanges:0,cells:[{x,y,a:this.rand()*6.283,energy,flash:0}]})
 }
 // Each encounter swaps one distinct trait. The pair keeps both values in circulation.
 trade(){
   for(let i=0;i<this.life.length;i++){
     const a=this.life[i],u=a.cells[0]
     if(a.ready>this.tick||u.energy<12)continue
     for(let j=i+1;j<this.life.length;j++){
       const b=this.life[j],v=b.cells[0]
       if(b.ready>this.tick||v.energy<12)continue
       const dx=Math.abs(u.x-v.x),dy=Math.abs(u.y-v.y)
       if(Math.min(dx,1000-dx)**2+Math.min(dy,700-dy)**2>35**2)continue
       const options=['speed','sight'].filter(key=>a.genes[key]!==b.genes[key])
       if(!options.length)continue
       this.tradeSeed=(Math.imul(this.tradeSeed,1664525)+1013904223)>>>0
       const key=options[Math.floor(this.tradeSeed/4294967296*options.length)]
       const from=a.genes[key],to=b.genes[key]
       a.genes[key]=to
       b.genes[key]=from
       for(const partner of [a,b]){
         partner.cells[0].energy-=2
         partner.ready=this.tick+240
         partner.exchanges++
       }
       this.trades++
       this.events.unshift({tick:this.tick,a:a.id,b:b.id,key,from,to})
       this.events.length=Math.min(8,this.events.length)
       break
     }
   }
 }
 step(){
 this.tick++
 this.credit+=this.rate
 while(this.credit>=30){this.grow();this.credit-=30}
 for(let i=this.life.length-1;i>=0;i--){
 let o=this.life[i],c=o.cells[0],best=(30+8*o.genes.sight)**2,target=-1,angle
 for(let j=0;j<this.food.length;j++){
 let f=this.food[j],dx=f.x-c.x,dy=f.y-c.y
 dx-=1000*Math.round(dx/1000);dy-=700*Math.round(dy/700)
 let d=dx*dx+dy*dy
 if(d<best){best=d;target=j;angle=Math.atan2(dy,dx)}
 }
 c.flash=Math.max(0,c.flash-.05)
 if(best<115){this.food.splice(target,1);c.energy+=16;this.meals++;c.flash=1}
 else if(target>=0)c.a+=Math.max(-.19,Math.min(.19,Math.atan2(Math.sin(angle-c.a),Math.cos(angle-c.a))))
 else c.a+=(this.rand()-.5)*.34
 const speed=.49+.15*o.genes.speed
 c.x=(c.x+speed*Math.cos(c.a)+1000)%1000
 c.y=(c.y+speed*Math.sin(c.a)+700)%700
 c.energy=Math.min(120,c.energy-(.055+.003*o.genes.speed**2+.006*o.genes.sight))
 if(c.energy>=112&&this.life.length<250){c.energy/=2;this.add(c.x,c.y,c.energy,o.gen+1,o);this.life.at(-1).cells[0].a=c.a+Math.PI;this.births++}
 if(c.energy<=0){this.life.splice(i,1);this.deaths++}
 }
 if(this.exchangeEnabled&&this.tick%3===0)this.trade()
 }
}
if(typeof module!=='undefined')module.exports=World
