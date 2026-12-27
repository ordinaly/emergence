// Two complete seasonal cycles per run, paired by initial world.
const World=require('../dist/world')
console.log('seed,mode,alive,minAlive,meals,births,deaths,droughts,lostFood')
for(let seed=1;seed<=30;seed++){
  for(const dynamic of [false,true]){
    const w=new World(seed,18,{dynamic})
    let minAlive=w.life.length
    for(let i=0;i<4800;i++){
      w.step()
      minAlive=Math.min(minAlive,w.life.length)
    }
    console.log([seed,dynamic?'dynamic':'stable',w.life.length,minAlive,w.meals,
      w.births,w.deaths,w.droughts,w.lostFood].join(','))
  }
}
