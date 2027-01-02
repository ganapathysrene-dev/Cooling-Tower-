// City selection sizes the cooling tower. Run: node test/city.js
const {chromium}=require('playwright');const fs=require('fs');const U='file://'+__dirname+'/../index.html';let fails=0;
const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};const near=(a,b,t=.02)=>Math.abs(a-b)<=t;
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true});const errs=[];
const open=async u=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());await p.goto(u);return p};
const act=(p,a)=>p.evaluate(a=>{const e=document.createElement('button');e.dataset.do=a;document.body.append(e);e.click();e.remove()},a);
const st=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);fs.mkdirSync(__dirname+'/../shots',{recursive:true});
const shot=(p,n)=>p.screenshot({path:__dirname+'/../shots/'+n+'.png'});
const K='chillerlab.tower.v1';let p=await open(U+'?example=tower#overview');
await act(p,'cityWeather');const ids=await p.$$eval('[name=city] option',o=>o.map(x=>x.value).filter(Boolean));
// preview for every station at every level
let bad=[];for(const id of ids)for(const l of ['0','1','2']){await p.selectOption('[name=city]',id);await p.selectOption('[name=towerLevel]',l);const t=await p.textContent('#cityTowerInfo');if(!/Required KaV\/L[\d.]+ at L\/G/.test(t)||/NaN|undefined|—/.test(t))bad.push(id+'/'+l+' '+t.slice(0,120))}
ok(ids.length==24&&!bad.length,'all 24 cities give a complete tower at 3 levels '+bad.join(';'));
await p.selectOption('[name=towerLevel]','0');await p.selectOption('[name=city]','432790');await p.locator('#cityTowerInfo').scrollIntoViewIfNeeded();await shot(p,'city_dialog');
ok(await p.evaluate(()=>document.querySelector('#editForm').scrollWidth<=412),'dialog fits phone');
await p.click('#editForm [type=submit]');await p.waitForTimeout(3500);let j=await st(p,K),t=j.scenarios[0].tower;
ok(j.scenarios.filter(z=>z.tower&&z.cool=='Water').every(z=>z.tower.wb==29.2&&z.tower.alt==15.8&&z.tower.city=='432790'),'Chennai design point in every scenario');
const Z=j.scenarios.find(z=>!z.matrix&&z.cool=='Water'&&!(z.extra||[]).length);
if(Z){const e=Z.tower.wb+Z.tower.ap,k=Z.rate*(1+(e-Z.temp)*Z.powerSlope/100);ok(near(Z.tower.range,(3.51685+k)/(4.186*Z.tower.flowTR)),'range from heat balance '+Z.tower.range);ok(near(Z.tower.cells*Z.tower.cellFlow,Z.tower.flowTR*Z.tr*(Z.qty-Z.spare),.05),'flow from duty chillers')}
const spill=await p.evaluate(()=>document.documentElement.scrollWidth);ok(spill<=412,'page fits');
await act(p,'page:tower');await p.waitForTimeout(600);await shot(p,'tower_city');ok((await p.textContent('#view')).includes('Sized for Chennai')&&await p.inputValue('#twWB')=='29.2','tower page opens at the city design wet bulb');
ok(!/NaN/.test(await p.textContent('#twLive')),'operating point solved: '+(await p.textContent('#twLive')).slice(0,90));
// tower settings form
await act(p,'editTower');await p.selectOption('[name=tcity]','432950');ok(await p.inputValue('#editForm [name=wb]')=='23.7'&&await p.inputValue('#editForm [name=alt]')=='921','tower form fills for Bengaluru');ok((await p.textContent('#towerCityInfo')).includes('still uses the project weather for Chennai'),'weather mismatch is stated');await shot(p,'tower_form');
await p.fill('#editForm [name=wb]','25');ok(await p.inputValue('[name=tcity]')=='','manual wet bulb clears the city');await act(p,'close');
// changing chiller size resizes flow
const id=j.scenarios.find(z=>z.cool=='Water').id,f0=j.scenarios.find(z=>z.id==id).tower;await act(p,'edit:'+id);await p.evaluate(()=>document.querySelector('.bankForm').open=true);const q=p.locator('[name$=_tr]').first();const tr=+await q.inputValue();await q.fill(String(tr+100));await p.click('#editForm [type=submit]');await p.waitForTimeout(3000);j=await st(p,K);const f1=j.scenarios.find(z=>z.id==id).tower;ok(f1.cells*f1.cellFlow>f0.cells*f0.cellFlow+10,'larger chiller resizes tower flow');
// cases: resized vs kept tower
await act(p,'page:cases');await act(p,'caseCities');await p.waitForFunction(()=>document.querySelectorAll('.caseBar').length==5,{timeout:90000});ok((await p.textContent('#view')).includes('tower sized for Bengaluru')&&!(await p.textContent('.caseBars')).includes('No result'),'five-city cases each get their own tower');console.log((await p.$$eval('.caseBar .row',r=>r.map(x=>x.innerText.replace(/\s+/g,' ')))).join(' | '));await shot(p,'cases_city');
// dashboard
await act(p,'page:towerDesign');await p.waitForTimeout(1500);let f=p.frames().find(x=>x!==p.mainFrame());const tw=()=>f.evaluate(()=>['twb','tdb','alt'].map(k=>document.querySelector('[id^=in-'+k+'-]').value).join());ok((await tw()).startsWith('29.2,34.1'),'unused dashboard opens on project city '+await tw());await p.selectOption('[name=ctCity]','431280');await p.waitForTimeout(500);ok((await tw())=='26.5,31.9,531','dashboard fills for Hyderabad '+await tw());await shot(p,'dash_city');
// untick keeps towers
await act(p,'cityWeather');await p.selectOption('[name=city]','432950');await p.uncheck('[name=sizeTower]');await p.click('#editForm [type=submit]');await p.waitForTimeout(3500);j=await st(p,K);ok(j.project.weatherCity=='432950'&&j.scenarios.find(z=>z.id==id).tower.city=='432790','unticked: weather changes, tower kept');
// simple scenarios (default sample) become sized; air-cooled untouched
p=await open(U+'?example=1200#overview');await act(p,'cityWeather');await p.selectOption('[name=city]','433600');const inf=await p.textContent('#cityTowerInfo');ok(inf.includes('no ASHRAE record'),'Madurai states weather-year basis');await p.click('#editForm [type=submit]');await p.waitForTimeout(4000);j=await st(p,'chillerlab.demo.v2');ok(j.scenarios.every(z=>[z,...z.extra||[]].some(g=>g.cool=='Water')?z.tower?.city=='433600':!z.tower),'simple scenarios sized, air-cooled untouched');
await act(p,'page:validation');await shot(p,'valid');
await p.reload();await p.waitForTimeout(3000);ok((await p.textContent('#view')).length>200,'saved study reopens');
ok(!errs.length,'no page errors '+errs.join(' | '));await b.close();process.exit(fails?1:0)})().catch(e=>{console.log('CRASH',e.message);process.exit(2)});
