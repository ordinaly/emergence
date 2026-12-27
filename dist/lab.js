(()=>{
const engine=trialEngine(World)
const bankKey='emergence.v1.population'
const designs={
 complexity:['Reactive','Evolving','Same genes and food. A disables memory slots. B allows evolving cognition. Equal, stationary sources with no drought or regional contrast. Level 1 starts all cells reactive.'],
 sensitivity:['Original','Shifted','Same evolving population and stationary food sources. Only the first cell moves slightly east at time zero. Counts are compared every second.'],
 upkeep:['Free','Paid','Mixed populations with the same starting genes. B pays cognitive upkeep from Parameters → Cognition. Mutation and trading follow settings. Shares count all living cells at every tick, grouped by current or original founder strategy. Older five-trait populations receive seeded cognitive levels.'],
 prediction:['C0 Reactive','C2 Predictive','Dynamic worlds. C2 returns only to repeated meal sites with a forecast above the energy threshold. Uses Spatial settings or 3 slots if disabled.'],
 forecast:['C1 Spatial','C2 Predictive','Dynamic worlds with the same memory capacity (3 if disabled). C1 returns by recency. C2 weighs past meals, empty checks and travel cost.'],
 repeat:['C0 Reactive','Repeat','Dynamic worlds. Repeat revisits the most recent eligible site with two or more meals, without scoring travel or reward. Uses 3 slots if disabled.'],
 selective:['Repeat','C2 Predictive','Both require two meals nearby and remember empty checks. Only C2 ranks trips by expected net energy. Uses 3 slots if disabled.'],
 spatial:['Reactive','Spatial','Dynamic worlds with identical trade settings. B remembers meal locations. Capacity comes from Parameters → Spatial (3 sites if disabled).'],
 climate:['Stable','Dynamic','Same founders and starting food. Only the climate mode differs.'],
 learning:['Fixed','Contextual','Dynamic worlds. A skips trade learning. B uses 75% contextual recall and experience-adjusted risk. Both still respond to hunger.'],
 general:['General','Contextual','Dynamic worlds. Both learn and adjust risk. A uses general recall only. B gives 75% weight to matching contexts.'],
 memory:['No score','Memory','Both record experience and adjust risk. Only B adds the memory score to offers.'],
 exchange:['No swaps','Swaps','A blocks all trades. B uses the current trading policy.'],
 transplant:['Fresh','Transplant','Fresh and donor genes are tested at equal population size in the same environment.']
}
const measures={reactive:'Reactive at end',spatial:'Spatial at end',repeat:'Repeat at end',predictive:'Predictive at end',mindEnergy:'Upkeep energy',mindSwaps:'Cognitive swaps',mindMutations:'Cognitive birth changes',meals:'Meals',returns:'Return attempts',emptyReturns:'Empty checks',signals:'Food seen near target',meanPopulation:'Mean cells over time',secondsBelowFive:'Seconds below 5',memoryFlips:'Memory reversals',alive:'Final cells',minimum:'Lowest population',families:'Founder families',profiles:'Distinct genomes',births:'Births',deaths:'Deaths',swaps:'Swaps',extinct:'Extinction (%)'}
let bank=null,volatile=false,study=null,backToStats=false
const coreLimit=Math.min(8,Math.max(2,(navigator.hardwareConcurrency||4)-1))
$('workerCount').value=Math.min(4,coreLimit)
$('workerCount').max=coreLimit
try{bank=engine.validate(JSON.parse(localStorage.getItem(bankKey)))}catch{}
const message=text=>$('labMessage').textContent=text
function bankInfo(){
  $('bankNote').textContent=bank?bank.cells.length+' cells · Seed '+bank.seed+' · '+(bank.tick/30).toFixed(1)+' s'+(volatile?' · Session only':' · Saved in this browser'):'No saved population yet.'
  $('savePop').disabled=!bank
}
function storePopulation(s){
  bank=engine.validate(s)
  try{localStorage.setItem(bankKey,JSON.stringify(bank));volatile=false}catch{volatile=true}
  bankInfo()
  if(!study?.running){$('sourcePop').value='saved';previewPlan()}
}
function download(name,data,type){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type}))
  a.download='emergence-'+name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('capture').onclick=()=>storePopulation(engine.snapshot(w))
$('savePop').onclick=()=>download('population-'+bank.seed+'-'+bank.tick+'.json',JSON.stringify(bank),'application/json')
$('openPop').onclick=()=>$('loadPop').click()
$('loadPop').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  try{
    if(file.size>100000)throw Error('Population files must be under 100 KB.')
    storePopulation(JSON.parse(await file.text()))
  }catch(err){message('Import failed. '+err.message)}
  e.target.value=''
}
function previewPlan(){
  const mode=$('design').value,source=$('sourcePop')
  source.options[0].disabled=mode==='transplant'
  if(mode==='transplant'&&source.value==='fresh')source.value=bank?'saved':'current'
  const stress=['learning','general','spatial','prediction','forecast','repeat','selective','upkeep','complexity','sensitivity'].includes(mode)
  const controlled=['complexity','sensitivity'].includes(mode)
  $('landscape').hidden=!controlled
  $('cost').disabled=!controlled
  $('shiftLabel').hidden=mode!=='sensitivity'
  $('initialLabel').hidden=mode!=='complexity'
  $('reference').hidden=mode!=='complexity'
  if(mode==='complexity')showReference()
  $('stress').hidden=!stress
  for(const input of $('stress').querySelectorAll('input'))input.disabled=!stress
  $('targetLabel').hidden=mode==='climate'||stress
  $('protocolNote').textContent=designs[mode][2]
  const count=source.value==='fresh'?config.count:source.value==='current'?w.life.length:bank?.cells.length
  $('labPlan').textContent=(2*Number($('replicates').value))+' runs · '+(count||0)+' founders each. Uses current Parameters. Main world pauses while this view is open.'
  $('launch').disabled=!count||!!study?.running
}
function showReference(){
  const k=+$('patchCount').value,c=+$('cost').value,h=Math.log2(k)
  $('bits').textContent=h+' bits · '+k+' source'+(k===1?'':'s')
  const selected=landscapeStudy.cells.find(r=>r[0]===h&&r[1]===c)
  const [m,,slope]=landscapeStudy.beta
  const sign=x=>(x>0?'+':'')+x.toFixed(2)
  $('estimate').textContent=(selected?'Selected mean (paired 95% CI) '+sign(selected[2])+' cells · interval ['+sign(selected[3])+', '+sign(selected[4])+']. ':'No grid measurement at this cost. ')+
    (c<=12?'Exploratory fit across sources · '+sign(m+slope*(c-6))+' cells.':'Outside the fitted range.')
  $('matrix').innerHTML='<table><thead><tr><th>Upkeep</th>'+[1,2,4,8,16].map(n=>'<th>'+n+'×</th>').join('')+'</tr></thead><tbody>'+
    [0,6,12].map(cost=>'<tr><th>'+cost+'</th>'+landscapeStudy.cells.filter(r=>r[1]===cost).map(([bits,u,d])=>
      '<td><button type="button" data-k="'+2**bits+'" data-cost="'+u+'" aria-label="'+2**bits+' patches, upkeep '+u+', '+sign(d)+' cells" aria-pressed="'+(bits===h&&u===c)+'" class="'+(d>0?'gain':'loss')+'">'+sign(d)+'</button></td>').join('')+'</tr>').join('')+'</tbody></table>'
}
$('matrix').onclick=e=>{
  const b=e.target.closest('button')
  if(!b||study?.running)return
  $('patchCount').value=b.dataset.k
  $('cost').value=b.dataset.cost
  $('initial').value='mixed'
  previewPlan()
}
$('labFields').oninput=previewPlan
$('labFields').onchange=previewPlan
$('openLab').onclick=()=>{
  backToStats=!$('analytics').hidden
  document.querySelector('main').hidden=$('analytics').hidden=document.querySelector('nav').hidden=true
  $('laboratory').hidden=false
  $('capture').disabled=!w.life.length
  if(!study){$('firstSeed').value=config.seed;$('destination').value=config.dynamic?'dynamic':'stable'}
  bankInfo()
  previewPlan()
  window.scrollTo(0,0)
}
$('leaveLab').onclick=()=>{
  $('laboratory').hidden=true
  document.querySelector('nav').hidden=false
  document.querySelector('main').hidden=backToStats
  $('analytics').hidden=!backToStats
  last=performance.now()
  window.scrollTo(0,0)
}
function buildPlan(){
  const mode=$('design').value
  const population=$('sourcePop').value==='fresh'?null:engine.validate($('sourcePop').value==='current'?engine.snapshot(w):bank)
  const settings={...config,dynamic:$('destination').value==='dynamic'}
  if(['learning','general','spatial','prediction','forecast','repeat','selective','upkeep','complexity','sensitivity'].includes(mode)){
    Object.assign(settings,{dynamic:true,rate:+$('supplyRate').value,volatility:+$('fluctuation').value})
  }
  if(mode==='upkeep'&&(!settings.upkeep||!settings.sites))throw Error('Set positive upkeep and remembered sites before comparing cognitive costs.')
  if(['memory','learning','general'].includes(mode)&&(!w.exchangeEnabled||!settings.weight||!settings.learning||settings.policy!=='mutual'))
    throw Error('Enable swaps, mutual approval, learning and memory influence before testing memory.')
  if(['complexity','sensitivity'].includes(mode)&&!settings.sites)throw Error('Set remembered sites above zero to test cognitive strategies.')
  return {version:'0.15',mode,patches:+$('patchCount').value,cost:+$('cost').value,shift:+$('shift').value,coldStart:mode==='complexity'&&$('initial').value==='cold',config:settings,exchange:w.exchangeEnabled,population,
    start:+$('firstSeed').value,pairs:+$('replicates').value,duration:+$('duration').value,
    workers:Math.min(2*+$('replicates').value,+$('workerCount').value)}
}
const pretty=n=>n.toFixed(2)
const signedLab=n=>(n>0?'+':'')+pretty(n)
function results(){
  const pairs=study.pairs.filter(p=>p[0]&&p[1])
  const labels=designs[study.plan.mode]
  $('saveCSV').disabled=$('saveJSON').disabled=!study.completed
  if(!pairs.length){
    $('trialGraph').innerHTML='<p>Charts appear after both runs of a seed finish.</p>'
    $('summaryRows').replaceChildren()
    $('deltaNote').textContent=''
  }else{
    const key=$('trajectory').value
    const rows=pairs[0][0].series.map((r,i)=>({seconds:r.seconds,
      a:pairs.reduce((s,p)=>s+p[0].series[i][key],0)/pairs.length,
      b:pairs.reduce((s,p)=>s+p[1].series[i][key],0)/pairs.length}))
    lines('trialGraph',rows,['a','b'],labels.slice(0,2))
    if(study.plan.mode==='sensitivity'){
      const gaps=pairs.map(([a,b])=>a.series.map((r,i)=>Math.abs(r.alive-b.series[i].alive)))
      $('trialGraph').insertAdjacentHTML('beforeend','<p>'+gaps.filter(g=>g.some(x=>x>0)).length+' of '+pairs.length+' pairs differed in population at least once. '+gaps.filter(g=>g.some(x=>x>=5)).length+' reached a gap of five or more. This finite test cannot establish chaos.</p><div id="gapGraph"></div>')
      lines('gapGraph',rows.map((r,i)=>({seconds:r.seconds,gap:gaps.reduce((s,g)=>s+g[i],0)/pairs.length})),['gap'],['Mean absolute population gap'])
    }
    const shareRows={}
    if(['upkeep','complexity'].includes(study.plan.mode))for(const k of World.strategies){
      const label=k[0].toUpperCase()+k.slice(1)
      shareRows[k+'Share']=label+' · cell time (%)'
      shareRows[k+'FamilyShare']=label+' founders · family time (%)'
    }
    $('summaryRows').innerHTML='<table><thead><tr><th>Mean · '+pairs.length+' pairs</th><th>'+labels[0]+'</th><th>'+labels[1]+'</th><th>B − A</th><th>Paired SE</th></tr></thead><tbody>'+
      Object.entries({...shareRows,...measures}).map(([k,title])=>{
        const s=engine.summarize(pairs,k),factor=k==='extinct'?100:1
        return '<tr><td>'+title+'</td><td>'+pretty(s.a*factor)+'</td><td>'+pretty(s.b*factor)+'</td><td>'+signedLab(s.delta*factor)+'</td><td>'+(s.se==null?'—':pretty(s.se*factor))+'</td></tr>'
      }).join('')+'</tbody></table>'
    const stat=engine.summarize(pairs,key)
    $('deltaNote').textContent=labels[1]+' finished higher in '+stat.more+' pairs, lower in '+stat.less+' and tied in '+stat.tied+' for this measure. SE is the standard error of paired differences. Only complete pairs enter summaries.'
  }
}
$('trajectory').onchange=()=>{if(study)results()}
function showRun(item,index){
  const r=item.result,tr=document.createElement('tr')
  for(const val of [r.seed,designs[study.plan.mode][r.arm],r.alive,r.minimum,r.families,r.profiles]){
    const td=document.createElement('td')
    td.textContent=val
    tr.append(td)
  }
  const button=document.createElement('button')
  button.textContent=r.alive?'Save':'Extinct'
  button.disabled=!r.alive
  button.onclick=()=>{
    storePopulation(item.population)
    message('Saved '+designs[study.plan.mode][r.arm]+' seed '+r.seed+' to the population bank.')
  }
  tr.insertCell().append(button)
  $('runBody').append(tr)
}
function progress(){
  $('labCount').textContent=study.completed+' / '+study.plan.pairs*2+' runs'
  $('labProgress').value=study.completed
}
function finish(title,reason){
  study.running=false
  for(const worker of study.pool)worker.terminate()
  study.pool=[]
  if(study.url)URL.revokeObjectURL(study.url)
  $('labFields').disabled=false
  $('cancelRun').disabled=true
  $('lanes').replaceChildren()
  $('progressTitle').textContent=title
  message(reason)
  $('openLab').textContent='Laboratory'
  previewPlan()
  results()
}
function startBatch(plan){
  const job=study={plan,running:true,pairs:Array.from({length:plan.pairs},()=>[null,null]),pool:[],next:0,completed:0}
  $('progressTitle').textContent='Running · '+plan.workers+' workers'
  $('openLab').textContent='Lab running'
  $('labFields').disabled=$('launch').disabled=true
  $('cancelRun').disabled=false
  $('labProgress').max=plan.pairs*2
  $('lanes').replaceChildren()
  $('runList').innerHTML='<table><thead><tr><th>Seed</th><th>Arm</th><th>Final</th><th>Low</th><th>Families</th><th>Genomes</th><th>Bank</th></tr></thead><tbody id="runBody"></tbody></table>'
  progress()
  results()
  const detail=(['complexity','sensitivity'].includes(plan.mode)?plan.patches+' patches · upkeep '+plan.cost+(plan.mode==='sensitivity'?' · shift '+plan.shift:plan.coldStart?' · level 1':' · mixed')+' · ':'')+designs[plan.mode].slice(0,2).join(' vs ')+' · '+plan.duration+' s · '+plan.config.rate+' food/s · '+(plan.config.dynamic||plan.mode==='climate'?plan.config.volatility+'% volatility':'stable')+' · seeds '+plan.start+'–'+(plan.start+plan.pairs-1)
  message(detail+' · You can return to the world while workers run.')
  const fail=err=>{
    if(job===study&&job.running)finish('Interrupted',err.message||'Worker failed. Serve the project over HTTP and try again.')
  }
  try{
    if(location.protocol==='file:'){
      job.url=URL.createObjectURL(new Blob([World.toString(),trialEngine.toString(),
        'const engine=trialEngine(World);onmessage=({data:d})=>postMessage({output:engine.run(d.plan,d.seed,d.arm)})'],{type:'text/javascript'}))
    }
    for(let lane=0;lane<plan.workers;lane++){
      const worker=new Worker(job.url||'lab-worker.js')
      job.pool.push(worker)
      const badge=document.createElement('span')
      $('lanes').append(badge)
      function dispatch(){
        if(job.next>=plan.pairs*2){badge.textContent='Finished';return}
        const index=job.next++,pair=Math.floor(index/2),seed=plan.start+pair,arm=index%2
        const label='W'+(lane+1)+' · '+seed+' '+(arm?'B':'A')
        badge.textContent=label
        worker.onmessage=({data})=>{
          if(job!==study||!job.running)return
          if(data.error){fail({message:data.error});return}
          if(!data.output){badge.textContent=label+' · '+data.seconds+'s';return}
          job.pairs[pair][arm]=data.output
          job.completed++
          showRun(data.output,index)
          progress()
          if(job.completed===plan.pairs*2){finish('Complete',detail);return}
          if(job.completed===1||job.completed%Math.max(2,Math.floor(plan.pairs/30))===0)results()
          dispatch()
        }
        worker.postMessage({plan,seed,arm})
      }
      worker.onerror=fail
      dispatch()
    }
  }catch(err){fail(err)}
}
$('protocol').onsubmit=e=>{
  e.preventDefault()
  if(study?.running)return
  try{startBatch(buildPlan())}catch(err){message(err.message)}
}
$('cancelRun').onclick=()=>finish('Stopped','Finished runs are available below. Incomplete pairs are excluded from the comparison.')
$('saveCSV').onclick=()=>{
  const rows=study.pairs.flat().filter(Boolean).map(item=>item.result)
  const content=[['condition',...Object.keys(rows[0])],...rows.map(r=>[designs[study.plan.mode][r.arm],...Object.values(r)])]
  download('runs-'+study.plan.start+'.csv',content.map(line=>line.join(',')).join('\n')+'\n','text/csv')
}
$('saveJSON').onclick=()=>download('study-'+study.plan.start+'.json',JSON.stringify({plan:study.plan,pairs:study.pairs}),'application/json')
$('trialGraph').innerHTML='<p>Choose an experiment and run it to compare matched populations over time.</p>'
message('Runs execute locally. Keep this tab open. Starting another batch replaces these results.')
})()
