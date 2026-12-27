"""Seed-level paired contrasts. Run with Python 3, standard library only."""
from pathlib import Path
import csv
from statistics import mean,stdev
from collections import defaultdict

base=Path(__file__).parent
def read(path):
    with path.open() as f:
        rows=list(csv.DictReader(f))
    for r in rows:
        assert int(r['final'])==18+int(r['births'])-int(r['deaths'])
        if 'signals' in r:
            assert int(r['signals'])+int(r['emptyReturns'])<=int(r['returns'])
    return rows

def interval(xs):
    assert len(xs)==100
    m=mean(xs)
    h=1.984217*stdev(xs)/10
    return [round(v,6) for v in (m,m-h,m+h)]

summary=[]
def compare(label,groups):
    print(label)
    for arm,rows in groups.items():
        if 'signals' in rows[0]:
            print(arm,'sightings / routes',sum(int(r['signals']) for r in rows),sum(int(r['returns']) for r in rows))
    for metric in ['meanPopulation','extinct','meals','secondsBelowFive','final']:
        values={}
        for arm,rows in groups.items():
            blocks=defaultdict(list)
            for r in rows:
                blocks[int(r['seed'])].append(float(r[metric]))
            values[arm]={s:mean(v) for s,v in blocks.items()}
        c=values['C2']
        for arm,x in values.items():
            if arm=='C2':continue
            assert x.keys()==c.keys()
            row=[label,metric,arm,round(mean(x.values()),6),round(mean(c.values()),6),*interval([c[s]-x[s] for s in x])]
            summary.append(row)
            if metric in ('meanPopulation','extinct'):print(*row[1:])

groups={}
for arm,folder in [('C0','adversity'),('C1','spatial'),('C2','prediction')]:
    rows=read(base.parent/folder/'runs.csv')
    grid={(r['seed'],r['rate'],r['volatility'],r['policy']) for r in rows}
    assert len(grid)==len(rows)==1800
    if groups:assert grid==original
    else:original=grid
    groups[arm]=rows
compare('all',groups)
for key,levels in [('rate',['5','2.5']),('volatility',['0','50','100']),('policy',['fixed','general','contextual'])]:
    for level in levels:
        compare(key+'='+level,{a:[r for r in rows if r[key]==level] for a,rows in groups.items()})

fresh=read(base/'check.csv')
assert len(fresh)==len({(r['arm'],r['seed'],r['landscape']) for r in fresh})==800
assert not {r['seed'] for r in fresh}.intersection(k[0] for k in original)
for landscape in ['standard','clustered']:
    compare(landscape,{a:[r for r in fresh if r['arm']==a and r['landscape']==landscape] for a in ['C0','C1','repeat','C2']})
rep=read(base/'replicate.csv')
assert len(rep)==len({(r['arm'],r['seed'],r['landscape']) for r in rep})==800
assert not {r['seed'] for r in rep}.intersection({r['seed'] for r in fresh}|{k[0] for k in original})
for batch,rows in [('check',fresh),('replication',rep)]:
    for metric in ['extinct','meanPopulation']:
        def contrast(landscape,control):
            d={(r['seed'],r['arm']):float(r[metric]) for r in rows if r['landscape']==landscape}
            return [d[s,'repeat']-d[s,control] for s in sorted({s for s,_ in d})]
        for control in ['C0','C1','C2']:
            x,y=[contrast(l,control) for l in ['standard','clustered']]
            print(batch,metric,'repeat minus',control,'standard',interval(x),'clustered',interval(y),'interaction',interval([j-i for i,j in zip(x,y)]))
    if batch=='replication':
        for landscape in ['standard','clustered']:
            compare('replication-'+landscape,{a:[r for r in rows if r['arm']==a and r['landscape']==landscape] for a in ['C0','C1','repeat','C2']})

with (base/'summary.csv').open('w',newline='') as f:
    out=csv.writer(f)
    out.writerow(['group','metric','control','controlMean','C2Mean','C2MinusControl','low95','high95'])
    out.writerows(summary)


# Plot the independent replication with a common zero baseline.
svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 780 330" role="img" aria-labelledby="title">',
     '<title id="title">Extinction by foraging strategy in the independent replication</title>',
     '<rect width="780" height="330" fill="#102325" rx="15"/>',
     '<g font-family="system-ui,sans-serif" font-size="15" fill="#ebf7f5">',
     '<text x="26" y="37" font-size="22" font-weight="bold">Extinction after 160 seconds</text>',
     '<text x="26" y="63" fill="#afc7c7">100 fresh seeds per strategy · 2.5 food/s · 100% volatility · shorter bars are better</text>']
for i,(arm,label,color) in enumerate(zip(['C0','C1','repeat','C2'],['C0  Reactive','C1  Spatial','Repeat visits','C2  Predictive'],['#b5c7cd','#9ad6ff','#87efbf','#ffcb85'])):
    y=144+43*i
    svg.append(f'<text x="26" y="{y+5}">{label}</text>')
    for x,land,title in [(173,'standard','Standard landscape'),(482,'clustered','Three fixed patches')]:
        if i==0:
            svg.append(f'<text x="{x}" y="106" font-weight="bold">{title}</text>')
        value=sum(int(r['extinct']) for r in rep if r['landscape']==land and r['arm']==arm)
        svg.append(f'<rect x="{x}" y="{y-10}" width="{5*value}" height="20" rx="3" fill="{color}"/>')
        svg.append(f'<text x="{x+5*value+9}" y="{y+5}">{value}%</text>')
svg.append('</g></svg>')
(base/'extinction.svg').write_text('\n'.join(svg)+'\n')
