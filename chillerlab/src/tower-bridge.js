
var transferBar=document.createElement('div');transferBar.className='ct-transfer no-print';
transferBar.style.cssText='position:sticky;top:0;z-index:99;background:#e7f3f0;border-bottom:1px solid #8bad9e;padding:10px 14px;display:flex;flex-wrap:wrap;align-items:center;gap:10px;color:#173c34;font:14px system-ui';
var transferButton=document.createElement('button');transferButton.type='button';transferButton.textContent='Use design in ChillerLab';transferButton.style.cssText='background:#126b66;color:white;border:0;border-radius:6px;padding:10px 14px;font:600 14px system-ui';
var transferMsg=document.createElement('span');transferMsg.textContent='Review the design in ChillerLab before applying. Initial values are illustrative.';
transferBar.append(transferButton,transferMsg);document.body.prepend(transferBar);
transferButton.addEventListener('click',function(){
  if(Object.keys(bad).length){transferMsg.textContent='Correct invalid input fields first.';return;}
  resolveInputs();var r=merkel(S.twb,S.app,S.rng,S.lg,pressureAtAltitude(S.alt));
  if(!r.feasible||S.tdb<S.twb||!(S.flow>0)||!(S.lg>0)){transferMsg.textContent='Correct the design duty, dry/wet bulb or L/G before transfer.';return;}
  flushSave();
  parent.postMessage({type:'ct-transfer',design:{wb:S.twb,ap:S.app,range:S.rng,lg:S.lg,exp:S.m,alt:S.alt,flow:S.flow,fan:S.fanP===null?null:fanInputKW(1),minFan:S.spdMin,floor:S.cwtMin,coc:S.cyc,drift:S.drift,k:r.KaVL}},'*');
});
window.addEventListener('message',function(e){
 if(e.source!==parent||!e.data)return;
 if(e.data.type==='ct-status'){transferMsg.textContent=String(e.data.message);}
 if(e.data.type==='ct-city'){
   var q=snapshot();Object.assign(q.S,e.data.design);restore(q);flushSave();
   transferMsg.textContent=String(e.data.label);
 }
 if(e.data.type==='ct-load'){
   var d=snapshot(),c=e.data.chiller;d.S=Object.assign({},d.S,e.data.design,{flowMode:'flow',lgMode:'direct'});
   if(c){d.S.cap=c.cap;d.chl=c.chl;}
   restore(d);flushSave();
   transferMsg.textContent='Scenario tower design loaded'+(c?' with its chiller table (Chiller + fan tab).':'. The chiller table was not loaded because this scenario has more than one water-cooled group.');
 }
});
