// brute-force check of the minimum-kW dispatch for the 800 + 400 TR plant
const E=require('./extract.js')(__dirname+'/../src/app.html','solve,prepare,towerDemo');const s={...E.towerDemo().scenarios[0],tower:undefined,mode:'optimal'};let worst=0;
const G=[s,s.extra[0]];const rate=(g,p,t)=>{const L=[25,50,75,100],R=[...g.part,g.rate],x=Math.max(25,p);const i=Math.min(2,Math.floor((x-25)/25));return (R[i]+(R[i+1]-R[i])*(x-L[i])/25)*(1+(t-g.temp)*g.powerSlope/100)};
for(const wb of [18,23,27])for(let q=90;q<=1180;q+=37){const t=Math.max(20,wb+3.5);let b=1e9;const f=(g,x)=>x<=0?0:(x>g.tr*(1-Math.max(0,t-31)*.005)+1e-9||x<g.tr*.2-1e-9)?1e9:x*rate(g,100*x/g.tr,t)+g.chw+g.cw+g.fan;
for(let x=0;x<=q+1e-9;x+=q/6000)b=Math.min(b,f(G[0],x)+f(G[1],q-x<1e-7?0:q-x));const v=E.solve(E.prepare(s,{db:35,wb}),q);if(b<1e8)worst=Math.max(worst,v.kw-b,(b-v.kw)>.05?b-v.kw:0)}
console.log('largest excess over brute force',worst.toFixed(4),'kW');process.exit(worst>.06?1:0);
