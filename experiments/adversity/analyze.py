"""Run python3 experiments/adversity/analyze.py after generating runs.csv."""
from pathlib import Path
from statistics import mean, stdev
import csv

folder=Path(__file__).parent
with (folder/'runs.csv').open() as stream:
    raw=list(csv.DictReader(stream))
data={}
for row in raw:
    seed=int(row['seed'])
    k=(seed,float(row['rate']),int(row['volatility']),row['policy'])
    assert k not in data
    data[k]={a:float(v) for a,v in row.items() if a!='policy' and v}
    r=data[k]
    assert r['final']==18+r['births']-r['deaths']
    assert 0<=r['memoryFlips']<=r['experiencedOffers']<=r['offers']
    if k[-1]=='fixed':
        assert r['lessons']==r['memoryFlips']==0
seeds=sorted(set(k[0] for k in data))
assert len(seeds)==100 and len(data)==1800
rates=[5,2.5]
vols=[0,50,100]
policies=['fixed','general','contextual']
def sample(rate,vol,policy,key='meanPopulation'):
    return [data[seed,rate,vol,policy][key] for seed in seeds]
def difference(x,y):
    return [a-b for a,b in zip(x,y)]
def effect(r,v,b='contextual',a='fixed',key='meanPopulation'):
    return difference(sample(r,v,b,key),sample(r,v,a,key))
def average(vectors):
    return [mean(v) for v in zip(*vectors)]
def interval(x):
    m=mean(x)
    half=1.984217*stdev(x)/len(x)**.5
    return m,m-half,m+half
def show(x):
    return '%+.3f [%+.3f, %+.3f]'%interval(x)
with (folder/'summary.csv').open('w',newline='') as stream:
    out=csv.writer(stream)
    out.writerow(['food','volatility','policy','mean_cells','delta_vs_fixed','low95','high95','mean_low','mean_final','extinctions','seconds_below_five','offers','experienced_offers','memory_flips'])
    for r in rates:
        for v in vols:
            for p in policies:
                get=lambda k:sample(r,v,p,k)
                out.writerow([r,v,p,*[round(x,5) for x in [mean(get('meanPopulation')),*interval(effect(r,v,p)),mean(get('minimum')),mean(get('final')),sum(get('extinct')),mean(get('secondsBelowFive')),sum(get('offers')),sum(get('experiencedOffers')),sum(get('memoryFlips'))]]])
for r in rates:
    for v in vols:
        print(r,v,'contextual vs fixed',show(effect(r,v)),'general vs fixed',show(effect(r,v,'general')))
for b,a in [('contextual','fixed'),('general','fixed'),('contextual','general')]:
    for metric in ['meanPopulation','secondsBelowFive','extinct']:
        d=lambda r,v:effect(r,v,b,a,metric)
        print(b,a,metric,'overall',show(average([d(r,v) for r in rates for v in vols])),
          'volatility interaction',show(average([difference(d(r,100),d(r,0)) for r in rates])),
          'scarcity interaction',show(average([difference(d(2.5,v),d(5,v)) for v in vols])))
for p in policies:
    rows=[x for k,x in data.items() if k[-1]==p]
    print(p, {k:sum(x[k] for x in rows) for k in ['offers','experiencedOffers','memoryFlips','contextFlips','extinct']},'worlds with flips',sum(x['memoryFlips']>0 for x in rows))

# Illustrate within-seed effects using one common horizontal axis.
svg=['<svg xmlns="http://www.w3.org/2000/svg" width="900" height="492" viewBox="0 0 900 492" font-family="sans-serif"><rect width="900" height="492" rx="16" fill="#0e1c22"/>']
def label(x,y,text,size=15,color='#e6f4f0',anchor='start'):
    svg.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" text-anchor="{anchor}">{text}</text>')
def line(x,y,b,t,color,width=1):
    svg.append(f'<path d="M{x} {y} L{b} {t}" stroke="{color}" stroke-width="{width}"/>')
def pos(value):return 481+735*value
label(32,40,'What did learning add to the average population?',24)
label(32,69,'Mean paired change in living cells vs fixed behaviour · 100 seeds · 95% intervals',16,'#aec5c7')
label(32,107,'Food/s',14)
label(106,107,'Volatility',14)
for x in [-.4,-.2,0,.2,.4]:
    line(pos(x),119,pos(x),410,'#afc0c3' if x==0 else '#29404b')
    label(pos(x),435,f'{x:+.1f}' if x else '0',14,'#c8d6de','middle')
colors=['#ffa965','#76e3c5']
for j,p in enumerate(['general','contextual']):
    label(32+j*195,469,'●  '+p.capitalize(),16,colors[j])
    for i,(r,v) in enumerate((r,v) for r in rates for v in vols):
        y=140+i*49+j*14
        if j==0:
            label(32,y+12,r)
            label(115,y+12,str(v)+'%')
        m,l,h=interval(effect(r,v,p))
        line(pos(l),y,pos(h),y,colors[j],2.6)
        svg.append(f'<circle cx="{pos(m)}" cy="{y}" r="5" fill="{colors[j]}"/>')
line(30,270,868,270,'#48646c')
label(870,469,'Positive values favour learning',14,'#aec5c7','end')
(folder/'effects.svg').write_text(''.join(svg)+'</svg>')

with (folder/'followup.csv').open() as stream:
    follow=list(csv.DictReader(stream))
assert len(follow)==400
fresh=sorted({int(r['seed']) for r in follow})
assert len(fresh)==100 and not set(fresh).intersection(seeds)
by={(int(r['seed']),int(r['radius']),r['policy']):r for r in follow}
def extra(radius,key,policy='contextual'):
    return [float(by[i,radius,policy][key]) for i in fresh]
def contrast(radius,key='meanPopulation'):
    return difference(extra(radius,key),extra(radius,key,'fixed'))
for radius in [35,100]:
    print(radius,show(contrast(radius)),[sum(extra(radius,k)) for k in ['offers','experiencedOffers','memoryFlips','extinct']],sum(extra(radius,'extinct','fixed')))
print('radius interaction',show(difference(contrast(100),contrast(35))))
