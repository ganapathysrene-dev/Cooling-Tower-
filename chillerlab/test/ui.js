// Drives the built app as the Android host would. Run: node test/ui.js
const {chromium}=require('playwright');const fs=require('fs');
const U='file://'+__dirname+'/../index.html';let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true});const p=await c.newPage();
const errs=[],host=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await p.exposeFunction('__h',(...a)=>{host.push(a)});
await p.addInitScript(()=>{if(window===top)window.ChillerHost={save:(n,d)=>__h('save',n,d),saveBase64:(n,d)=>__h('save64',n,d),printPage:()=>__h('print',document.querySelector('#paper').innerHTML),printHtml:(t,h)=>__h('printHtml',t,h),open:u=>__h('open',u)}});
const shot=n=>p.screenshot({path:__dirname+'/../shots/'+n+'.png'});fs.mkdirSync(__dirname+'/../shots',{recursive:true});
const act=a=>p.evaluate(a=>{const e=document.createElement('button');e.dataset.do=a;document.body.append(e);e.click();e.remove()},a);
await p.goto(U+'?example=tower#overview');
for(const h of ['overview','scenarios','compare','cases','dispatch','tower','towerDesign','profile','energy','capacity','validation','guide']){await act('page:'+h);await p.waitForTimeout(h=='towerDesign'?900:150);const w=await p.evaluate(()=>document.documentElement.scrollWidth);ok(w<=412,h+' fits width '+w);}
// city weather with shape
await act('cityWeather');await p.selectOption('[name=city]','432790');await p.selectOption('[name=cityTemplate]','office');ok(await p.inputValue('[name=shape]')=='office','shape follows building');await p.click('#editForm [type=submit]');await p.waitForTimeout(3500);
await act('page:profile');await shot('profile');
await act('page:cases');await shot('cases_empty');await act('caseStandard');await p.waitForSelector('.caseTrack',{timeout:60000});await p.waitForTimeout(200);await shot('cases');await p.screenshot({path:__dirname+'/../shots/cases_full.png',fullPage:true});
const rows=await p.$$eval('.caseTable tbody tr',r=>r.slice(0,4).map(x=>x.innerText.replace(/\s+/g,' ')));console.log(rows.join('\n'));
await act('caseAdd');await p.fill('[name=name]','Bengaluru hospital');await p.selectOption('[name=city]','432950');await p.selectOption('[name=building]','hospital');await p.fill('[name=extra]','25');await shot('case_editor');await p.click('#editForm [type=submit]');await p.waitForFunction(()=>document.querySelectorAll('.caseBar').length==5,{timeout:60000});
await act('caseCSV');await act('casePrint');await p.waitForTimeout(200);ok(host.some(h=>h[1]=='annual-cases.csv')&&host.some(h=>h[0]=='print'&&h[1].includes('Annual cases')),'cases CSV and print reach host');
// dashboard bridge
await act('page:towerDesign');await p.waitForTimeout(1200);let f=p.frames().find(x=>x!==p.mainFrame());
await act('choose:2');await act('page:towerDesign');await p.waitForTimeout(1200);f=p.frames().find(x=>x!==p.mainFrame());
await p.click('[data-do=ctLoad]');await p.waitForTimeout(500);const tm=await f.textContent('.ct-transfer');ok(tm.includes('with its chiller table'),'single-group scenario loads chiller table: '+tm);
await f.evaluate(()=>{document.querySelector('.tabs, body');document.getElementById('chTpl').click();document.getElementById('pj-report').click();document.getElementById('rp-print').click()});await p.waitForTimeout(700);
ok(host.some(h=>h[0]=='save64'),'xlsx template reaches host');const pr=host.find(h=>h[0]=='printHtml');ok(!!pr&&pr[2].includes('report-mode')&&!pr[2].includes('<script'),'duty report reaches host');if(pr)fs.writeFileSync(__dirname+'/../shots/duty.html',pr[2]);
await f.evaluate(()=>{document.getElementById('rp-close').click();document.querySelector('a[href*=linkedin]').click()});await p.waitForTimeout(200);ok(host.some(h=>h[0]=='open'),'link reaches host');
await f.evaluate(()=>{document.querySelector('#lgCsvBtn').click()});await p.waitForTimeout(100);ok(host.some(h=>h[0]=='save'&&/\.csv$/.test(h[1])&&h[1]!='annual-cases.csv'),'dashboard CSV reaches host');
await f.evaluate(()=>{const n=document.getElementById('pj-name');n.value='Proj A';document.getElementById('pj-save').click()});await p.waitForTimeout(300);
await f.click('.ct-transfer button');await p.waitForSelector('#editForm [name=flowTR]');ok(Math.abs(+await p.inputValue('[name=flowTR]')-.196)<.002,'transfer keeps flow per TR '+await p.inputValue('[name=flowTR]'));await p.click('#editForm [type=submit]');await p.waitForTimeout(2500);
await act('backup');await p.waitForTimeout(100);const bk=host.filter(h=>h[1]=='chillerlab-backup.json').pop()[2];const J=JSON.parse(bk);ok(J.cases.length==5&&J.dashboard['coolingtower.projects'][0].name=='Proj A','backup holds cases and dashboard projects');fs.writeFileSync('/tmp/bk.json',bk);
// scenario editor: NPLV + typical
await act('edit:2');await p.evaluate(()=>document.querySelector('.bankForm').open=true);await p.selectOption('[name$=_method]','nplv');await p.fill('[name$=_p25]','0.40');await p.fill('[name$=_p50]','0.38');await p.fill('[name$=_p75]','0.46');await p.locator('[name$=_method]').scrollIntoViewIfNeeded();await shot('nplv');await p.click('#editForm [type=submit]');await p.waitForTimeout(2500);
const z=await p.evaluate(()=>JSON.parse(localStorage.getItem('chillerlab.tower.v1')).scenarios.find(x=>x.id==2));console.log('NPLV->',z.nplv,z.part);ok(Math.abs(z.part[0]-.40/(1+(19-31)*.015))<1e-4,'NPLV converted');
await act('edit:2');ok(await p.inputValue('[name$=_method]')=='nplv'&&await p.inputValue('[name$=_p50]')=='0.38','NPLV round trip');await act('close');
// restore in blank study, and 1.4 backup
const p2=await c.newPage();p2.on('pageerror',e=>errs.push('p2 '+e.message));await p2.goto(U);await p2.screenshot({path:__dirname+'/../shots/blank.png'});await p2.click('#bar [data-do=restoreOnly]');await p2.setInputFiles('[name=file]','/tmp/bk.json');await p2.check('#editForm [type=checkbox]');await p2.click('#editForm [type=submit]');await p2.waitForTimeout(4000);ok((await p2.textContent('#view')).includes('Plant overview'),'backup restores');
if(fs.existsSync('/tmp/bk14.json')){await p2.evaluate(()=>{const e=document.createElement('button');e.dataset.do='data';document.body.append(e);e.click()});await p2.setInputFiles('[name=file]','/tmp/bk14.json');await p2.check('#editForm [type=checkbox]');await p2.click('#editForm [type=submit]');await p2.waitForTimeout(1500);ok((await p2.textContent('#view')).includes('800 + 400'),'1.4 backup restores');}
ok(!errs.length,'no page errors '+errs.join(' | '));await b.close();process.exit(fails?1:0)})().catch(e=>{console.log('CRASH',e.message);process.exit(2)});
