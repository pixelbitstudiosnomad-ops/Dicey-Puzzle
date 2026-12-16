/* All music and sound, generated live with Web Audio. No recordings and no samples,
   so nothing here needs a licence or a credit. The tune is an original for this game.
   To use recorded files later, replace the bodies of Sfx / the tune player and keep the names. */
window.Sound=(()=>{
let ac,out,verb,bus={},on={sfx:true,music:true,nature:true},held=false,timer,noiseBuf;
const LEVEL={sfx:1.3,music:.5,nature:1.5}, rand=(a,b)=>a+Math.random()*(b-a), hz=m=>440*2**((m-69)/12);

function build(ctx){
  ac=ctx;const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
  out=ac.createGain();out.gain.value=1.7;out.connect(comp).connect(ac.destination);
  // a small, warm room, made from fading noise
  const n=ac.sampleRate*1.8|0,ir=ac.createBuffer(2,n,ac.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<n;i++){l+=(Math.random()*2-1-l)*.35;d[i]=l*(1-i/n)**3;}}
  verb=ac.createConvolver();verb.buffer=ir;const wet=ac.createGain();wet.gain.value=.5;verb.connect(wet).connect(out);
  noiseBuf=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  for(const k in LEVEL){bus[k]=ac.createGain();bus[k].gain.value=on[k]?LEVEL[k]:0;bus[k].connect(out);}
  water();
}
// One note: pitch may glide, the volume rises over a and fades by len.
function note(b,f,t,len,vol,{type='sine',to=f,a=.004,echo=0,pan=0,lp=0}={}){
  const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to!==f)o.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  let e=o.connect(g);if(lp){const q=ac.createBiquadFilter();q.frequency.value=lp;e=e.connect(q);}
  if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;e=e.connect(p);}
  e.connect(bus[b]);if(echo){const s=ac.createGain();s.gain.value=echo*(LEVEL[b]);e.connect(s).connect(on[b]?verb:bus[b]);}
  o.start(t);o.stop(t+len+.05);
}
function hiss(b,t,len,vol,f0,f1,q=1){
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+len);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+len*.3);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(f).connect(g).connect(bus[b]);s.start(t,rand(0,3));s.stop(t+len+.02);
}

/* ---------- MUSIC: a slow music-box waltz in G, 16 bars, three arrangements in turn ---------- */
const BEAT=60/84,EIGHTH=BEAT/2,BAR=BEAT*3;
const CH={G:[43,59,62],Em:[40,59,64],C:[48,60,64],D:[50,57,66],Am:[45,60,64],B:[47,59,62]};
const CHORDS='G Em C D G Em Am D C B Am G C G D G'.split(' ');
const TUNE=[[0,71,2,74,4,79],[0,78,3,76],[0,76,2,79,4,76],[0,74,4,69],[0,71,2,74,4,79],[0,83,3,79,5,76],[0,72,2,76,4,81],[0,78,4,74],
 [0,79,2,76,4,72],[0,74,3,71],[0,72,2,76,4,74],[0,71,3,67],[0,76,2,79,4,84],[0,83,2,79,4,74],[0,81,2,78,3,76,4,74],[0,79]];
let bar=0,nextBar=0;
const box=(m,t,v,len=1.5)=>{note('music',hz(m),t,len,v,{echo:.5});note('music',hz(m)*3,t,len*.28,v*.18);note('music',hz(m)*5.4,t,.07,v*.1);}; // kalimba-like pluck
function playBar(t){
  const i=bar%16,part=Math.floor(bar/16)%3,c=CH[CHORDS[i]];
  note('music',hz(c[0]),t,BAR*.9,.24,{type:'triangle',lp:420,a:.03});
  for(const m of c.slice(1))note('music',hz(m),t,BAR*1.15,.045,{type:'triangle',a:BAR*.4,lp:900,echo:.3});
  if(part<2){box(c[1],t+BEAT,.07,.8);box(c[2],t+BEAT*2,.07,.8);}
  else for(let k=0;k<6;k++)box(c[k%3]+(k%3?0:24),t+k*EIGHTH,.055,.7);
  const m=TUNE[i];
  for(let k=0;k<m.length;k+=2){if(part===2&&k)continue;const s=t+m[k]*EIGHTH+rand(0,.012);box(m[k+1],s,.2);if(part===1&&!k)box(m[k+1]+12,s+EIGHTH,.05);}
  bar++;
}

/* ---------- NATURE: brook and birds ---------- */
function water(){
  for(const[f,q,v,r]of[[420,.6,.028,.13],[1100,1.6,.012,.31]]){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();
    s.buffer=noiseBuf;s.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=q;g.gain.value=v;l.frequency.value=r;lg.gain.value=v*.45;l.connect(lg).connect(g.gain);s.connect(b).connect(g).connect(bus.nature);s.start();l.start();}
}
const BIRDS=[
  (t,p,v)=>{const n=5+Math.random()*5|0,f=rand(3600,4400);for(let i=0;i<n;i++)note('nature',f*(1-i*.02),t+i*.085,.06,v,{to:f*.78,pan:p,echo:.6});return n*.085;},          // trill
  (t,p,v)=>{const f=rand(2900,3500);note('nature',f,t,.28,v,{to:f*.97,a:.04,pan:p,echo:.7});note('nature',f*.84,t+.36,.34,v,{to:f*.82,a:.04,pan:p,echo:.7});return .8;},           // two-note whistle
  (t,p,v)=>{let s=t;const n=4+Math.random()*5|0;for(let i=0;i<n;i++){const f=rand(2300,4300),l=rand(.06,.16);note('nature',f,s,l,v,{to:f*rand(.75,1.35),a:.012,pan:p,echo:.6});s+=l+rand(.02,.09);}return s-t;}, // warble
  (t,p,v)=>{for(let i=0;i<3;i++){note('nature',rand(4300,4800),t+i*.17,.05,v*.9,{to:5600,pan:p,echo:.5});note('nature',5400,t+i*.17+.05,.06,v*.8,{to:3900,pan:p,echo:.5});}return .5;},             // chip-chip-chip
  (t,p,v)=>{const n=2+Math.random()*2|0;for(let i=0;i<n;i++){note('nature',698,t+i*1.1,.22,v*1.1,{a:.03,pan:p,echo:1});note('nature',554,t+i*1.1+.3,.34,v*1.1,{a:.03,pan:p,echo:1});}return n*1.1;},  // far-off cuckoo
];
let nextBird=0;
function bird(t){const i=Math.random()<.1?4:Math.random()*4|0,p=rand(-.8,.8),v=rand(.035,.085),d=BIRDS[i](t,p,v);
  if(i<4&&Math.random()<.35)BIRDS[i](t+d+rand(.4,1.2),-p,v*.6); // another one answers
  return t+d+rand(4,13);}

/* ---------- EFFECTS: wood and music-box sounds, in the same key as the tune ---------- */
const chime=(list,gap,v=.16,len=.5)=>list.forEach((m,i)=>{const t=ac.currentTime+i*gap;note('sfx',hz(m),t,len,v,{echo:.4});note('sfx',hz(m)*3,t,len*.3,v*.2);});
const FX={
  roll(){hiss('sfx',ac.currentTime,.2,.3,420,1100,.8);},
  land(){const t=ac.currentTime,f=rand(170,200);note('sfx',f,t,.13,.6,{to:80});note('sfx',f*2.4,t,.08,.4,{to:f*1.7}); // the middle knock is what phone speakers can play
    note('sfx',f*3.1,t,.045,.12,{type:'triangle',to:f*2});hiss('sfx',t,.05,.22,1500,600,.7);},
  block(){const t=ac.currentTime;note('sfx',210,t,.1,.4,{type:'triangle',to:85});note('sfx',170,t+.09,.09,.25,{type:'triangle',to:75});},
  get(){chime([79,83,86],.065);},
  turn(){const t=ac.currentTime;hiss('sfx',t,.34,.35,500,2400,1.2);note('sfx',hz(67),t,.3,.1,{to:hz(79),echo:.3});},
  flip(){const t=ac.currentTime;hiss('sfx',t,.42,.4,2200,420,1.2);note('sfx',hz(79),t,.2,.09,{to:hz(86)});note('sfx',hz(86),t+.2,.22,.09,{to:hz(74)});},
  win(){chime([67,71,74,79,83,86],.085,.17,.9);},
  star(i=0){chime([79+[0,4,7][i],91],.04,.12,.5);},
  fail(){chime([71,69,64],.17,.15,.6);},
  hard(){chime([64,71,76],.13,.13,.9);},
  buy(){chime([76,79,88],.06,.14,.5);},
  tap(){const t=ac.currentTime;note('sfx',520,t,.045,.3,{to:340});hiss('sfx',t,.02,.06,2400,1600);},
};

function tick(){
  if(!ac||ac.state!=='running')return;const t=ac.currentTime;
  if(nextBar<t-.5)nextBar=t+.15; // after a pause, carry on from now
  while(nextBar<t+.9){if(on.music)playBar(nextBar);nextBar+=BAR;}
  if(nextBird<t)nextBird=on.nature?bird(t+.05):t+3;
}
function wake(){ // browsers only allow sound after a touch or key
  try{if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;build(new C());nextBar=ac.currentTime+.6;nextBird=ac.currentTime+2.5;timer=setInterval(tick,250);}
    if(!held&&!document.hidden&&ac.state!=='running')ac.resume();}catch{}
}
for(const e of['pointerdown','pointerup','keydown','click'])addEventListener(e,wake,{capture:true,passive:true});
const sync=()=>{if(!ac)return;if(held||document.hidden)ac.suspend();else ac.resume();};
document.addEventListener('visibilitychange',sync);
return{
  play(n,...a){if(ac&&on.sfx&&ac.state==='running')try{FX[n](...a)}catch{}},
  set(k,v){on[k]=v;if(ac)bus[k].gain.setTargetAtTime(v?LEVEL[k]:0,ac.currentTime,.15);},
  hold(v){held=v;sync();},               // silence everything while an ad plays
  state:()=>({ctx:ac?.state,on:{...on},bar}),
  // for checking levels without speakers: renders to memory
  async sample(sec,what){const old=[ac,out,verb,bus,noiseBuf,bar],c=new OfflineAudioContext(2,sec*32000,32000);bus={};build(c);bar=0;
    if(what==='music')for(let t=.1;t<sec;t+=BAR)playBar(t);else if(what==='birds'){for(let t=.5;t<sec;)t=bird(t);}else{FX[what]?.();}
    const r=await c.startRendering();[ac,out,verb,bus,noiseBuf,bar]=old;return[0,1].map(i=>r.getChannelData(i));},
};
})();
