let familyArchive,focusId=null
const clock9=tick=>(tick/30).toFixed(1)+'s'
function showFamilies(enabled){
  $('lineages').hidden=!enabled
  $('overview').hidden=enabled
  $('overviewButton').classList.toggle('active',!enabled)
  $('familyButton').classList.toggle('active',enabled)
  renderAnalytics()
}
$('overviewButton').onclick=()=>showFamilies(false)
$('familyButton').onclick=()=>showFamilies(true)
$('trace').onclick=()=>{
  if(!selected)return
  $('viewStats').click()
  familyArchive=w.metrics.archive
  focusId=selected.id
  showFamilies(true)
  $('familySelect').scrollIntoView({block:'center'})
}
function focusMember(id){
  focusId=Number(id)
  renderAnalytics()
}
$('familySelect').onchange=()=>focusMember($('familySelect').value)
$('memberSelect').onchange=()=>focusMember($('memberSelect').value)
$('saveFamily').onclick=()=>downloadTable('ancestry',w.metrics.archive.csv(w))
function menu(id,options,value){
  const el=$(id)
  if(el.dataset.list!==options){el.innerHTML=options;el.dataset.list=options}
  el.value=value
}
function renderFamilies(a,rows,r){
  const families=[...a.families.values()]
  const live=families.filter(f=>f.living).sort((x,y)=>y.living-x.living)
  if(a!==familyArchive){familyArchive=a;focusId=null}
  if(!a.records.has(focusId))focusId=live[0]?.id??families[0]?.id
  const member=a.records.get(focusId),family=a.families.get(member?.root)
  $('numbers').innerHTML=['Living families','Extinct families','Largest share','Deepest generation'].map((title,i)=>
    '<div><small>'+title+'</small><b style="color:'+palette[i]+'">'+[live.length,families.length-live.length,
      live.length?Math.round(live[0].living/w.life.length*100)+'%':'—',families.reduce((max,f)=>Math.max(max,f.depth),0)][i]+'</b></div>').join('')
  lines('familyChart',rows,['families','effective'],['Living','Effective'])
  lines('typeChart',rows,['birthTypes','liveTypes'],['At birth','Current'])
  menu('familySelect',families.map(f=>`<option value="${f.id}">#${f.id} · ${f.living?f.living+' alive':'extinct'}</option>`).join(''),member?.root)
  menu('memberSelect',(family?.members??[]).map(id=>{
    const m=a.records.get(id)
    return `<option value="${id}">#${id} · G${m.gen} · ${m.died==null?'alive':'dead'}</option>`
  }).join(''),focusId)
  $('familyBars').innerHTML=live.map(f=>{
    const pct=f.living/w.life.length*100
    return `<button data-id="${f.id}" aria-pressed="${f===family}">#${f.id}<span style="width:${pct}%"></span>${f.living} · ${pct.toFixed(0)}%</button>`
  }).join('')||'<p>No living families.</p>'
  $('familyInfo').textContent=family?
    `${family.living} alive of ${family.members.length} · G${family.depth} deepest · ${family.winters} winters survived`+
    (family.ended==null?'':' · Extinct at '+clock9(family.ended)):'Add cells to start a family.'
  for(const id of ['path','children','geneDiff'])$(id).replaceChildren()
  if(member){
    const link=id=>`<button data-id="${id}" class="${id===focusId?'active':''}">#${id} · G${a.records.get(id).gen}</button>`
    $('path').innerHTML='<label>Ancestry</label>'+a.ancestors(member.id).map(m=>link(m.id)).join(' → ')
    $('children').innerHTML='<label>Direct offspring</label>'+(member.children.map(link).join('')||'None')
    const now=w.life.find(o=>o.id===member.id)
    const genes=now?.genes??member.final
    const tableRow=(name,g,prev)=>'<tr><th>'+name+'</th>'+w.metrics.keys.map(key=>'<td class="'+(prev&&prev[key]!==g[key]?'diff':'')+'">'+g[key]+'</td>').join('')+'</tr>'
    $('geneDiff').innerHTML=`<p>Cell #${member.id} · Born at ${clock9(member.born)} · ${member.region} · ${member.season} · ${now?'Alive':'Died at '+clock9(member.died)} · ${now?.exchanges??member.swaps} swaps</p>
    <table><tr><th>Trait levels</th>${traitNames.slice(0,w.metrics.keys.length).map(name=>'<th>'+name+'</th>').join('')}</tr>
    ${member.inheritedFrom?tableRow('Parent at division',member.inheritedFrom):''}
    ${tableRow('At birth',member.initial,member.inheritedFrom)}
    ${tableRow(now?'Now':'At death',genes,member.initial)}</table>
    <p>Gold marks a difference from the row above. The parent keeps its ID after division. Swaps never change ancestry.</p>`
  }
  const regional=[w.life.filter(o=>o.cells[0].x<500),w.life.filter(o=>o.cells[0].x>=500)]
  $('regionalTraits').innerHTML='<table><tr><th>Mean</th>'+regional.map((cells,i)=>'<th>'+(i?'East':'West')+' · '+cells.length+'</th>').join('')+'</tr>'+
    w.metrics.keys.map((k,i)=>'<tr><th>'+traitNames[i]+'</th>'+regional.map(cells=>{
      const total=cells.reduce((s,o)=>s+($('regionalSample').selectedIndex?o.genes:a.records.get(o.id).initial)[k],0)
      return '<td>'+(cells.length?(total/cells.length).toFixed(2):'—')+'</td>'
    }).join('')+'</tr>').join('')+'</table>'
  renderPeriods(a)
}
for(const id of ['familyBars','path','children'])$(id).onclick=e=>{
  const button=e.target.closest('button')
  if(button)focusMember(button.dataset.id)
}
function renderPeriods(a){
  const el=$('eventRows'),scroll=el.scrollTop
  const open=new Set([...el.querySelectorAll('details[open]')].map(d=>d.dataset.key))
  const events=a.events.filter(e=>!$('period').selectedIndex||e.kind===$('period').value)
  el.innerHTML=events.map(e=>{
    const key=e.kind+e.start
    if(!e.end)return `<p>${e.kind} · ${clock9(e.start)} · In progress · Started with ${e.count} cells in ${e.roots.size} families</p>`
    return `<details data-key="${key}" ${open.has(key)?'open':''}><summary><b>${e.kind} · ${clock9(e.start)}–${clock9(e.end)}</b> · Cells ${e.survivors}/${e.count} survived · Families ${e.kept.length}/${e.roots.size} survived · Diversity ${e.startTypes} → ${e.endTypes} → ${e.recovery??'pending'}</summary>
    <p>Population ${e.count} → ${e.endCount} · Follow-up at ${clock9(e.recheck)} · Surviving families ${e.kept.map(id=>'#'+id).join(', ')||'none'}</p>
    <p>Absent at end (traits in genome order) · ${e.lostTypes.join(' · ')||'none'}</p></details>`
  }).join('')||'<p>No matching events yet. Winter and drought tracking requires Dynamic mode.</p>'
  el.scrollTop=scroll
}
