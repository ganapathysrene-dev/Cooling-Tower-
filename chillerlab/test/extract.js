const fs=require('fs');
module.exports=(file,names)=>{const t=fs.readFileSync(file,'utf8');const a=t.indexOf('// src/tower.mjs'),b=t.indexOf('// src/help.mjs');const m={exports:{}};
new Function('module','TextDecoder','atob',t.slice(a,b)+';module.exports={'+names+'}')(m,TextDecoder,atob);return m.exports}
