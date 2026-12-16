/* Dice puzzle rules and solver. No drawing, no browser code: the game, the level
   builder and any future server can all share this file.

   LEVEL FORMAT
   { "id":12, "map":["S.R","..T"], "n":5, "die":[1,3,2], "par":6, "moves":9 }
   map : S start, T target, X start and target on one box, . grass, space = gap
         R spin token, F flip token, K key (every key is needed before the target opens)
   n   : number that must face up on the target
   die : starting [top, right face, left face]; opposite faces sum to 7
   par : fewest rolls possible;  moves : rolls the player is given
   Grid x runs down-right on screen, y runs down-left. Spin and flip cost no roll. */
(function (root) {
const DIRS = [{x:0,y:-1,name:'up-right'},{x:1,y:0,name:'down-right'},{x:0,y:1,name:'down-left'},{x:-1,y:0,name:'up-left'}];
const turn = ([t,r,l],k) => k===0?[l,r,7-t] : k===1?[7-r,t,l] : k===2?[7-l,r,t] : [r,7-t,l];
const spin = ([t,r,l]) => [t,7-l,r];      // quarter turn clockwise seen from above
const flip = ([t,r,l]) => [7-t,r,7-l];    // upside down
// All 24 ways a die can sit, found by rolling from the first one.
const ORI=[[1,3,2]], at=new Map([['1,3,2',0]]);
for(let i=0;i<ORI.length;i++)for(const o of[0,1,2,3].map(k=>turn(ORI[i],k)).concat([spin(ORI[i])]))
  if(!at.has(''+o)){at.set(''+o,ORI.length);ORI.push(o);}
const ori=d=>at.get(''+d);
const TURN=ORI.map(o=>[0,1,2,3].map(k=>ori(turn(o,k)))), SPIN=ORI.map(o=>ori(spin(o))), FLIP=ORI.map(o=>ori(flip(o)));
const bits=m=>{let c=0;while(m){m&=m-1;c++}return c};

function parse(lv){
  const H=lv.map.length,W=Math.max(...lv.map.map(r=>r.length)),N=W*H;
  const L={id:lv.id,W,H,N,n:lv.n,par:lv.par,moves:lv.moves,ok:new Uint8Array(N),items:[],itemAt:new Int8Array(N).fill(-1),ori:ori(lv.die||[1,3,2]),start:0,target:0};
  lv.map.forEach((row,y)=>[...row].forEach((c,x)=>{
    if(c===' ')return;const i=y*W+x;L.ok[i]=1;
    if(c==='S'||c==='X')L.start=i;if(c==='T'||c==='X')L.target=i;
    if('RFK'.includes(c)){L.itemAt[i]=L.items.length;L.items.push({i,t:c});}
  }));
  return prep(L);
}
function prep(L){
  L.m={R:0,F:0,K:0};L.items.forEach((it,j)=>L.m[it.t]|=1<<j);
  L.next=[];
  for(let i=0;i<L.N;i++){const x=i%L.W,y=(i/L.W)|0;
    L.next.push(DIRS.map(d=>{const a=x+d.x,b=y+d.y;return a>=0&&b>=0&&a<L.W&&b<L.H&&L.ok[b*L.W+a]?b*L.W+a:-1}));}
  return L;
}
const begin=L=>({i:L.start,o:L.ori,m:0,su:0,fu:0});
const isWin=(L,s)=>s.i===L.target&&ORI[s.o][0]===L.n&&(s.m&L.m.K)===L.m.K;
// Returns the new state, or null if the action is not allowed.
function act(L,s,a){
  if(a<4){const i=L.next[s.i][a];if(i<0)return null;const j=L.itemAt[i];return{...s,i,o:TURN[s.o][a],m:j<0?s.m:s.m|1<<j};}
  // L.extra / L.extraF: bought spins and flips already put into play on this try
  if(a===4)return bits(s.m&L.m.R)+(L.extra||0)>s.su?{...s,o:SPIN[s.o],su:s.su+1}:null;
  return bits(s.m&L.m.F)+(L.extraF||0)>s.fu?{...s,o:FLIP[s.o],fu:s.fu+1}:null;
}
/* Visits every reachable state in order of rolls used, until visit() returns true.
   lim.spin / lim.flip cap how many tokens may be used (for checking they matter). */
function search(L,s0,visit,lim={}){
  const ex=L.extra||0,ef=L.extraF||0,ns=lim.spin??bits(L.m.R)+ex,nf=lim.flip??bits(L.m.F)+ef,A=Math.max(ns,s0.su)+1,B=Math.max(nf,s0.fu)+1,N=L.N;
  const seen=new Uint8Array((1<<L.items.length)*A*B*24*N);
  const enc=(i,o,m,a,b)=>(((m*A+a)*B+b)*24+o)*N+i;
  let cur=[enc(s0.i,s0.o,s0.m,s0.su,s0.fu)],cf=[-1];
  for(let d=0;cur.length;d++){
    const nx=[],nf_=[];
    for(let q=0;q<cur.length;q++){
      const c=cur[q];if(seen[c])continue;seen[c]=1;
      let r=c;const i=r%N;r=(r/N)|0;const o=r%24;r=(r/24)|0;const b=r%B;r=(r/B)|0;const a=r%A,m=(r/A)|0,f=cf[q];
      if(visit(i,o,m,d))return{d,first:f};
      if(a<ns&&bits(m&L.m.R)+ex>a){cur.push(enc(i,SPIN[o],m,a+1,b));cf.push(f<0?4:f);}
      if(b<nf&&bits(m&L.m.F)+ef>b){cur.push(enc(i,FLIP[o],m,a,b+1));cf.push(f<0?5:f);}
      for(let k=0;k<4;k++){const j=L.next[i][k];if(j<0)continue;const t=L.itemAt[j];
        const e=enc(j,TURN[o][k],t<0?m:m|1<<t,a,b);if(!seen[e]){nx.push(e);nf_.push(f<0?k:f);}}
    }
    cur=nx;cf=nf_;
  }
  return null;
}
const solve=(L,s=begin(L),lim)=>search(L,s,(i,o,m)=>i===L.target&&ORI[o][0]===L.n&&(m&L.m.K)===L.m.K,lim);
const api={DIRS,ORI,TURN,SPIN,FLIP,ori,bits,parse,prep,begin,isWin,act,search,solve};
if(typeof module!=='undefined')module.exports=api;else root.Core=api;
})(this);
