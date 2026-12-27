importScripts('world.js','trials.js')
const trial=trialEngine(World)
onmessage=({data:{plan,seed,arm}})=>{
  try{
    const output=trial.run(plan,seed,arm,seconds=>postMessage({seconds}))
    postMessage({output})
  }catch(e){postMessage({error:e.message})}
}
