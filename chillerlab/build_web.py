"""Builds chillerlab/index.html: ChillerLab with the cooling tower dashboard embedded.
Usage: python3 build_web.py   (reads the dashboard from ../index.html)"""
import sys,base64,pathlib
here=pathlib.Path(__file__).parent
t=(pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else here.parent/'index.html').read_text(encoding='utf8')
def R(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
R('<link rel="manifest" href="manifest.webmanifest">','')
R("function store(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e){ return false; } }","function store(k,v){ window.__ctSaved[k]=v; parent.postMessage({type:'ct-store',key:k,value:v},'*'); return true; }")
R("function load(k){ try { return JSON.parse(localStorage.getItem(k)); } catch (e){ return null; } }","function load(k){ return window.__ctSaved[k] || null; }")
a=t.index("// Service worker — enables offline use"); b=t.index("\n}\n",a)+3; t=t[:a]+t[b:]
# inside the Android app, blob downloads, window.print and web links do nothing, so hand them to the host
R("function csvDownload(name, lines){","function csvDownload(name, lines){\n  if (window.__ctHost){ parent.postMessage({type:'ct-save', name:name, data:'\\ufeff' + lines.join('\\r\\n')}, '*'); return; }")
R("$('chTpl').addEventListener('click', function(){","$('chTpl').addEventListener('click', function(){\n  if (window.__ctHost){ parent.postMessage({type:'ct-save', name:'chiller-matrix-template.xlsx', data:CH_TPL, base64:true}, '*'); return; }")
assert t.count("window.print();")==2; t=t.replace("window.print();","printPage();")
R("function csvDownload(name, lines){","""function printPage(){
  if (!window.__ctHost){ window.print(); return; }
  if (towerDirty) updateTower(); updatePlant(); redrawAll();
  requestAnimationFrame(function(){ requestAnimationFrame(function(){
    Array.prototype.forEach.call(document.querySelectorAll('input'), function(i){ if (i.type === 'checkbox' || i.type === 'radio') i.toggleAttribute('checked', i.checked); else if (i.type !== 'file') i.setAttribute('value', i.value); });
    Array.prototype.forEach.call(document.querySelectorAll('option'), function(o){ o.toggleAttribute('selected', o.selected); });
    var c = document.documentElement.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll('script, .ct-transfer'), function(x){ x.remove(); });
    parent.postMessage({type:'ct-print', title:document.title, html:'<!DOCTYPE html>' + c.outerHTML}, '*');
  }); });
}
document.addEventListener('click', function(e){
  var a = e.target.closest && e.target.closest('a[href^="http"]');
  if (a && window.__ctHost){ e.preventDefault(); parent.postMessage({type:'ct-open', url:a.href}, '*'); }
});
function csvDownload(name, lines){""")
bridge=(here/'src/tower-bridge.js').read_text(encoding='utf8')
i=t.rindex('})();',0,t.rindex('</script>')); t=t[:i]+bridge+t[i:]   # inside the dashboard's own scope
app=(here/'src/app.html').read_text(encoding='utf8')
assert app.count('@@TOWER_DASHBOARD@@')==1
out=app.replace('@@TOWER_DASHBOARD@@',base64.b64encode(t.encode()).decode())
(here/'index.html').write_text(out,encoding='utf8'); print('chillerlab/index.html',len(out))
