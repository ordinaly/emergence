const $=id=>document.getElementById(id),canvas=$('pond'),ctx=canvas.getContext('2d'),g=$('graph').getContext('2d')
ctx.scale(1.8,1.8)
let w,selected,historyData,paused=false,mode=0,acc=0,last=performance.now()
let config={...World.defaults,dynamic:true,sites:3,predict:1,evolve:1}
function start(n){
 w=new World(config.seed,n,config)
 w.metrics=new Metrics(w)
 refreshTraits()
 w.exchangeEnabled=$('exchange').checked
 selected=null;historyData=[[n,config.food]];acc=0
 $('rate').value=config.rate;$('rate').oninput()
 $('policy').value=config.policy
 choose(n?0:2)
 if(!$("analytics").hidden)renderAnalytics()
}
$('rate').oninput=()=>{$('rateText').textContent=(config.rate=w.rate=w.p.rate=+$('rate').value)+' / s'}
$('exchange').onchange=()=>{w.exchangeEnabled=$('exchange').checked}
$('policy').onchange=()=>{config.policy=w.p.policy=$('policy').value}
$('reset').onclick=()=>start(config.count)
$('clear').onclick=()=>start(0)
$('batch').onclick=()=>{for(let i=0;i<5;i++)w.add();choose(0)}
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'▶　Play':'Ⅱ　Pause';$('status').textContent=paused?'Ⅱ Paused':'● Live'}
const buttons=[...document.querySelectorAll('.tools button')]
function choose(i){mode=i;buttons.forEach((b,k)=>b.classList.toggle('active',k===i));$('hint').textContent=['Select a cell to see its traits and current behaviour.','Tap the water to scatter food. Maximum 550 pieces.','Tap the water to place a cell. Maximum 250 organisms.'][i]}
buttons.forEach((b,i)=>b.onclick=()=>choose(i))
canvas.onpointerdown=e=>{
 let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*1000/r.width,y=(e.clientY-r.top)*700/r.height
 if(mode===1){for(let j=0;j<12;j++)w.grow(x+(w.rand()-.5)*65,y+(w.rand()-.5)*65)}
 else if(mode===2)w.add(x,y)
 else{selected=null;let min=Math.max(28,18000/r.width)
 for(let o of w.life){let c=o.cells[0],d=Math.hypot(c.x-x,c.y-y);if(d<min){min=d;selected=o}}}
}
function dot(x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=color;ctx.fill()}
function glow(x,y,r,color){let a=ctx.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,color);a.addColorStop(1,'transparent');dot(x,y,r,a)}
function drawClimate(){
 const d=w.drought
 $('weather').textContent=config.dynamic?
   w.season+' · '+(w.volatile?'Volatile':'Calm')+' · '+w.growthRate.toFixed(1)+' food/s target'+
   '\nWest '+w.mealValue(0).toFixed(1)+' · East '+w.mealValue(999).toFixed(1)+' energy/meal'+
   (d?'\nDrought · '+Math.ceil((d.end-w.tick)/30)+'s remaining':config.droughtEvery&&config.droughtLength?'\nNext drought in '+Math.ceil(config.droughtEvery-(w.tick/30)%config.droughtEvery)+'s':''):
   'Stable · '+w.rate+' food/s target'
 if(!config.dynamic)return
 ctx.save()
 if(config.contrast){
   ctx.fillStyle='#59ceb80b';ctx.fillRect(0,0,500,700)
   ctx.fillStyle='#8794ff10';ctx.fillRect(500,0,500,700)
   ctx.setLineDash([5,8]);ctx.strokeStyle='#adcce83d';ctx.beginPath();ctx.moveTo(500,0);ctx.lineTo(500,700);ctx.stroke()
   ctx.setLineDash([]);ctx.font='15px system-ui';ctx.fillStyle='#b8decf'
   ctx.fillText('WEST  ·  Smaller meals',18,29);ctx.fillText('EAST  ·  Richer meals',815,29)
 }
 for(const [x,y] of w.patches){
   if(!config.cluster)break
   glow(x,y,85,'#6ef5b820')
   ctx.strokeStyle='#94ffcf55';ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.stroke()
 }
 if(d)for(const x of [d.x-1000,d.x,d.x+1000])for(const y of [d.y-700,d.y,d.y+700]){
   dot(x,y,d.r,'#f0804933')
   ctx.strokeStyle='#ffa26d99';ctx.stroke()
 }
 ctx.restore()
}
function drawSites(o){
 const c=o.cells[0]
 ctx.save()
 for(const [index,s] of o.places.entries()){
   const active=o.destination===s
   ctx.strokeStyle=active?'#fff':'#86d6ff'
   ctx.fillStyle=ctx.strokeStyle
   ctx.lineWidth=active?2.5:1.5
   ctx.beginPath()
   ctx.arc(s.x,s.y,13,0,Math.PI*2)
   ctx.stroke()
   ctx.font='bold 14px monospace'
   ctx.fillText(index+1,s.x+14,s.y-10)
   if(!active)continue
   const {dx,dy}=w.offset(c,s)
   ctx.setLineDash([5,5])
   ctx.beginPath()
   ctx.moveTo(c.x,c.y);ctx.lineTo(c.x+dx,c.y+dy)
   ctx.moveTo(s.x,s.y);ctx.lineTo(s.x-dx,s.y-dy)
   ctx.stroke()
   ctx.setLineDash([])
 }
 ctx.restore()
}
function draw(){
 ctx.clearRect(0,0,1000,700)
 drawClimate()
 let t=w.tick/30
 for(let i=0;i<1100;i++)dot((i*323.94+5*Math.sin(i+t*.4))%1000,(i*i*13.56+5*Math.cos(i+t*.4))%700,.35+i%4*.21,'#acf3df35')
 for(let f of w.food){
 const size=config.dynamic&&config.contrast?f.r*(f.x<500?.84:1.25):f.r
 glow(f.x,f.y,14,'#49fb9866');dot(f.x,f.y,size,'#5adfa1');dot(f.x-.6,f.y-.8,size*.54,'#b3ffcb')
 }
 for(let o of w.life){
 let c=o.cells[0],k=.8+c.energy/290
 ctx.save();ctx.translate(c.x,c.y)
 if(selected===o){ctx.strokeStyle='#fff';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(0,0,24,0,7);ctx.stroke()}
 if(w.tick-o.lastTrade<45){
   const progress=(w.tick-o.lastTrade)/45
   const mutated=o.lastMutation?.tick===o.lastTrade
   ctx.strokeStyle=(mutated?'rgba(255,104,161,':'rgba(209,160,255,')+(1-progress)+')'
   ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,17+progress*20,0,7);ctx.stroke()
 }
 ctx.rotate(c.a);ctx.scale(k,k)
 glow(0,0,27+c.flash*17,'#ffaf3855')
 let s=Math.sin(t*10+o.id)*6
 ctx.beginPath();ctx.moveTo(-9,0);ctx.bezierCurveTo(-18,s,-22,-s,-32,s*.5);ctx.lineWidth=1.6;ctx.strokeStyle='#ffcb79bb';ctx.stroke()
 ctx.beginPath();ctx.ellipse(0,0,13,9,0,0,7);ctx.fillStyle=c.flash?'#fff2aa':'#ffab4666';ctx.fill();ctx.strokeStyle='#ffd28b';ctx.stroke()
 dot(3,-.5,5,config.evolve?palette[World.strategies.indexOf(w.strategy(o))]:'#ffab46');dot(4,-1.5,2.6,'#ffe4a1');dot(-5,2,2,'#ffc068');dot(-3,-4,1,'#ffdc87');ctx.restore()
 }
 if(selected&&w.life.includes(selected))drawSites(selected)
 if(config.evolve){
   const counts=w.minds()
   $('placesStatus').innerHTML=World.strategies.map((k,i)=>'<span style="color:'+palette[i]+'">● '+k+' '+counts[k]+'</span>').join(' · ')+'<br>Upkeep '+w.mindEnergy.toFixed(1)+' energy · '+w.mindSwaps+' cognitive swaps'
 }else $('placesStatus').textContent=config.sites?(config.predict?'C2 Predictive':'C1 Spatial')+' · '+w.returns+' routes · '+w.signals+' food sightings · '+w.emptyReturns+' empty checks':'C0 Reactive'
 for(let key of ['births','deaths'])$(key).textContent=w[key]
 $('pop').textContent=w.life.length;$('food').textContent=w.food.length
 $('clock').textContent='Seed '+config.seed+' · '+Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
 $('trades').textContent=w.trades+' ✓  '+w.rejected+' ×'
 $('ledger').textContent=w.events.length?describe(w.events[0]):w.exchangeEnabled?'Waiting for a trading pair…':'Exchange off'
 $('learningStats').textContent=w.lessons+' observations · '+w.changed+' decisions changed by memory · '+w.contextChanges+' changed vs general memory · '+w.riskChanges+' changed by risk tolerance'
 $('mutations').textContent='Trade mutations · '+w.mutationCount+' / '+w.matches+' matches'
 $('trace').hidden=!selected
 $('subject').textContent=selected?'Organism #'+selected.id:'Cell behaviour'
 const o=selected
 $('detail').textContent=o?(w.life.includes(o)?
   `Family #${w.metrics.archive.records.get(o.id).root} · Gen ${o.gen} · ${o.exchanges} trades · Energy ${o.cells[0].energy.toFixed(1)}
${o.action}
${config.evolve?`${w.strategy(o)} · founder ${o.origin}
Capacity ${o.genes.capacity} · Persistence ${o.genes.persistence}
Sensitivity ${o.genes.sensitivity} · Caution ${o.genes.caution} · Investment ${o.genes.investment}
Upkeep ${(w.mindCost(o)*30).toFixed(2)}/s · retention ${w.retention(o).toFixed(1)}s
`:''}Sites ${o.places.length}/${w.slots(o)} · ${o.returns} return attempts
${o.places.map((s,i)=>'#'+(i+1)+' · '+((w.tick-s.tick)/30).toFixed(1)+'s ago'+(config.predict||config.evolve?' · '+s.hits+' meals · '+s.misses+' empty'+(w.strategy(o)==='predictive'?(s.hits>1?' · '+w.forecast(o,s).toFixed(1)+' net energy':' · learning'):''):'')+(o.destination===s?' · target':'')).join('\n')}
Curiosity ${o.genes.curiosity}/5 · Sociability ${o.genes.sociability}/5
Risk tolerance ${o.genes.riskTolerance}/5
Speed ${o.genes.speed} · Ideal ${w.ideal(o,'speed').toFixed(2)}
Sight ${o.genes.sight} · Ideal ${w.ideal(o,'sight').toFixed(2)}
${contextText(w.context(o))}
General · Speed ${signed(o.memory.speed)} · Sight ${signed(o.memory.sight)}
Blended · Speed ${signed(w.recall(o,'speed',w.context(o)))} · Sight ${signed(w.recall(o,'sight',w.context(o)))}
${o.mutationCount} trade mutations
${o.trial?'Observing '+o.trial.key+' · '+((o.trial.end-w.tick)/30).toFixed(1)+'s left':o.lesson?lessonText(o.lesson):'No experience yet'}
${o.latest?describe(o.latest):'No offers yet'}`:'Died of starvation.'):
   `${config.dynamic?'Green rings mark patch centres. Orange marks drought.':'Meals add '+config.meal+' energy.'} Cells divide at ${config.split}. Inspect a cell to see remembered sites in blue and its return route in white. Purple rings mark swaps. Pink rings mark mutations.`
 let data=historyData.concat([[w.life.length,w.food.length]]),max=Math.ceil(Math.max(1,...data.flat())/25)*25
 $('scale').textContent='0 – '+max
 g.clearRect(0,0,540,150);g.fillStyle='#263639';for(let i of [4,75,146])g.fillRect(0,i,540,2)
 for(let j of [1,0]){g.beginPath();g.lineWidth=4;g.strokeStyle=j?'#8cf1c0':'#ffc06c';data.forEach((p,i)=>g.lineTo(540-(data.length-1-i)*540/61,146-142*p[j]/max));g.stroke()}
}
function frame(now){
 if(!$("laboratory").hidden){last=now;requestAnimationFrame(frame);return}
 if(!paused&&!$('settings').open&&!$('log').open)acc+=Math.min(now-last,200)*.03*parseFloat($('speed').value)
 last=now
 while(acc>=1){w.step();acc--;if(w.tick%30===0){historyData.push([w.life.length,w.food.length]);if(historyData.length>61)historyData.shift()}}
 if($("analytics").hidden)draw()
 else if(lastSample!==w.metrics.rows.at(-1))renderAnalytics()
 requestAnimationFrame(frame)
}

