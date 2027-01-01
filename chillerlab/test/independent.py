"""Independent check, written from the published equations without the app's code.
Recomputes a year for a single-chiller-group plant with (a) simple approach and (b) fixed-speed Merkel tower."""
import json,math,sys
d=json.load(open(sys.argv[1])); CP=4.186; KW=3.51685
def pws(t):
    k=t+273.15; return math.exp(-5800.2206/k+1.3914993-.048640239*k+4.1764768e-5*k*k-1.4452093e-8*k**3+6.5459673*math.log(k))
def W(t,P=101325.): p=pws(t); return .621945*p/(P-p)
def hs(t): return 1.006*t+W(t)*(2501+1.86*t)
def ntu(wb,a,r,lg):
    s=0
    for f in (.1,.4,.6,.9):
        x=hs(wb+a+f*r)-hs(wb)-CP*lg*f*r
        if x<=0: return 1e9
        s+=1/x
    return CP*r*s/4
def rate(z,plr,t):
    L=[25,50,75,100]; R=z['part']+[z['rate']]; x=max(25,plr)
    for i in range(3):
        if x<=L[i+1]+1e-9: r=R[i]+(R[i+1]-R[i])*(x-L[i])/25; break
    return r*(1+(t-z['temp'])*z['powerSlope']/100)
def cap(z,t): return z['tr']*(1-max(0,t-z['temp'])*z['slope']/100)
def stage(z,q,t):  # equal loading, stage-up threshold, all units duty
    c=cap(z,t); n=next((k for k in range(1,z['qty']+1) if k*c*z['stage']/100>=q-1e-9),z['qty'])
    while n>1 and q/(n*c)*100<z['min']: n-=1
    return n,c
out={}
for name in('simple','tower'):
    z=d[name]; E=dict(ch=0,chw=0,cw=0,fan=0,evap=0); K=None
    if name=='tower': T=z['tower']; K=ntu(T['wb'],T['ap'],T['range'],T['lg'])
    cache={}
    for m,h,pct,db,wb in d['profile']:
        q=d['load']*pct/100
        if q==0: continue
        key=(pct,wb,db)
        if key not in cache:
            if name=='simple':
                t=max(z.get('ecwtMin',20),wb+z['approach']); n,c=stage(z,q,t); p=q/(n*c)*100
                r=rate(z,max(p,z['min']),t)*(1+z['cycle']/100 if p<z['min'] else 1); ch=q*r
                e=(KW*q+ch)*3600*z['evap']/100/2440/1000
                cache[key]=(ch,n*z['chw'],n*z['cw'],n*z['fan'],e)
            else:
                best=None
                for n in range(1,z['qty']+1):       # fixed control: flow follows running chillers, cells chosen inside flow limits
                    flow=n*z['tr']*T['flowTR']
                    for cells in range(1,T['cells']+1):
                        cf=flow/(cells*T['cellFlow'])
                        if cf*100<T['minCell']-1e-6 or cf*100>T['maxCell']+1e-6: continue
                        kk=K*cf**-T['exp']; lg=T['lg']*cf; t=wb+3; ch=q*z['rate']
                        for _ in range(40):
                            r=(KW*q+ch)/(CP*flow); lo,hi=1e-3,40
                            for _ in range(34):
                                a=(lo+hi)/2
                                if ntu(wb,a,r,lg)>kk: lo=a
                                else: hi=a
                            t2=max(T['floor'],wb+a); c=cap(z,t2)
                            if q>n*c+1e-6: ch=None; break
                            p=q/(n*c)*100; cyc=p<z['min']
                            if cyc and n>1: ch=None; break
                            c2=q*rate(z,max(p,z['min']),t2)*(1+z['cycle']/100 if cyc else 1)
                            if abs(c2-ch)<1e-5: ch=c2; break
                            ch=c2
                        if ch is None or t2+r>T['maxHot']: continue
                        over=q>n*c*z['stage']/100+1e-7
                        order=(1e4-n*100 if over else n*100)
                        kw=ch+n*(z['chw']+z['cw'])+cells*T['fan']
                        # air-side moisture balance
                        wi=max(0,((2501-2.326*wb)*W(wb)-1.006*(db-wb))/(2501+1.86*db-4.186*wb)); tgt=1.006*db+wi*(2501+1.86*db)+lg*CP*r
                        lo,hi=0,80
                        for _ in range(45):
                            x=(lo+hi)/2
                            if hs(x)-(W(x)-wi)*CP*t2<tgt: lo=x
                            else: hi=x
                        v=(order,kw,(ch,n*z['chw'],n*z['cw'],cells*T['fan'],(W(lo)-wi)/lg*flow*3.6))
                        if best is None or v[:2]<best[:2]: best=v
                cache[key]=best[2] if best else None
        v=cache[key]
        if v is None: E['gap']=E.get('gap',0)+1; continue
        for k,x in zip(('ch','chw','cw','fan','evap'),v): E[k]+=x*h
    a=d['app'][name]
    print(name,{k:(round(E[k]),round(a[k]),f"{(a[k]/E[k]-1)*100:+.3f}%") for k in('ch','chw','cw','fan','evap')},'gap',E.get('gap',0),'total',f"{(sum(a[k] for k in('ch','chw','cw','fan'))/sum(E[k] for k in('ch','chw','cw','fan'))-1)*100:+.4f}%")
