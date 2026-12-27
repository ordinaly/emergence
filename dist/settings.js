const groups = {
  Value: ['Cells have individual preferences. Hunger raises ideal sight and lowers ideal speed. A score must be strictly above the minimum to accept.',
    ['variation','Personal preference strength',0,4,.1],
    ['urgency','Hunger influence',0,4,.1],
    ['importance','Value per level closer to ideal',0,12,.1],
    ['margin','Minimum net gain',0,15,.1],
    ['fee','Swap fee per cell (energy)',0,10,.5]],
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
    ['split','Division threshold',30,180],['mutation','Mutation chance per trait (%)',0,100]],
  World: ['These initial conditions require a restart. Starting energy also applies to manually placed cells.',
    ['seed','Random seed',1,999999],['count','Initial cells',0,250],['food','Initial food',0,550],
    ['energy','Starting energy',1,120],['patches','Food patches',1,50]]
}
const dialog=$('settings')
let draft,active='Value'
function describe(e){
  const score=n=>(n>0?'+':'')+n.toFixed(2)
  return `${e.accepted?'Swapped':'Declined'} · ${e.key} ${e.from} ↔ ${e.to}
#${e.a} ${score(e.left)}  /  #${e.b} ${score(e.right)}
${e.automatic?'Automatic': 'Min > '+e.margin+' · '+(e.left>e.margin?'yes':'no')+' / '+(e.right>e.margin?'yes':'no')}`
}
function checkChanges(){
  const restart=groups.World.slice(1).some(([k])=>draft[k]!==config[k])
  const invalid=$('controls').querySelector(':invalid')
  $('apply').disabled=restart||!!invalid
  $('restart').disabled=!!invalid
  $('note').textContent=invalid?'Enter a valid value within the indicated range.':restart?'Initial conditions changed. Restart to apply.':'Apply live keeps the population. Restart begins a fresh run.'
}
function renderControls(){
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
$('closeSettings').onclick=()=>dialog.close()
$('defaults').onclick=()=>{draft={...World.defaults};renderControls()}
$('restart').onclick=()=>{config=draft;start(config.count);dialog.close()}
$('apply').onclick=()=>{
  config=draft
  Object.assign(w.p,config)
  $('rate').value=config.rate
  $('rate').oninput()
  $('policy').value=config.policy
  dialog.close()
}
$('history').onclick=()=>{
  $('historyList').replaceChildren()
  for(const e of w.events){
    const row=document.createElement('div')
    row.textContent=(e.tick/30).toFixed(1)+'s · '+describe(e)
    $('historyList').append(row)
  }
  if(!w.events.length)$('historyList').textContent='No offers yet.'
  $('log').showModal()
}
$('closeLog').onclick=()=>$('log').close()
start(config.count)
requestAnimationFrame(frame)
