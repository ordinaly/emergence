const groups = {
  Cognition: ['Evolving mode gives each cell five inherited traits. Capacity and investment each limit sites to their level minus one. Persistence scales memory duration. Sensitivity selects recent, repeat or predictive returns. Caution raises the forecast threshold. Upkeep is charged per tick in thousandths of energy, scaled by cognitive traits. Restart to change mode.',
    ['evolve','Evolving cognition (0 off, 1 on)',0,1],
    ['upkeep','Cognitive upkeep',0,60],
    ['mindMutation','Mutation per cognitive trait (%)',0,100],
    ['mindTrade','Trade cognitive traits (0 off, 1 on)',0,1]],
  Spatial: ['In evolving mode, sensitivity overrides Prediction and genes scale the limits below. Zero sites gives reactive foraging (C0). With sites enabled, prediction off (0) selects recent meals (C1). Prediction on (1) requires two nearby meals and a forecast above the threshold after travel costs (C2). Visible food always wins. A wait as long as retention prevents returns.',
    ['predict','Prediction (0 off, 1 on)',0,1],
    ['threshold','Minimum net energy',0,30,.5],
    ['halfLife','Confidence half-life (s)',1,90],
    ['sites','Remembered sites',0,8],
    ['retention','Forget after (s)',1,90],
    ['wait','Minimum age to revisit (s)',0,30]],
  Climate: ['Dynamic mode only. Seasons shift food growth around the base rate. Patch centres drift. Regional contrast redirects a share of eastern growth west and makes eastern meals richer. Switching modes requires a restart.',
    ['year','Year length (s)',20,300],
    ['seasonality','Seasonal amplitude (%)',0,100],
    ['drift','Patch speed (units/s)',0,25],
    ['contrast','Regional contrast (%)',0,75]],
  Events: ['Dynamic mode only. Calm and volatile intervals alternate. Volatile growth varies every five seconds. Droughts remove and block food locally. Set interval to 0 to stop future droughts. A new drought replaces any active one.',
    ['regime','Interval per weather regime (s)',5,180,5],
    ['volatility','Growth fluctuation (%)',0,100],
    ['droughtEvery','Drought interval (s)',0,180],
    ['droughtLength','Drought duration (s)',0,60],
    ['droughtRadius','Drought radius',40,300]],
  Value: ['Cells have individual preferences. Hunger raises ideal sight and lowers ideal speed. A score must be strictly above the minimum to accept.',
    ['variation','Personal preference strength',0,4,.1],
    ['urgency','Hunger influence',0,4,.1],
    ['importance','Value per level closer to ideal',0,12,.1],
    ['margin','Minimum net gain',0,15,.1],
    ['fee','Swap fee per cell (energy)',0,10,.5]],
  Memory: ['Cells compare food energy minus upkeep per second before and after a swap. Higher learning rates favour recent results. Set influence to zero to observe learning without affecting decisions.',
    ['horizon','Observation window per side (s)',1,10],
    ['learning','Learning rate',0,1,.05],
    ['weight','Memory influence',0,15,.5]],
  Behaviour: ['Level 3 is neutral. Curiosity changes how straight cells travel. Sociability steers them toward or away from neighbours. Food takes priority. Risk tolerance affects uncertain trades. Set any effect to zero to isolate the others.',
    ['curiosityEffect','Curiosity effect (%)',0,100],
    ['socialEffect','Social steering (%)',0,100],
    ['riskEffect','Risk adjustment (points)',0,8,.25]],
  Context: ['At each offer, cells match memories by nearby food (2+), other cells (2+) and energy (half the division threshold or more). Unfamiliar contexts contribute zero. At 0% only general memory counts.',
    ['contextWeight','Context weight (%)',0,100],
    ['contextRadius','Neighbourhood radius',20,200]],
  Genetics: ['After a speed or sight swap, each cell checks the absolute gap between speed and sight. A matching gap can shift the retained trait one level. A gap of 0 means equal levels. Set chance to 0 to disable.',
    ['triggerGap','Trigger gap',0,4],
    ['tradeMutation','Chance per match (%)',0,100],
    ['mutation','Birth mutation per trait (%)',0,100]],
  Exchange: ['Cells meet by proximity. Each needs enough energy to cover the fee and must meet the reserve before trading.',
    ['radius','Meeting radius',5,180],['reserve','Minimum energy',0,120],
    ['maturity','Wait after birth (s)',0,30],['delay','Wait after swap (s)',.1,60,.1],
    ['retry','Wait after refusal (s)',.1,30,.1]],
  Food: ['Food grows up to 550 pieces. Clustering determines how much new food appears near patches.',
    ['rate','Food per second',0,20],['cluster','Clustering (%)',0,100],
    ['meal','Energy per meal',1,60],['reach','Eating radius',2,30]],
  Movement: ['Pace and vision scale the traits of all cells. Turn and wander are in hundredths of a radian per tick.',
    ['pace','Movement speed (%)',0,300],['vision','Detection range (%)',0,300],
    ['turn','Maximum turn',0,100],['wander','Random steering',0,150]],
  Energy: ['Costs are thousandths of an energy unit per tick. Speed cost scales with squared speed level, sight cost with sight level. There are 30 ticks per second.',
    ['basal','Base cost',0,200],['moveCost','Speed cost',0,20],['eyeCost','Sight cost',0,40],
    ['split','Division threshold',30,180]],
  World: ['These initial conditions require a restart. Starting energy also applies to manually placed cells.',
    ['seed','Random seed',1,999999],['count','Initial cells',0,250],['food','Initial food',0,550],
    ['energy','Starting energy',1,120],['patches','Food patches',1,50]]
}
const dialog=$('settings')
let draft,active='Cognition'
const signed=n=>(n>0?'+':'')+n.toFixed(2)
function contextText(c){
  return `${c.food} food · ${c.others} neighbours · ${c.energy.toFixed(1)} energy`
}
function mutationText(m){
  return `#${m.id} · Speed ${m.speed} + sight ${m.sight} → ${m.key} ${m.from} to ${m.to}`
}
function lessonText(l){
  return `#${l.id} · ${l.key} ${l.delta>0?'↑':'↓'} · ${l.seconds.toFixed(1)}s per side
${signed(l.before)} → ${signed(l.after)} energy/s
${contextText(l.context)}\nGeneral ${signed(l.value)} · Local ${signed(l.local)}`
}
function describe(e,full=false){
  const score=n=>(n>0?'+':'')+n.toFixed(2)
  return `${e.accepted?'Swapped':'Declined'} · ${e.key} ${e.from} ↔ ${e.to}
#${e.a} ${score(e.left)}  /  #${e.b} ${score(e.right)}${e.adjA||e.adjB?'\nMemory '+signed(e.adjA)+' / '+signed(e.adjB):''}${e.riskA||e.riskB?'\nRisk '+signed(e.riskA)+' / '+signed(e.riskB):''}${e.riskChanged?'\nRisk changed the decision':''}${e.changed?'\nMemory changed the decision':''}
${e.automatic?'Automatic': 'Min > '+e.margin+' · '+(e.left>e.margin?'yes':'no')+' / '+(e.right>e.margin?'yes':'no')}${e.contextual?'\nContext changed the decision':''}${e.mutations.length?'\n'+e.mutations.map(mutationText).join('\n'):''}${full?'\n#'+e.a+' · '+contextText(e.ctxA)+'\n#'+e.b+' · '+contextText(e.ctxB):''}`
}
function checkChanges(){
  const restart=draft.evolve!==config.evolve||draft.dynamic!==config.dynamic||groups.World.slice(1).some(([k])=>draft[k]!==config[k])
  const invalid=$('controls').querySelector(':invalid')
  $('apply').disabled=restart||!!invalid
  $('restart').disabled=!!invalid
  $('note').textContent=!draft.evolve&&draft.predict!==config.predict&&!invalid&&!restart?'Switching prediction clears remembered locations.':invalid?'Enter a valid value within the indicated range.':restart?'Initial conditions changed. Restart to apply.':'Apply live keeps the population. Restart begins a fresh run.'
}
function renderControls(){
  $('environment').value=draft.dynamic?'dynamic':'stable'
  $('tabs').replaceChildren()
  for(const name in groups){
    const button=document.createElement('button')
    button.textContent=name
    button.className=active===name?'active':''
    button.onclick=()=>{active=name;renderControls()}
    $('tabs').append(button)
  }
  const [help,...rows]=groups[active]
  $('controls').innerHTML='<p>'+help+'</p>'
  for(const [key,title,min,max,step=1] of rows){
    const el=document.createElement('div')
    el.innerHTML=`<div class="row"><label for="n-${key}">${title}</label><input id="n-${key}" type="number" required></div><input aria-label="${title} slider" type="range">`
    const [number,slider]=el.querySelectorAll('input')
    for(const input of [number,slider]){
      Object.assign(input,{min,max,step,value:draft[key],title:min+' – '+max})
      input.oninput=()=>{
        if(input.validity.valid){
          draft[key]=+input.value
          ;(input===slider?number:slider).value=input.value
        }
        checkChanges()
      }
    }
    $('controls').append(el)
  }
  checkChanges()
}
$('configure').onclick=()=>{draft={...config};renderControls();dialog.showModal()}
$('climateSettings').onclick=()=>{active='Climate';$('configure').onclick()}
$('environment').onchange=()=>{draft.dynamic=$('environment').value==='dynamic';checkChanges()}
$('closeSettings').onclick=()=>dialog.close()
$('defaults').onclick=()=>{draft={...World.defaults,dynamic:true,sites:3,predict:1,evolve:1};renderControls()}
$('restart').onclick=()=>{config=draft;start(config.count);dialog.close()}
$('apply').onclick=()=>{
  if(!draft.evolve&&config.predict!==draft.predict)for(const o of w.life){
    o.destination=null
    o.places=[]
  }
  config=draft
  Object.assign(w.p,config)
  for(const o of w.life)w.prune(o)
  $('rate').value=config.rate
  $('rate').oninput()
  $('policy').value=config.policy
  dialog.close()
}
const tradeHelp=$('logHelp').textContent
$('history').onclick=()=>{
  $('logTitle').textContent='Trade decisions'
  $('logHelp').textContent=tradeHelp
  $('historyList').replaceChildren()
  for(const e of w.events){
    const row=document.createElement('div')
    row.textContent=(e.tick/30).toFixed(1)+'s · '+describe(e,true)
    $('historyList').append(row)
  }
  if(!w.events.length)$('historyList').textContent='No offers yet.'
  $('log').showModal()
}
$('closeLog').onclick=()=>$('log').close()
start(config.count)
requestAnimationFrame(frame)

$('recall').onclick=()=>{
  $('logTitle').textContent='Experience history'
  $('logHelp').textContent='Each row compares food energy minus upkeep before and after a swap. Positive memory favours higher levels and negative memory favours lower ones. Food availability can also change the result. Changed decisions compare the same offer with and without memory.'
  $('historyList').replaceChildren()
  for(const l of w.recent){
    const row=document.createElement('div')
    row.textContent=(l.tick/30).toFixed(1)+'s · '+lessonText(l)
    $('historyList').append(row)
  }
  if(!w.recent.length)$('historyList').textContent='No completed observations yet. A cell needs at least one second of history on each side of a swap.'
  $('log').showModal()
}

$('mutations').onclick=()=>{
  $('logTitle').textContent='Trade mutations'
  $('logHelp').textContent='A pink ring marks a mutation. Each entry shows the two levels after the swap, then the retained trait that changed. These cells skip this learning window because both traits changed. Birth mutations are separate.'
  $('historyList').replaceChildren()
  for(const m of w.mutations){
    const row=document.createElement('div')
    row.textContent=(m.tick/30).toFixed(1)+'s · '+mutationText(m)
    $('historyList').append(row)
  }
  if(!w.mutations.length)$('historyList').textContent='No trade mutations yet. Check Parameters → Genetics to adjust the trigger.'
  $('log').showModal()
}
