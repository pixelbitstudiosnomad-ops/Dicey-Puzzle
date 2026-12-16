const C=require('../site/core.js'),L=require('../site/levels.json');const u=new Set();let bad=0;const by={};
L.forEach((l,i)=>{const p=C.parse(l),r=C.solve(p);if(l.id!==i+1||!r||r.d!==l.par||l.moves<=l.par)bad++;u.add(JSON.stringify([l.map,l.n,l.die]));
const b=Math.ceil(l.id/100);(by[b]??={par:0,n:0,it:0,max:0});by[b].par+=l.par;by[b].n++;by[b].max=Math.max(by[b].max,l.par);by[b].it+=p.items.length>0});
console.log('levels',L.length,'unique',u.size,'bad',bad);for(const b in by)console.log(b,'avg par',(by[b].par/by[b].n).toFixed(1),'max',by[b].max,'with tokens',by[b].it);
console.log(L.slice(3,14).map(l=>l.id+':'+l.map.join('/')+' n'+l.n+' par'+l.par).join('\n'))

let weak=0;L.forEach((l,i)=>{if(!!l.hard!==(l.id%6===0))weak++;if(l.hard&&l.par<Math.max(...L.slice(i-5,i).map(x=>x.par))+2)weak++;});
console.log('hard levels',L.filter(l=>l.hard).length,'hard ones not clearly harder',weak);
console.log(L.slice(0,60).map(l=>l.par+(l.hard?'*':'')).join(' '));
if(bad||weak||u.size!==L.length){console.error('Level check failed');process.exit(1);}
