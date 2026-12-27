class World {
 constructor(seed=47,count=18){
 this.seed=seed; this.food=[]; this.life=[]; this.tick=this.births=this.deaths=this.id=this.meals=0; this.rate=5;this.credit=0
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
 add(x=this.rand()*1000,y=this.rand()*700,energy=62,gen=1){
 if(this.life.length>=250)return
 this.life.push({id:++this.id,gen,cells:[{x,y,a:this.rand()*6.283,energy,flash:0}]})
 }
 step(){
 this.tick++
 this.credit+=this.rate
 while(this.credit>=30){this.grow();this.credit-=30}
 for(let i=this.life.length-1;i>=0;i--){
 let o=this.life[i],c=o.cells[0],best=54**2,target=-1,angle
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
 c.x=(c.x+.94*Math.cos(c.a)+1000)%1000
 c.y=(c.y+.94*Math.sin(c.a)+700)%700
 c.energy=Math.min(120,c.energy-.1)
 if(c.energy>=112&&this.life.length<250){c.energy/=2;this.add(c.x,c.y,c.energy,o.gen+1);this.life.at(-1).cells[0].a=c.a+Math.PI;this.births++}
 if(c.energy<=0){this.life.splice(i,1);this.deaths++}
 }
 }
}
if(typeof module!=='undefined')module.exports=World
