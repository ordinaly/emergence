"""Analyze the matched upkeep intervention. Each seed has equal weight."""
import csv
from statistics import mean, stdev
from pathlib import Path
base=Path(__file__).parent
with (base/'runs.csv').open() as f:
    rows=list(csv.DictReader(f))
arms=['reactive','spatial','repeat','predictive']
groups={}
for row in rows:
    r={k:float(v) for k,v in row.items() if k!='landscape'}
    total=sum(r[k+'Ticks'] for k in arms)
    assert total==sum(r[k+'FamilyTicks'] for k in arms)
    assert sum(r[k+'Start'] for k in arms)==18
    assert sum(r[k] for k in arms)==r['alive']==18+r['births']-r['deaths']
    metrics=dict(extinction=100*int(not r['alive']),meanCells=total/4800)
    for k in arms:
        metrics[k+'Start']=100*r[k+'Start']/18
        for kind in ['Ticks','FamilyTicks']:
            metrics[k+kind]=100*r[k+kind]/total
    for key in ['meals','mindSwaps','mindMutations','upkeepEnergy']:
        metrics[key]=r[key]
    groups[row['landscape'],r['seed'],r['upkeep']]=metrics
seeds=sorted({s for _,s,_ in groups})
assert len(groups)==len(rows)==400 and len(seeds)==100
with (base/'summary.csv').open('w',newline='') as f:
    out=csv.writer(f)
    out.writerow(['landscape','metric','free','paid','paidMinusFree','low95','high95'])
    for landscape in ['standard','clustered']:
        for name in metrics:
            a,b=[[groups[landscape,s,u][name] for s in seeds] for u in [0,12]]
            if name.endswith('Start'):assert a==b
            diff=[y-x for x,y in zip(a,b)]
            m=mean(diff)
            h=1.984217*stdev(diff)/10
            result=[landscape,name,*[round(v,4) for v in (mean(a),mean(b),m,m-h,m+h)]]
            out.writerow(result)
            print(*result)
