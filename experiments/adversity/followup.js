// Exploratory check with fresh seeds under low food and maximum volatility.
const {run}=require('./run')
let header=true
for(let i=100;i<200;i++){
  const seed=(Math.imul(i+1,2654435761)>>>0)%999999+1
  for(const radius of [35,100])for(const policy of ['fixed','contextual']){
    const row={radius,...run(seed,2.5,100,policy,radius)}
    if(header)console.log(Object.keys(row).join(','))
    header=false
    console.log(Object.values(row).join(','))
  }
}
