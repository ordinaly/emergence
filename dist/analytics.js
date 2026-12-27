const traitNames=['Speed','Sight','Curiosity','Sociability','Risk tolerance','Capacity','Persistence','Sensitivity','Caution','Investment']
const palette=['#8cf1c0','#ffc06c','#c2a1ff','#78cbfa','#ff8fae']
let lastSample
function refreshTraits(){
 for(const id of ['genePick','factor']){
  const previous=$(id).value
  $(id).replaceChildren()
  w.metrics.keys.forEach((k,i)=>$(id).add(new Option(traitNames[i],k)))
  $(id).value=w.metrics.keys.includes(previous)?previous:'curiosity'
 }
}
const legend=(labels,colors=palette)=>'<div class="legend">'+labels.map((v,i)=>
  '<span><i style="background:'+colors[i]+'"></i>'+v+'</span>').join('')+'</div>'
function lines(id,rows,keys,labels){
  const last=rows.at(-1)
  const peak=Math.max(1,...rows.flatMap(r=>keys.map(k=>r[k])))
  const step=10**Math.floor(Math.log10(peak))
  const max=Math.ceil(peak/step)*step
  const x=i=>44+470*i/Math.max(1,rows.length-1)
  const y=n=>166-148*n/max
  const fmt=n=>Number(n.toFixed(2))
  const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
  let svg='<svg role="img" aria-label="'+labels.join(' and ')+' over time" viewBox="0 0 536 206" font-family="monospace" font-size="13" fill="#a9bdb9">'
  // Orange bands share a time axis on all plots.
  for(let i=0;i<rows.length;i++){
    if(!rows[i].drought)continue
    const end=i
    while(i+1<rows.length&&rows[i+1].drought)i++
    svg+='<rect x="'+x(end)+'" y="18" width="'+Math.max(1,x(Math.min(rows.length-1,i+1))-x(end))+'" height="148" fill="#ef8b452a"/>'
  }
  for(let j=0;j<=4;j++){
    const v=max*j/4
    svg+='<path stroke="#283c40" d="M44 '+y(v)+'h470"/><text text-anchor="end" x="38" y="'+(y(v)+4)+'">'+fmt(v)+'</text>'
  }
  const marks=Math.min(4,rows.length-1)
  for(let j=0;j<=marks;j++){
    const i=Math.round((rows.length-1)*j/(marks||1))
    svg+='<text x="'+x(i)+'" y="192" text-anchor="middle">'+time(rows[i].seconds)+'</text>'
  }
  keys.forEach((key,k)=>{
    const pts=rows.map((r,i)=>x(i).toFixed(1)+','+y(r[key]).toFixed(1)).join(' ')
    svg+='<polyline fill="none" stroke="'+palette[k]+'" stroke-width="2.6" points="'+pts+'"/><circle r="4" fill="'+palette[k]+'" cx="'+x(rows.length-1)+'" cy="'+y(last[key])+'"/>'
  })
  $(id).innerHTML=legend(labels.map((s,i)=>s+' · '+fmt(last[keys[i]])))+svg+'</svg>'
}
function renderAnalytics(){
  const m=w.metrics
  lastSample=m.rows.at(-1)
  const rows=m.rows.slice(-Number($('rangeSec').value)-1),r=lastSample
  $('stamp').textContent=(paused?'Paused':'Live')+' · Seed '+config.seed+' · '+r.seconds+' s'
  if(!$('lineages').hidden)return renderFamilies(m.archive,rows,r)
  $('numbers').innerHTML=['Living cells','Births','Deaths','Swaps'].map((v,i)=>
    '<div><small>'+v+'</small><b style="color:'+palette[i]+'">'+[r.alive,r.births,r.deaths,r.trades][i]+'</b></div>').join('')
  const [keys,labels]=[
    [['alive','food'],['Cells','Food']],
    [['births','deaths'],['Births','Deaths']],
    [['trades','declined'],['Swaps','Refusals']],
    [['memoryChanges','contextChanges','riskChanges'],['Memory','Context','Risk']],
    [['returns','emptyReturns','signals'],['Started','Empty','Food nearby']],
    [World.strategies,['Reactive','Spatial','Repeat','Predictive']],
    [World.strategies.map(k=>k+'Origin'),['Reactive','Spatial','Repeat','Predictive']]
  ][$('series').selectedIndex]
  lines('eco',rows,keys,labels)
  $('ecoNote').textContent=$('series').selectedIndex===6?(config.evolve?'Living descendants and founders grouped by the original founder’s strategy, even after mutation or trade.':'Enable evolving cognition to compare founder strategies.'):$('series').selectedIndex===5?'Living cells by current strategy. Cognitive swaps '+r.mindSwaps+' · inherited level changes '+r.mindMutations+' · upkeep '+r.mindEnergy.toFixed(1)+' energy.':$('series').selectedIndex===4?'Food nearby counts routes interrupted by sight of food within 30 units of the target. The cell may never eat it. Other routes can expire or end early.':$('series').selectedIndex===0?`Run low · ${r.minimum} cells at ${r.minimumSeconds.toFixed(1)} s. Food counts available pieces.`:$('series').selectedIndex===3?'Cumulative decisions changed vs no memory, general memory only or neutral risk. Counts can overlap.':'Cumulative counts since the last restart.'
  lines('supply',rows,['target','grown'],['Target / s','Grown / s'])
  $('weatherNote').textContent=r.season+' · '+(r.volatile?'Volatile':'Calm')+' · '+r.droughts+' droughts · '+r.lostFood+' food removed. Orange bands show droughts. Growth counts new natural food in the preceding second.'
  const regional=$('regional').selectedIndex?'Food':'Cells'
  lines('regions',rows,['west'+regional,'east'+regional],['West','East'])
  $('regionNote').textContent='Energy per meal · West '+w.mealValue(0).toFixed(1)+' · East '+w.mealValue(999).toFixed(1)+'. '+(config.dynamic?config.contrast+'% of new eastern food attempts shift west.':'Stable mode has no regional preference.')
  lines('clusters',rows,['pairs','expected'],['Nearby pairs','Random expectation'])
  $('groupNote').textContent=r.groups+' groups · largest group '+r.largest+' cells. Cells within 35 units link into groups. The comparison assumes independent uniform positions. Food patches and recent divisions can also cause clustering.'
  lines('diversity',rows,['profiles','alive'],['Distinct profiles','Cells'])
  $('divNote').textContent='Each profile is one combination of curiosity, sociability and risk tolerance. '+r.profiles+' of 125 possible combinations are present. A profile can be shared by many cells.'
  const current=$('distribution').selectedIndex===0
  const counts=current?census(w).genes:bins()
  if(!current)for(const hist of m.births.values())for(const key of m.keys)hist[key].forEach((n,i)=>counts[key][i]+=n)
  const total=counts.speed.reduce((a,b)=>a+b,0)
  $('heat').innerHTML='<table><tr><th>Level</th>'+[1,2,3,4,5].map(n=>'<th>'+n+'</th>').join('')+'</tr>'+
    m.keys.map((key,i)=>'<tr><th>'+traitNames[i]+'</th>'+counts[key].map(n=>
      '<td title="'+n+' of '+total+'" style="background:rgba(100,236,182,'+(0.04+.65*n/(total||1))+')">'+(total?Math.round(100*n/total)+'%':'—')+'</td>').join('')+'</tr>').join('')+'</table>'
  $('heatNote').textContent='n = '+total+' · '+(current?'Current levels include swaps and mutations.':'Initial levels of every cell, including founders and additions.')+' Each row shows a percentage distribution, rounded.'
  const gene=$('genePick').value
  const scroll=$('generations').scrollTop
  $('generations').innerHTML=legend([1,2,3,4,5].map(n=>'L'+n))+
    [...m.births].sort((a,b)=>b[0]-a[0]).map(([gen,hist])=>{
      const n=hist[gene].reduce((a,b)=>a+b,0)
      return '<div class="band">G'+gen+'<div>'+hist[gene].map((count,i)=>
        '<span title="Level '+(i+1)+' · '+count+' of '+n+'" style="background:'+palette[i]+';width:'+100*count/n+'%"></span>').join('')+'</div>n='+n+'</div>'
    }).join('')+(m.births.size?'':'<p>Waiting for the first cell.</p>')
  $('generations').scrollTop=scroll
  const key=$('factor').value,metric=$('outcome').value
  const rates=m.rate(key,metric),peak=Math.max(.001,...rates)
  $('rates').innerHTML=rates.map((rate,i)=>{
    const group=m.outcomes[key][i]
    return '<div class="rateRow" title="'+group[metric]+' events over '+(group.ticks/30).toFixed(2)+' cell-seconds">L'+(i+1)+'<div><span style="width:'+100*rate/peak+'%"></span></div>'+(rate===null?'—':rate.toFixed(2))+'<em>'+(group.ticks/1800).toFixed(2)+' min</em></div>'
  }).join('')
}
$('viewStats').onclick=()=>{
  const open=$('analytics').hidden
  $('analytics').hidden=!open
  document.querySelector('main').hidden=open
  $('viewStats').textContent=open?'← Simulation':'Analytics'
  if(open){if(w.tick%30===0)w.metrics.record(w);renderAnalytics()}
}
for(const select of document.querySelectorAll('#analytics select'))select.onchange=renderAnalytics
$('pause').addEventListener('click',()=>{if(!$('analytics').hidden)renderAnalytics()})
$('exportData').onclick=()=>downloadTable('samples',w.metrics.csv())
function downloadTable(name,data){
  const blob=new Blob([data],{type:'text/csv'})
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download='emergence-'+name+'-seed-'+config.seed+'-'+w.tick+'.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
