// node gen.js from to out : builds levels [from..to], each checked by the solver.
const C=require('../site/core.js'),fs=require('fs');
const [from,to,out]=[+process.argv[2],+process.argv[3],process.argv[4]];
let a=0;const rnd=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const ri=(l,h)=>l+Math.floor(rnd()*(h-l+1)),pick=x=>x[Math.floor(rnd()*x.length)];
const HAND={1:{map:['S.T'],n:6},2:{map:['S..','...','..T'],n:2},3:{map:['...','.X.','...'],n:5}};
const isHard=n=>n%6===0; // five easy to moderate levels, then a hard one
function plan(n){
  const p=(n-1)%6,hard=isHard(n),want=Math.max(3,Math.round(4+11*(1-Math.exp(-n/260))+(hard?(n<=12?4:5):[-2,-1,0,0,1][p])));
  const size=n<=12?[3,3]:n<=30?pick([[3,4],[4,3],[4,4]]):n<=100?pick([[4,4],[4,5],[5,4]]):n<=300?pick([[4,5],[5,4],[5,5]]):pick([[5,5],[5,6],[6,5],[6,6]]);
  let items='';
  if(n>12){
    if(n<=24)items='R';else if(n<=30)items=pick(['','R','R']);
    else if(n<=42)items='F';else if(n<=48)items=pick(['','R','F']);
    else if(n<=60)items='K';
    else if(hard)items=n<=200?pick(['RF','RK','FK']):pick(['RF','RK','FK','RFK','RRK','RKK','FKK','RFKK']);
    else if(n<=400)items=pick(['','R','F','K','RF','RK','FK']);
    else items=pick(['','R','F','K','RF','RK','FK','RR','KK','RFK']);
  }
  return{want,size,items,hard,min:0};
}
function shape(W,H,dens,loop){
  const ok=new Uint8Array(W*H),list=[ri(0,W*H-1)];ok[list[0]]=1;const goal=Math.max(4,Math.round(W*H*dens));
  for(let t=0;t<900&&list.length<goal;t++){
    const i=pick(list),x=i%W+[0,1,0,-1][t%4],y=(i/W|0)+[-1,0,1,0][t%4];if(x<0||y<0||x>=W||y>=H||ok[y*W+x])continue;
    let nb=0;for(const[u,v]of[[0,1],[1,0],[0,-1],[-1,0]]){const e=x+u,f=y+v;if(e>=0&&f>=0&&e<W&&f<H)nb+=ok[f*W+e];}
    if(nb===1||rnd()<loop){ok[y*W+x]=1;list.push(y*W+x);}
  }
  return{ok,list};
}
const seen=new Set();
function build(n,prev){
  a=n*104729+29;const P0=plan(n);if(P0.hard){P0.min=Math.max(...prev)+2;P0.want=Math.max(P0.want,P0.min);}
  for(let k=0;;k++){const r=attempt({...P0,n,items:P0.items.slice(0,Math.max(P0.items?1:0,P0.items.length-k)),max:P0.hard?99:P0.want+1+k,want:Math.max(3,P0.want-(k>1&&!P0.hard?(k-1)*2:0))});if(r)return r;console.log('retry',n,JSON.stringify(P0),k);}
}
function attempt(P){
  const [W,H]=P.size;let best=null,good=0;const t0=Date.now();
  for(let tries=0;tries<60000&&(good<45||!best)&&(Date.now()-t0<850||!best&&Date.now()-t0<3000);tries++){
    const{ok,list}=P.items.length>1?shape(W,H,.36+rnd()*.4,rnd()**2*.5):shape(W,H,.5+rnd()*.4,P.n<=12?.8:rnd()*.6);
    if(list.length<P.items.length+4)continue;
    const bag=list.slice().sort(()=>rnd()-.5),L={W,H,N:W*H,ok,items:[],itemAt:new Int8Array(W*H).fill(-1),ori:P.n<=12?0:ri(0,23),start:bag.pop(),target:0};
    for(const t of P.items){const i=bag.pop();L.itemAt[i]=L.items.length;L.items.push({i,t});}
    C.prep(L);
    const min=new Map(),walk=new Map(),b0=C.begin(L);
    C.search(L,b0,(i,o,m,d)=>{if(!walk.has(i))walk.set(i,d);if((m&L.m.K)===L.m.K){const k=i*7+C.ORI[o][0];if(!min.has(k))min.set(k,d);}return false});
    const top=[...min].filter(([k,d])=>d>=2&&d>=P.min&&d<=P.max&&Math.abs(d-P.want)<=2+Math.floor(tries/250)&&L.itemAt[(k-k%7)/7]<0)
      .map(([k,d])=>({i:(k-k%7)/7,n:k%7,d,s:-Math.abs(d-P.want)*2+Math.min(8,d-walk.get((k-k%7)/7))*.8-((k-k%7)/7===L.start&&P.n%7?2.5:0)+rnd()})).sort((p,q)=>q.s-p.s).slice(0,4);
    for(const c of top){
      L.target=c.i;L.n=c.n;let s=c.s,fine=true;
      // Every kind of token on the board has to matter.
      for(const[t,lim]of[['R',{spin:0}],['F',{flip:0}]])if(P.items.includes(t)){
        const r=C.solve(L,b0,lim);if(r&&r.d<c.d+2){fine=false;break}s+=r?1:1.5;
      }
      if(fine&&P.items.includes('RR')){const r=C.solve(L,b0,{spin:1});if(r&&r.d<=c.d)fine=false;}
      if(fine&&P.items.includes('K')){const k=L.m.K;L.m.K=0;const r=C.solve(L,b0);L.m.K=k;if(r.d>c.d-2)fine=false;}
      if(!fine)continue;good++;
      if(!best||s>best.s){
        const ch=[];for(let i=0;i<L.N;i++)ch.push(ok[i]?'.':' ');
        for(const it of L.items)ch[it.i]=it.t;
        ch[L.start]=L.start===L.target?'X':'S';if(L.start!==L.target)ch[L.target]='T';
        let map=[];for(let y=0;y<H;y++)map.push(ch.slice(y*W,y*W+W).join(''));
        while(!map[0].trim())map.shift();while(!map[map.length-1].trim())map.pop();
        while(map.every(r=>r[0]===' '))map=map.map(r=>r.slice(1));while(map.every(r=>r[r.length-1]===' '))map=map.map(r=>r.slice(0,-1));
        const key=map+'|'+c.n+'|'+L.ori;if(seen.has(key))continue;
        best={s,key,lv:{map,n:c.n,die:C.ORI[L.ori]}};
      }
      break;
    }
  }
  if(!best)return null;seen.add(best.key);return best.lv;
}
const rows=[],pars=[];
for(let n=from;n<=to;n++){
  const lv=HAND[n]?{...HAND[n],die:[1,3,2]}:build(n,pars.slice(-5)),par=C.solve(C.parse(lv)).d,hard=isHard(n);pars.push(par);
  const slack=Math.max(8,Math.round(par*(hard?.75:.9)));
  rows.push(JSON.stringify({id:n,map:lv.map,n:lv.n,die:lv.die,par,moves:par+slack,...(hard?{hard:true}:{})}));
}
fs.writeFileSync(out,rows.join(',\n'));
