"""Compare the two complete grids, using seed as the unit of replication."""
import csv
from pathlib import Path
from statistics import mean, stdev

base=Path(__file__).parent
def read(path):
    with path.open() as src:
        rows=list(csv.DictReader(src))
    data={(int(r['seed']),float(r['rate']),int(r['volatility']),r['policy']):r for r in rows}
    assert len(data)==len(rows)==1800
    for row in rows:
        assert int(row['final'])==18+int(row['births'])-int(row['deaths'])
    return data
a=read(base.parent/'adversity'/'runs.csv')
b=read(base/'runs.csv')
assert a.keys()==b.keys()
seeds=sorted({k[0] for k in a})
assert len(seeds)==100
policies=['fixed','general','contextual']
def conditions(seed,rate,vol,policy):
    return [(seed,r,v,p) for r in ([rate] if rate else [5,2.5])
            for v in ([vol] if vol!=None else [0,50,100]) for p in ([policy] if policy else policies)]
def metric(data,name,r=None,v=None,p=None):
    return [mean(float(data[k][name]) for k in conditions(s,r,v,p)) for s in seeds]
def diff(x,y):
    return [i-j for i,j in zip(x,y)]
def delta(*args):
    return diff(metric(b,*args),metric(a,*args))
def ci(x):
    m=mean(x)
    h=1.984217*stdev(x)/10
    return tuple(round(t,5) for t in [m,m-h,m+h])
with (base/'summary.csv').open('w',newline='') as dest:
    out=csv.writer(dest)
    out.writerow(['food','volatility','trade_policy','outcome','reactive','spatial','difference','low95','high95'])
    for r in [None,5,2.5]:
        for v in [None,0,50,100]:
            for p in [None,*policies]:
                for name in ['meanPopulation','meals','extinct','secondsBelowFive','minimum','final']:
                    x,y=[metric(d,name,r,v,p) for d in [a,b]]
                    out.writerow([r or 'all','all' if v is None else v,p or 'all',name,round(mean(x),5),round(mean(y),5),*ci(diff(y,x))])
                    if not p and (v==None or name=='meanPopulation') and (r or v==None):
                        print(r,v,name,round(mean(x),4),round(mean(y),4),ci(diff(y,x)))
for p in policies:
    print(p,ci(delta('meanPopulation',None,None,p)))
print('scarcity interaction',ci(diff(delta('meanPopulation',2.5),delta('meanPopulation',5))))
print('volatility interaction',ci(diff(delta('meanPopulation',None,100),delta('meanPopulation',None,0))))
for d in [a,b]:
    print('extinctions',sum(int(r['extinct']) for r in d.values()))
print('return attempts and empty checks',sum(int(r['returns']) for r in b.values()),sum(int(r['emptyReturns']) for r in b.values()))

with (base/'drift.csv').open() as src:
    rows=list(csv.DictReader(src))
fresh=sorted({int(r['seed']) for r in rows})
assert len(fresh)==100 and not set(fresh).intersection(seeds)
grid={(int(r['seed']),int(r['drift']),int(r['sites'])):r for r in rows}
assert len(rows)==len(grid)==400
for name in ['meanPopulation','extinct','meals']:
    effects=[]
    for speed in [0,6]:
        x,y=[[float(grid[s,speed,n][name]) for s in fresh] for n in [0,3]]
        effects.append(diff(y,x))
        print(name,speed,mean(x),mean(y),ci(effects[-1]))
    print(name,'drift interaction',ci(diff(effects[1],effects[0])))
