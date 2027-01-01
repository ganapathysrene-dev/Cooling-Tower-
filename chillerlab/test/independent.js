const E=require('./extract.js')(__dirname+'/../src/app.html','calculate,towerDemo,cityProfile,shapeLoads,buildingProfiles,defaults');
const st=E.towerDemo(),p=st.project,z={...st.scenarios[1],mode:'equal'};
p.load=p.full=p.critical=1120;   // margin so that every hour is feasible
p.profile=E.shapeLoads(E.cityProfile(process.argv[2]||'432950',E.buildingProfiles.office.loads),'office');
const simple={...z,tower:undefined},tower={...z,tower:{...z.tower,control:'fixed',minFan:100,minFlow:100}};
const pick=r=>{if(r.a.gap||r.a.miss)console.error('gap',r.a.gap,r.a.miss);return Object.fromEntries(['ch','chw','cw','fan','evap'].map(k=>[k,r.a[k]]))};
require('fs').writeFileSync('/tmp/ind.json',JSON.stringify({load:p.load,profile:p.profile,simple,tower,app:{simple:pick(E.calculate(simple,p)),tower:pick(E.calculate(tower,p))}}));
