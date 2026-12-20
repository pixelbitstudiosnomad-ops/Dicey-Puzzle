{
/* ---------- TUNING ---------- */
const ROLL_MS=230, COMMIT_PX=38, FLICK_PX=14, TILT=.4;
const FREE_UNDOS=5, FREE_HINTS=2;             // per level, then a rewarded ad
// SHOP: packs are [how many, price in stars]; ad is how many one rewarded ad gives.
const SHOP={
  spin:{name:'Spin',many:'spins',icon:'spin',packs:[[1,1]],ad:1,say:'Turns the die a quarter turn in place. The top number stays and it uses no roll.'},
  flip:{name:'Flip',many:'flips',icon:'flip',packs:[[1,1]],ad:1,say:'Turns the die upside down in place. It uses no roll.'},
  rolls:{name:'Extra rolls',one:'roll',many:'rolls',icon:'die',packs:[[5,1]],ad:5,say:'Added to this level straight away.'},
  undo:{name:'Undo',many:'undos',icon:'undo',packs:[[3,1]],ad:3,say:'Takes back your last move.'},
  hint:{name:'Hint',many:'hints',icon:'hint',packs:[[2,1]],ad:2,say:'Shows the best next move.'},
};
const STAR_RUNS=5;                            // how many times one level gives stars
const ASK_SIGN_IN=[3,20];                     // suggest signing in after solving these levels
const SOLUTION_STARS=1;                      // price of the full solution (or one ad)
const DEV=!!window.GAME_CONFIG?.dev;          // set in config.js; false hides the developer panel
const MAX_AD_MOVES=2;                         // times rolls can come from ads per try (stars have no limit)

const C=Core,$=id=>document.getElementById(id),T=THREE;
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const store={get(k){try{return localStorage.getItem('diceroll.'+k)}catch{return null}},set(k,v){try{localStorage.setItem('diceroll.'+k,v)}catch{}}};
let saved={};try{saved=JSON.parse(store.get('progress'))||{}}catch{}
const once=m=>Object.fromEntries(Object.keys(m||{}).map(k=>[k,1]));
// stars: best rating per level. wins: how often a level paid out. got: all stars a level has paid.
const prog={max:saved.max||Math.max(1,+store.get('level')||1),cur:saved.cur||1,stars:saved.stars||{},wins:saved.wins||once(saved.stars),got:saved.got||{...saved.stars},seen:saved.seen||{},spent:saved.spent||0,bonus:saved.bonus||0,bag:{spin:saved.spins||0,flip:0,undo:0,hint:0,...saved.bag},asked:saved.asked||0,taught:saved.taught||0};
const keep=()=>{store.set('progress',JSON.stringify(prog));Account.changed();};
const total=()=>Object.values(prog.got).reduce((a,b)=>a+b,0);
const wallet=()=>total()+prog.bonus-prog.spent; // stars left to spend; the total never drops
let dev={all:DEV,info:DEV,rolls:false,help:false,ads:false};if(DEV)try{Object.assign(dev,JSON.parse(store.get('dev')))}catch{}
const opt={fx:store.get('fx')!=='off',peek:store.get('peek'),mode:store.get('mode')||'diag',mute:!!store.get('mute'),music:store.get('music')!=='off',nature:store.get('nature')!=='off'};

/* ---------- ICONS ---------- */
const IC={undo:'M9 14 4 9l5-5M4 9h10a5.500 5.500 0 0 1 0 11h-3',reset:'M5 12a7 7 0 1 0 2.200-5.100M5 3v5h5',spin:'M19 12a7 7 0 1 1-2.200-5.100M19 3v5h-5',flip:'M8 19V5M4 9l4-4 4 4M16 5v14M12 15l4 4 4-4',
 hint:'M9.500 18h5M10.500 21h3M9.500 15.500A6 6 0 1 1 14.500 15.500V18h-5z',key:'M3.500 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M11.500 12H21v4M16.500 12v3',lock:'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
 home:'M4 11.500l8-7.500 8 7.500V20h-5.500v-5.500h-5V20H4z',user:'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4.500 20.500c.800-4 3.800-6 7.500-6s6.700 2 7.500 6',menu:'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',gear:'M4 8h8M18 8h2M18 8a3 3 0 1 1-6 0a3 3 0 1 1 6 0M4 16h2M12 16h8M12 16a3 3 0 1 1-6 0a3 3 0 1 1 6 0',ad:'M8 5v14l11-7z',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',close:'M6 6l12 12M18 6 6 18',view:'M4 8h3.500l1.800-2.800h5.400L16.500 8H20v11H4zM12 16.500a3.300 3.300 0 1 0 0-6.600a3.300 3.300 0 0 0 0 6.600z',up:'M12 20V5M5.500 11.500 12 5l6.500 6.500',pause:'M8.500 5.500v13M15.500 5.500v13',plus:'M12 5v14M5 12h14',die:'M7.500 4h9A3.500 3.500 0 0 1 20 7.500v9a3.500 3.500 0 0 1-3.500 3.500h-9A3.500 3.500 0 0 1 4 16.500v-9A3.500 3.500 0 0 1 7.500 4zM8.700 8.700h.01M15.300 15.300h.01M12 12h.01',star:'M12 3.500l2.600 5.400 5.900.800-4.300 4.100 1.100 5.900L12 16.900l-5.300 2.800 1.100-5.900-4.300-4.100 5.900-.800z'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const STAR='M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.900z';
const stars=n=>[1,2,3].map(i=>`<svg viewBox="0 0 24 24" class="${i<=n?'on':''}" aria-hidden="true"><path d="${STAR}"/></svg>`).join('');
const PIPS={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]};
$('menu').innerHTML=ic('home');$('gear').innerHTML=ic('gear');
$('d-step').innerHTML=ic('next')+'Step';$('d-stop').innerHTML=ic('hint').replace(IC.hint,IC.close)+'Your turn';

/* ---------- SOUND (see audio.js) ---------- */
const snd={};for(const n of['roll','land','block','get','turn','flip','win','star','fail','hard','buy','tap'])snd[n]=(...a)=>Sound.play(n,...a);
Sound.set('sfx',!opt.mute);Sound.set('music',opt.music);Sound.set('nature',opt.nature);

/* ---------- SCENE ---------- */
const cv=$('cv'),R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.outputEncoding=T.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.5,200);
const col=h=>new T.Color(h).convertSRGBToLinear();
const SEA='#3a9fdf';scene.background=new T.Color(SEA); // no fog: colours stay full strength everywhere
// Bright morning: strong warm sun, cool blue sky light in the shadows, green-gold bounce from the grass.
scene.add(new T.HemisphereLight(col('#cfe2ff'),col('#b39a63'),.5));
const sun=new T.DirectionalLight(col('#ffe9bd'),.98);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=2.5;sun.shadow.bias=-.0008;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
// Clay finish: a hint of light on rounded edges, and darker sides near the water.
function clay(m,ao=1){m.onBeforeCompile=h=>{
  h.vertexShader=h.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vClay;').replace('#include <project_vertex>',`#include <project_vertex>
  vec4 cp=vec4(transformed,1.);vec3 cn=objectNormal;
  #ifdef USE_INSTANCING
  cp=instanceMatrix*cp;cn=mat3(instanceMatrix)*cn;
  #endif
  vClay=vec2((modelMatrix*cp).y,normalize(mat3(modelMatrix)*cn).y);`);
  h.fragmentShader=h.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vClay;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  float up=max(smoothstep(-.6,-.1,vClay.x),smoothstep(.3,.9,vClay.y));
  diffuseColor.rgb*=mix(vec3(.66,.6,.66),vec3(1.),mix(1.,up,${ao.toFixed(1)}));
  float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);
  totalEmissiveRadiance+=diffuseColor.rgb*rim*.22;`);};
  m.customProgramCacheKey=()=>'clay'+ao;return m;}
const M=(c,o={},ao=0)=>clay(new T.MeshStandardMaterial({color:col(c),roughness:.7,metalness:0,...o}),ao);

// A box with puffy edges: grid points past the flat core are pulled onto a sphere.
function soft(w,h,d,r,seg=8){
  const g=new T.BoxGeometry(w,h,d,seg,seg,seg),p=g.attributes.position,n=g.attributes.normal,v=new T.Vector3(),k=new T.Vector3();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    // bunch the grid toward the edges so the curve is smooth
    const b=(x,s)=>{const f=x/(s/2);return Math.sign(f)*Math.pow(Math.abs(f),.45)*s/2};
    v.set(b(v.x,w),b(v.y,h),b(v.z,d));
    k.set(T.MathUtils.clamp(v.x,-w/2+r,w/2-r),T.MathUtils.clamp(v.y,-h/2+r,h/2-r),T.MathUtils.clamp(v.z,-d/2+r,d/2-r));
    v.sub(k).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(k);p.setXYZ(i,v.x,v.y,v.z);
  }
  return g;
}
function cone(){ // plump cone for pine layers
  const pts=[[0,0],[.42,0],[.5,.05],[.5,.11],[.4,.3],[.22,.6],[.09,.8],[0,.84]].map(a=>new T.Vector2(...a));
  return new T.LatheGeometry(new T.SplineCurve(pts).getPoints(9),12);
}
const G={tile:soft(.95,.3,.95,.11),foam2:soft(1,1,1,.3,2),shin:soft(1,1,1,.3,2),gable:(()=>{const g=new T.BufferGeometry(),a=[-.5,0,-.5],b=[-.5,0,.5],c=[-.5,1,0],d=[.5,0,-.5],e=[.5,0,.5],f=[.5,1,0];g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d,...f,...e,...b,...e,...f,...b,...f,...c,...a,...c,...f,...a,...f,...d],3));g.computeVertexNormals();return g})(),slab:soft(1,1,1,.16,4),ball:new T.SphereGeometry(.5,14,10),dot:(()=>{const g=new T.IcosahedronGeometry(.5,0),p=g.attributes.position;for(let i=0;i<p.count;i++)g.attributes.normal.setXYZ(i,p.getX(i)*2,p.getY(i)*2,p.getZ(i)*2);return g})(),beam:new T.BoxGeometry(1,1,1),foam:soft(1,1,1,.16,2),orb:new T.SphereGeometry(.5,12,9),cone:cone(),stem:new T.CylinderGeometry(.5,.6,1,12),
 cap:new T.SphereGeometry(.5,16,7,0,7,0,Math.PI*.55),blade:new T.ConeGeometry(.5,1,6),disc:new T.CylinderGeometry(.5,.5,1,24),rock:(()=>{const g=new T.SphereGeometry(.5,14,10),p=g.attributes.position;for(let i=0;i<p.count;i++){const s=1+.13*Math.sin(p.getX(i)*9+1)*Math.cos(p.getZ(i)*8)+.07*Math.sin(p.getY(i)*11);p.setXYZ(i,p.getX(i)*s,p.getY(i)*s,p.getZ(i)*s)}g.computeVertexNormals();const n=g.attributes.normal;for(let y=0;y<=10;y++){const a=y*15,b=a+14,v=[0,1,2].map(j=>n.array[a*3+j]+n.array[b*3+j]),l=Math.hypot(...v);n.setXYZ(a,v[0]/l,v[1]/l,v[2]/l);n.setXYZ(b,v[0]/l,v[1]/l,v[2]/l);}return g})()};
for(const k in G)G[k].name=k;
// Static scenery is collected, then drawn as one instanced mesh per shape.
const white=clay(new T.MeshStandardMaterial({roughness:.78}),1),foamM=new T.MeshStandardMaterial({roughness:.9}),board=new T.Group();scene.add(board);
let batch;
const putM=(geo,c,m)=>{if(!batch.has(geo))batch.set(geo,[]);batch.get(geo).push([c,m]);};
const put=(geo,c,x,y,z,sx,sy=sx,sz=sx,ry=0,rx=0)=>putM(geo,c,new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,0,'YXZ')),new T.Vector3(sx,sy,sz)));
const sea=new T.Mesh(new T.PlaneGeometry(160,160),new T.MeshStandardMaterial({color:col(SEA),roughness:.4}));sea.rotation.x=-Math.PI/2;sea.position.y=-.42;sea.receiveShadow=true;scene.add(sea);

function tex(draw){const c=document.createElement('canvas');c.width=c.height=256;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t;}
const texes={};
const numTex=(n,c)=>texes[n+c]=texes[n+c]||tex(g=>{g.font='700 230px Fredoka,"Baloo 2",system-ui,sans-serif';g.textAlign='center';g.fillStyle=c;const m=g.measureText(n);g.fillText(n,128,128+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)});
const icoTex=(n,c,s=8)=>texes[n+c]=texes[n+c]||tex(g=>{g.translate(128,128);g.scale(s,s);g.translate(-12,-12);g.lineWidth=2.9;g.lineCap=g.lineJoin='round';g.strokeStyle=c;g.stroke(new Path2D(IC[n]))});
const flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
// A picture lying on a tile, turned so it reads upright on screen.
function decal(map,size){const m=new T.Mesh(flat,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));m.rotation.y=Math.PI/4;m.scale.set(size,1,size*1.25);m.renderOrder=2;return m;}

/* ---------- THE DIE ---------- */
const HALF=.41,die=new T.Group(),body=new T.Mesh(soft(HALF*2,HALF*2,HALF*2,.15,10),M('#e23a30',{roughness:.38}));body.castShadow=true;die.add(body);
{ const list=[];const face=(v,n,u,w)=>PIPS[v].forEach(([a,b])=>list.push([n,u,w,a*.2,b*.2,v===1?.25:.165]));
  face(1,[0,1,0],[1,0,0],[0,0,1]);face(6,[0,-1,0],[1,0,0],[0,0,1]);face(3,[1,0,0],[0,0,1],[0,1,0]);face(4,[-1,0,0],[0,0,1],[0,1,0]);face(2,[0,0,1],[1,0,0],[0,1,0]);face(5,[0,0,-1],[1,0,0],[0,1,0]);
  const m=new T.InstancedMesh(G.ball,M('#fff8e6',{roughness:.45}),list.length),o=new T.Object3D();
  list.forEach(([n,u,w,a,b,s],i)=>{o.position.set(...[0,1,2].map(j=>n[j]*(HALF-.004)+u[j]*a+w[j]*b));o.scale.set(...n.map(x=>x?.045:s));o.updateMatrix();m.setMatrixAt(i,o.matrix)});body.add(m);}
const rig=new T.Group();rig.add(die);scene.add(rig);

/* ---------- PARTICLES ---------- */
const MAXP=90,bits=new T.InstancedMesh(G.ball,new T.MeshBasicMaterial(),MAXP);bits.frustumCulled=false;scene.add(bits);
for(let i=0;i<MAXP;i++)bits.setColorAt(i,col('#ffffff'));bits.count=0;
let parts=[];const po=new T.Object3D();
function burst(x,y,z,n,cols,pow,size,grav){if(calm.matches)return;for(let i=0;i<n&&parts.length<MAXP;i++){const a=i/n*6.283+Math.random()*.4,s=pow*(.6+Math.random()*.6);parts.push({p:[x+Math.cos(a)*.3,y,z+Math.sin(a)*.3],v:[Math.cos(a)*s,grav?2.5+Math.random()*3:.5,Math.sin(a)*s],g:grav,s:size*(.6+Math.random()*.7),t:0,l:grav?1.3:.45,c:col(cols[i%cols.length])})}}

/* ---------- FINISH: tilt-shift, a little glow on lights, richer colour ---------- */
const FX=(()=>{
  const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',head='varying vec2 u;uniform sampler2D a,b,c;uniform vec2 px,band;float coc(float y){return smoothstep(0.,.26,max(band.x-y,y-band.y));}\n';
  const mk=f=>new T.ShaderMaterial({uniforms:{a:{value:null},b:{value:null},c:{value:null},px:{value:new T.Vector2()},band:{value:new T.Vector2(.3,.7)},asp:{value:1}},vertexShader:vs,fragmentShader:head+f,depthTest:false,depthWrite:false});
  const blur=(r,pre)=>mk(`void main(){float r=${r};vec3 s=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float f=float(i),g=exp(-f*f/14.);vec3 q=texture2D(a,u+px*f*r).rgb;${pre}s+=q*g;w+=g;}gl_FragColor=vec4(s/w,1.);}`);
  const tilt=blur('coc(u.y)',''),glow=blur('1.','q*=smoothstep(.86,1.,dot(q,vec3(.34,.5,.16)));'),glow2=blur('1.','');
  const out=mk(`uniform float asp;void main(){float k=coc(u.y);vec3 q=mix(texture2D(a,u).rgb,texture2D(b,u).rgb,smoothstep(.0,.16,k)),g=texture2D(c,u).rgb;
    q=1.-(1.-q)*(1.-g*.16);
    float l=dot(q,vec3(.3,.59,.11));q=mix(vec3(l),q,1.0);q=clamp(q,0.,1.);q=mix(q,q*q*(3.-2.*q),.28); // saturation and contrast, nothing lifted
    q+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;gl_FragColor=vec4(q,1.);}`);
  const sc=new T.Scene(),cm=new T.Camera(),quad=new T.Mesh(new T.PlaneGeometry(2,2),out);quad.frustumCulled=false;sc.add(quad);
  let main,h1,h2,s1,s2,asp=1;const o={minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false};
  const pass=(m,to,u)=>{for(const k in u){const v=m.uniforms[k];if(u[k].isVector2)v.value.copy(u[k]);else v.value=u[k];}quad.material=m;R.setRenderTarget(to);R.render(sc,cm);};
  const band=new T.Vector2(.3,.7),V=(x,y)=>new T.Vector2(x,y);
  return{band,size(w,h){[main,h1,h2,s1,s2].forEach(t=>t&&t.dispose());asp=w/h;
      main=new(R.capabilities.isWebGL2?T.WebGLMultisampleRenderTarget:T.WebGLRenderTarget)(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,stencilBuffer:true});main.texture.encoding=T.sRGBEncoding;
      const t=k=>new T.WebGLRenderTarget(Math.max(2,w/k|0),Math.max(2,h/k|0),o);h1=t(2);h2=t(2);s1=t(6);s2=t(6);},
    draw(){R.setRenderTarget(main);R.render(scene,cam);const p=.0034,q=.005;
      pass(tilt,h1,{a:main.texture,px:V(p/asp,0),band});pass(tilt,h2,{a:h1.texture,px:V(0,p),band});
      pass(glow,s1,{a:h2.texture,px:V(q/asp,0)});pass(glow2,s2,{a:s1.texture,px:V(0,q)});
      pass(out,null,{a:main.texture,b:h2.texture,c:s2.texture,band,asp});}};
})();
// Drifting specks of light above the board.
const motes=(()=>{const n=16,g=new T.BufferGeometry(),p=new Float32Array(n*3);g.setAttribute('position',new T.BufferAttribute(p,3));
  const t=tex(c=>{const r=c.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(255,244,214,.75)');r.addColorStop(1,'rgba(255,226,170,0)');c.fillStyle=r;c.fillRect(0,0,256,256)});
  const m=new T.Points(g,new T.PointsMaterial({map:t,size:.15,transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending,fog:false}));m.frustumCulled=false;scene.add(m);
  return{m,move(s){for(let i=0;i<n;i++){const a=i*2.399,r=1.2+Math.sqrt(i/n)*6.5;p[i*3]=(L.W-1)/2+Math.cos(a)*r+Math.sin(s*.21+i)*.6;p[i*3+1]=.5+((i*.618+s*.045)%1)*2.8;p[i*3+2]=(L.H-1)/2+Math.sin(a)*r+Math.cos(s*.17+i*2)*.6;}g.attributes.position.needsUpdate=true;}};})();
let quality=2,slow=0,frames=0,fps=0; // 2 full, 1 lower resolution, 0 effects off
const fxOn=()=>opt.fx&&quality>0;
let shadowT=0;
function render(){R.shadowMap.autoUpdate=false;if(anim||rise<1||camMoving||game.paused||performance.now()-shadowT>250){R.shadowMap.needsUpdate=true;shadowT=performance.now();}R.info.autoReset=false;R.info.reset();if(fxOn())FX.draw();else{R.setRenderTarget(null);R.render(scene,cam);}}

/* ---------- GAME STATE ---------- */
let LV=[],L,S,used,extra,history,undos,hints,adMoves,over,hintAct=-1,note='',actions;
let items=[],goalTile,goalNum,goalLock,ring,peeks=[],lean={k:0,a:0},anim=null,queued=null,rise=1,zoom=1,demo=null,camMoving=false;
// Until the player chooses, the first 12 levels show what each roll would put on top.
const showPeek=()=>opt.peek===null?L.id<=12:!!opt.peek;
const left=()=>dev.rolls||L.lesson?99:L.moves+extra-used, xy=i=>[i%L.W,(i/L.W)|0], bank=(s,t)=>C.bits(s.m&L.m[t]);
// seen from behind, every screen direction points the other way on the grid
const turned=k=>back?(k+2)%4:k,dirName=k=>C.DIRS[turned(k)].name;
const cx=i=>i%L.W,cz=i=>(i/L.W)|0;

const quatOf=o=>{ // orientation index -> rotation, by replaying rolls from the start pose
  return QUAT[o].clone();};
const AX=C.DIRS.map(d=>new T.Vector3(d.y,0,-d.x)),Y=new T.Vector3(0,1,0),X=new T.Vector3(1,0,0);
const QUAT=[];{QUAT[0]=new T.Quaternion();const q=[0];while(q.length){const o=q.shift();for(let k=0;k<5;k++){const t=k<4?C.TURN[o][k]:C.SPIN[o];if(QUAT[t])continue;
  QUAT[t]=new T.Quaternion().setFromAxisAngle(k<4?AX[k]:Y,k<4?Math.PI/2:-Math.PI/2).multiply(QUAT[o]).normalize();q.push(t);}}}

function pose(){ // places the die from the state plus any lean
  const[x,z]=xy(S.i),a=lean.a,d=C.DIRS[lean.k],s=Math.sin(a),c=Math.cos(a),off=HALF+HALF*(s-c)+(1-2*HALF)*a/(Math.PI/2);
  rig.position.set(x+d.x*off,HALF*(s+c),z+d.y*off);
  rig.quaternion.setFromAxisAngle(AX[lean.k],a);die.quaternion.copy(quatOf(S.o));
  die.position.set(0,0,0);rig.scale.set(1,1,1);
}
let introT;const firstWith=t=>LV.findIndex(l=>l.map.some(r=>r.includes(t)))+1;
let inMenu=false;
function present(){ // puts the level in L on screen
  zoom=calm.matches?1:0;if(inMenu)showMenu(false);
  back=false;swing=null;viewBtn();restartState();fit();fitAim();buildBoard();restart();snapCam();rise=calm.matches?1:0;clearTimeout(introT);$('intro').hidden=true;
}
const restartState=()=>{demo=null;$('demo').hidden=$('steps').hidden=true;$('bar').hidden=false;};
function load(n){
  n=Math.max(1,Math.min(LV.length,n));L=C.parse(LV[n-1]);L.hard=!!LV[n-1].hard;prog.cur=n;keep();present();
  if(L.hard){snd.hard();$('intro').innerHTML=`<b>Hard level</b><span>${L.par} rolls at best. Take your time.</span>`;void $('intro').offsetWidth;$('intro').hidden=false;introT=setTimeout(()=>$('intro').hidden=true,2600);}
}
function restart(){
  L.extra=L.extraF=0;S=C.begin(L);used=extra=adMoves=0;history=[];undos=FREE_UNDOS;hints=FREE_HINTS;over=false;actions=[];parts=[];
  hintAct=-1;anim=queued=null;lean.a=0;demo=null;close();
  const n=L.id;note=L.lesson?'':n===1?'Swipe toward the yellow box. One swipe, one roll.':n===2?'Land with the right number on top.':n===firstWith('R')?'New: grab a spin token, then press Spin to turn the die in place.':n===firstWith('F')?'New: a flip token turns the die upside down.':n===firstWith('K')?'New: collect the key to open the box.':'';
  refresh();
}
function doAct(a,auto){
  if(over||!L||!$('sheet').hidden||!!demo!==!!auto)return;
  if(anim){if(a<4)queued=a;return;} // a double tap must not burn two powerups
  if(a>3&&!here(a)){ // nothing collected on this level: take one from the bag, or open the shop
    const k=a===4?'spin':'flip';if(auto||L.lesson)return;if(!prog.bag[k]&&!dev.help){buySheet(k);return;}
    if(!dev.help)prog.bag[k]--;L[a===4?'extra':'extraF']++;keep();
  }
  const n=C.act(L,S,a);
  if(a<4){
    if(lean.k!==a)lean={k:a,a:0};
    if(!n){snd.block();run(70,t=>lean.a=.2*t,()=>run(120,t=>lean.a=.2*(1-t)));return;}
    if(left()<=0){over=true;refresh();fail();return;}
    const from=lean.a;snd.roll();
    run(demo?340:ROLL_MS,t=>lean.a=from+(Math.PI/2-from)*t,()=>{
      commit(a,n);used++;const[x,z]=xy(S.i);snd.land();burst(x,.04,z,9,['#ffffff','#e6ffd9'],1.5,.13);
      const it=L.itemAt[S.i];if(it>=0&&!(history[history.length-1].S.m>>it&1)){snd.get();burst(x,.6,z,12,[TOK[L.items[it].t].c,'#ffffff'],1.6,.13,7);if(!note)note=TOK[L.items[it].t].say;}
      after();
      if(!over)run(130,t=>{const q=Math.sin(t*Math.PI)*.1;rig.scale.set(1+q*.6,1-q,1+q*.6);rig.position.y=HALF*(1-q)});
    });
  }else{
    if(!n)return;a===4?snd.turn():snd.flip();const q0=quatOf(S.o),axis=a===4?Y:X,ang=a===4?-Math.PI/2:Math.PI,q=new T.Quaternion();
    run(a===4?320:430,t=>{die.quaternion.copy(q0).premultiply(q.setFromAxisAngle(axis,ang*t));rig.position.y=HALF+Math.sin(t*Math.PI)*(a===4?.45:.85)},()=>{commit(a,n);snd.land();after();});
  }
}
function commit(a,n){history.push({S,used,a});S=n;actions.push(a);lean.a=0;hintAct=-1;note='';}
function after(){
  if(demo){demo.at=performance.now()+260;if(demo.i>=demo.acts.length){demo.play=false;demo.done=true;snd.win();}refresh();return;}
  if(C.isWin(L,S)){win();return;}
  const top=C.ORI[S.o][0];
  if(S.i===L.target&&!note)note=(S.m&L.m.K)!==L.m.K?'Locked. Collect the key first.':`Right box, but ${top} is up. You need ${L.n}.`;
  if(left()<=0){const f=prog.bag.flip>0;if(f)L.extraF++;const r=C.solve(L,S);if(f)L.extraF--; // a flip in the bag may still win it
    if(r&&r.d===0&&f&&!note.includes('Flip'))note='No rolls left, but a Flip wins it!';
    if(!r||r.d>0){over=true;queued=null;refresh();snd.fail();setTimeout(fail,anim?0:350);return;}}
  refresh();
}
function undo(){
  if(anim||over||demo||!history.length)return;
  if(!undos&&!prog.bag.undo&&!dev.help&&!L.lesson){buySheet('undo',undo);return;}
  const h=history.pop();S=h.S;used=h.used;
  // a bought spin or flip goes back in the bag
  if(h.a>3){const f=h.a===4?'extra':'extraF',k=h.a===4?'spin':'flip';if(L[f]&&here(h.a)>0){L[f]--;if(!dev.help)prog.bag[k]++;}}
  actions.pop();if(!dev.help&&!L.lesson){if(undos)undos--;else prog.bag.undo--;keep();}hintAct=-1;note='';refresh();
}
function hint(){
  if(anim||over||demo)return;close();
  const r=C.solve(L,S);
  if(!r){note='No way to finish from here. Undo or restart.';refresh();return;}
  if(!hints&&!prog.bag.hint&&!dev.help){buySheet('hint',hint);return;}
  if(!dev.help){if(hints)hints--;else prog.bag.hint--;keep();}hintAct=r.first;note=r.first<4?`Roll ${dirName(r.first)}. ${r.d} to go.`:`Use ${r.first===4?'Spin':'Flip'} now.`;
  if(r.d>left())note+=' You need more rolls.';refresh();
}
let offering=false;
async function offer(reward,give){
  if(offering)return;offering=true;say('Loading ad');let got='none';
  try{if(dev.ads)got='earned';else{Sound.hold(true);got=await Services.rewardedAd(reward,reward.replace(/[^a-z0-9]+/gi,'_').toLowerCase());}}catch{}finally{Sound.hold(false);offering=false;}
  say(got==='none'?'No ad is available right now. Please try again in a little while.':got==='closed'?'The ad was closed early, so there is no reward.':'');
  if(got==='earned')give();
}
function say(t){ // a line at the bottom of the open panel
  const p=$('sheet').firstChild;if(!p)return;let e=p.querySelector('.told');if(!t){e?.remove();return;}
  if(!e){e=document.createElement('p');e.className='told';e.setAttribute('role','status');p.append(e);}e.textContent=t;e.scrollIntoView({block:'nearest'});
}
/* ---------- SHOP ---------- */
const here=a=>a===4?bank(S,'R')+L.extra-S.su:bank(S,'F')+L.extraF-S.fu; // collected on this level and not used yet
const word=(k,n)=>`${n} ${n===1?(SHOP[k].one||SHOP[k].many.slice(0,-1)):SHOP[k].many}`;
const starTag=c=>`<em class="cost">${c}${ic('star')}</em>`;
// Hands over what was bought or earned. Rolls apply now, the rest goes in the bag.
function give(k,n){
  if(k==='rolls'){extra+=n;over=false;hintAct=-1;note=`${n} more rolls. Go!`;}
  else{prog.bag[k]+=n;note=`${word(k,n)} added to your bag.`;}
  keep();snd.buy();refresh();
}
function buy(k,i,then){const[n,c]=SHOP[k].packs[i];if(wallet()<c)return;prog.spent+=c;give(k,n);then();}
// The choices for one item: every pack for stars, then an ad.
const choices=(k,ad=true)=>SHOP[k].packs.map(([n,c],i)=>`<button class="big ${i?'':'reward'}" data-buy="${k}" data-i="${i}" ${wallet()>=c?'':'disabled'}>${ic(SHOP[k].icon)}+${word(k,n)}${starTag(c)}</button>`).join('')
  +(ad?`<button class="big" data-ad="${k}">${ic('ad')}+${word(k,SHOP[k].ad)} for an ad</button>`:'');
const purse=()=>{const w=wallet();return`You have ${w} star${w===1?'':'s'} to spend.${w?'':` Replay any level to earn more: each one gives stars ${STAR_RUNS} times.`}`;};
let pending=null; // what to carry on with after buying, such as the undo that ran out
function buySheet(k,then){
  if(anim||demo)return;const u=SHOP[k];
  sheet(`<div class="top"><h2>${u.name}</h2>${X_BTN}</div><p class="say">${u.say}</p><div class="col">${choices(k)}</div><p class="fine">${purse()}${k in prog.bag?' It stays in your bag until you use it, on any level.':''}</p>`);pending=then||null;
}
function shop(){
  if(anim||over||demo)return;const w=wallet();
  sheet(`<div class="top"><div><h2>Shop</h2><span>${purse()}</span></div>${X_BTN}</div>${Object.entries(SHOP).map(([k,u])=>`<div class="item"><span class="pic ${k}">${ic(u.icon)}</span><div><b>${u.name}</b>${k in prog.bag?`<small>${prog.bag[k]} in bag</small>`:''}<p>${u.say}</p>
  <div class="packs">${u.packs.map(([n,c],i)=>`<button data-buy="${k}" data-i="${i}" data-stay="1" ${w>=c?'':'disabled'} aria-label="Buy ${word(k,n)} for ${c} star${c>1?'s':''}">+${n}${starTag(c)}</button>`).join('')}</div></div></div>`).join('')}`,1);
}
/* ---------- SEE THE SOLUTION ---------- */
function help(){
  if(anim||demo||L.lesson)return;const seen=prog.seen[L.id]||dev.help,w=wallet(),can=w>=SOLUTION_STARS,n=SOLUTION_STARS;
  sheet(`<div class="top"><h2>Need a hand?</h2>${X_BTN}</div><div class="col">
  ${over?'':`<button class="big" data-do="hint">${ic('hint')}Show next move <small>${dev.help||hints?'free':prog.bag.hint?prog.bag.hint+' in bag':'get more'}</small></button>`}
  ${seen?`<button class="big reward" data-do="demo">${ic('next')}Watch the solution</button>`:
  `<button class="big reward" data-do="buy" ${can?'':'disabled'}>${ic('star')}Full solution${starTag(n)}</button><button class="big" data-do="adsolve">${ic('ad')}Full solution for an ad</button>`}</div>
  <p class="fine">${seen?'You already unlocked this solution.':`You have ${w} star${w===1?'':'s'} to spend. After you see the solution, this level gives 1 star at most.`}</p>`);
}
function unlockDemo(){prog.seen[L.id]=1;keep();startDemo();}
function startDemo(){
  restart();let s=C.begin(L);const acts=[];while(!C.isWin(L,s)){const a=C.solve(L,s).first;acts.push(a);s=C.act(L,s,a);}
  demo={acts,i:0,play:true,at:performance.now()+700};note='';refresh();
}
function demoStep(){if(!demo||anim||demo.i>=demo.acts.length)return;doAct(demo.acts[demo.i++],true);}
const actName=a=>a===4?'Spin':a===5?'Flip':`Roll ${dirName(a)}`;
function demoUI(){
  $('demo').hidden=$('steps').hidden=!demo;$('bar').hidden=!!demo;if(!demo)return;
  $('steps').innerHTML=demo.acts.map((a,i)=>`<li class="${i<demo.i?'on':''}${i===demo.i-1?' now':''}" aria-label="${actName(a)}">${a<4?ic('up').replace('<svg',`<svg style="transform:rotate(${45+turned(a)*90}deg)"`):ic(a===4?'spin':'flip')}</li>`).join('');
  $('d-play').innerHTML=ic(demo.done?'reset':demo.play?'pause':'ad')+(demo.done?'Again':demo.play?'Pause':'Play');$('d-step').disabled=demo.done;
  note=demo.done?'That is the way. Now you try!':demo.i?`${demo.i} of ${demo.acts.length}: ${actName(demo.acts[demo.i-1]).toLowerCase()}`:`Fewest possible: ${L.par} rolls`;
}
// Stars: 3 for a good solve, not only a perfect one. These are rolls above the fewest possible.
const SPARE3=p=>Math.max(2,Math.round(p*.3)),SPARE2=p=>Math.max(5,Math.round(p*.65));
function rate(){if(prog.seen[L.id])return 1;return used<=L.par+SPARE3(L.par)?3:used<=L.par+SPARE2(L.par)?2:1;}
/* ---------- TUTORIAL: five tiny boards that each teach one thing ---------- */
const LESSONS=[
  {map:['ST'],n:4,say:'Swipe toward the yellow box. One swipe, one roll.',done:'That is all the moving there is.'},
  {map:['S.','T.'],n:0,say:'The box wants its own number on top. Straight there is wrong, so go the long way.',done:'Same box, different route, different number. That is the whole game.'},
  {map:['SRT'],n:2,say:'Roll onto the blue token to pick up a spin.',done:'Spin turns the sides and keeps the top. Handy when the route is too short.'},
  {map:['SFT'],n:1,say:'Pick up the purple token, then reach the box.',done:'Flip swaps the top with the bottom. They always add up to 7.'},
  {map:['KST'],n:4,say:'The box is locked. Fetch the key first.',done:'You know everything now. No excuses left.'},
];
LESSONS[1].n=(()=>{let o=0;for(const k of[1,2,3])o=C.TURN[o][k];return C.ORI[o][0]})();
function lesson(i){const l=LESSONS[i-1];L=C.parse({id:0,map:l.map,n:l.n,die:[1,3,2],par:0,moves:99});L.lesson=i;L.hard=false;L.par=C.solve(L).d;present();}
function lessonDone(){
  over=true;queued=null;refresh();snd.win();const[x,z]=xy(S.i),i=L.lesson,last=i===LESSONS.length;burst(x,.7,z,30,['#ffc928','#e8322c','#2f8fe0','#ffffff'],2.4,.16,9);if(last){prog.taught=1;keep();}
  setTimeout(()=>{if(!over||L.lesson!==i)return;sheet(`<h2>${last?'Tutorial done':'Nice!'}</h2><p>${LESSONS[i-1].done}</p><div class="col"><button class="big go" data-lesson="${last?0:i+1}">${last?'Start playing':'Next lesson'}</button><button class="big" data-do="home">Main menu</button></div>`);},calm.matches?100:650);
}
/* ---------- MAIN MENU: the village itself is the picture ---------- */
function showMenu(on){
  inMenu=on;document.body.classList.toggle('home',on);$('home').hidden=!on;if(!on)return;
  menuText();
}
function menuText(){
  const fresh=!Object.keys(prog.stars).length,u=Account.user;
  $('m-play').innerHTML=`${ic('ad')}<span>${fresh?'Play':'Continue'}<small>Level ${prog.cur}${LV[prog.cur-1]?.hard?', a hard one':''}</small></span>`;
  $('m-learn').classList.toggle('new',fresh&&!prog.taught);
  $('m-shop').innerHTML=ic('star')+`Shop<i>${wallet()}</i>`;
  $('m-acct').hidden=!Account.available;$('m-acct').innerHTML=ic('user')+`<span>${u?'Signed in as '+esc(u.name||u.email):'Sign in to save your progress'}</span>`;
}
function goMenu(){
  if(anim||!L)return;if(L.lesson||over||demo)load(prog.cur);$('intro').hidden=true;showMenu(true);refit();
}
function play(){ // picks up exactly where the level was left
  showMenu(false);refit();if(L.hard&&!used)load(L.id);
}
function refit(){back=false;swing=null;viewBtn();fit();fitAim();buildBoard();refresh();zoom=calm.matches?1:.45;snapCam();}
function win(){
  if(L.lesson){lessonDone();return;}
  over=true;queued=null;const s=rate(),n=L.id,first=prog.max;const paid=(prog.wins[n]||0)<STAR_RUNS;prog.stars[n]=Math.max(prog.stars[n]||0,s);if(paid){prog.wins[n]=(prog.wins[n]||0)+1;prog.got[n]=(prog.got[n]||0)+s;}
  const more=STAR_RUNS-prog.wins[n];prog.max=Math.max(first,Math.min(LV.length,n+1));keep();
  Services.levelDone({level:n,boughtSpins:L.extra,boughtFlips:L.extraF,rolls:used,stars:s,totalStars:total(),actions});
  refresh();snd.win();const[x,z]=xy(S.i);burst(x,.7,z,44,['#ffc928','#e8322c','#2f8fe0','#8f55cf','#ffffff'],2.6,.17,9);
  if(!calm.matches)run(620,t=>{const h=Math.sin(t*Math.PI);rig.position.y=HALF+h*.8;rig.quaternion.setFromAxisAngle(Y,t*Math.PI*2)});
  setTimeout(()=>{if(!over||L.id!==n)return;
    for(let i=0;i<s;i++)setTimeout(()=>snd.star(i),120+i*170);
    sheet(`<div class="stars rate" role="img" aria-label="${s} of 3 stars">${stars(s)}</div><h2>${L.hard?'Hard level':'Level'} ${n} solved</h2><p>${used} roll${used===1?'':'s'}. ${used<=L.par?'That is the fewest possible!':s<3&&!prog.seen[n]?`Use ${L.par+SPARE3(L.par)} or fewer for 3 stars.`:`The best possible is ${L.par}.`}${prog.seen[n]?' Solution seen, so 1 star.':''}</p>
    <p class="earn">${paid?`<b>+${s} star${s>1?'s':''}</b> ${more?`You can earn stars here ${more} more time${more>1?'s':''}.`:'That was the last time this level gives stars.'}`:'This level has given all its stars. Play on for fun!'}</p>
    <div class="col">${n<LV.length?'<button class="big go" data-do="onward">Next level</button>':''}<button class="big" data-do="again">Play again</button><button class="big" data-do="home">Main menu</button></div>`);},calm.matches?100:800);
}
function fail(){
  if(!over)return;const can=adMoves<MAX_AD_MOVES;pending=null;
  sheet(`<h2>Out of rolls</h2><p>Keep going from right here, or start this level again. ${purse()}</p>
  <div class="col">${choices('rolls',can)}<button class="big" data-do="again">${ic('reset')}Try again</button><button class="big" data-do="help">${ic('hint')}See the solution</button></div>`);
}

/* ---------- HUD ---------- */
const tool=(id,icon,name,badge)=>{const b=$(id);b.innerHTML=ic(icon)+name+(badge===undefined?'':`<i>${badge||ic('ad')}</i>`);b.setAttribute('aria-label',name+(badge===undefined?'':badge?`, ${badge} left`:', watch an ad for more'));};
function refresh(){
  if(L.lesson&&!over){if(!note)note=LESSONS[L.lesson-1].say;if(hintAct<0){const q=C.solve(L,S);hintAct=q?q.first:-1;if(!q)note='That path is closed now. Press Restart and try again.';}}
  for(const m of[goalNum,goalLock,...peeks])m.rotation.y=Math.PI/4+(back?Math.PI:0);const sb=back?-1:1;
  demoUI();$('shop').hidden=!!L.lesson;$('title').innerHTML=(L.lesson?`Lesson ${L.lesson} of ${LESSONS.length}`:'Level '+L.id)+(L.hard?'<em>Hard</em>':'');$('goal').classList.toggle('hard',L.hard);const l=left();$('left').textContent=dev.rolls||L.lesson?'∞':l;$('left').className=l<=2?'low':'';$('leftw').textContent=l===1?'roll':'rolls';
  $('face').innerHTML='<rect x="1" y="1" width="38" height="38" rx="11" fill="#e8322c"/>'+PIPS[L.n].map(([a,b])=>`<circle cx="${20+a*10}" cy="${20+b*10}" r="${L.n===1?5.5:3.8}" fill="#fff8e6"/>`).join('');$('face').setAttribute('aria-label',L.n);
  const kt=C.bits(L.m.K),kh=bank(S,'K');$('keys').hidden=!kt;$('upw').hidden=!!kt;$('keys').innerHTML=ic('key')+`<span>${kh}/${kt}</span>`;
  tool('undo','undo','Undo',L.lesson?undefined:dev.help?'∞':undos+prog.bag.undo);$('undo').disabled=!history.length||over;
  tool('reset','reset','Restart');tool('hint','hint','Help');
  const own=dev.help||L.lesson?0:1,sp=here(4)+own*prog.bag.spin,fl=here(5)+own*prog.bag.flip;
  $('shop').innerHTML=ic('star')+`<b>${wallet()}</b>`;$('shop').setAttribute('aria-label',`Shop, ${wallet()} stars to spend`);
  $('spin').hidden=!L.m.R&&(L.lesson||L.id<4&&!prog.bag.spin);$('flip').hidden=!L.m.F&&(L.lesson||L.id<4&&!prog.bag.flip);$('hint').hidden=!!L.lesson;
  for(const[id,n,nm]of[['spin',sp,'Spin'],['flip',fl,'Flip']]){$(id).innerHTML=ic(id)+nm+`<i>${n}</i>`;$(id).setAttribute('aria-label',`${nm} the die, ${n} ready`);$(id).disabled=over;$(id).classList.toggle('ready',!over&&here(id==='flip'?5:4)>0);
    $(id).classList.toggle('empty',!n);if(!n){$(id).querySelector('i').innerHTML=L.lesson?0:dev.help?'∞':ic('plus');$(id).setAttribute('aria-label',`Get a ${id}`);}}
  $('msg').textContent=note;
  items.forEach((g,j)=>g.visible=!(S.m>>j&1));
  const openG=kh===kt;goalTile.material.color.copy(col(openG?'#ffc928':'#b3b0b5'));goalNum.visible=S.i!==L.target;goalLock.visible=!openG&&S.i!==L.target;goalLock.position.set(cx(L.target)-.16*sb,.012,cz(L.target)+.16*sb);
  if(openG){goalNum.position.set(cx(L.target),.012,cz(L.target));goalNum.scale.set(.6,1,.75);}else{goalNum.position.set(cx(L.target)+.15*sb,.012,cz(L.target)-.15*sb);goalNum.scale.set(.4,1,.5);}
  ring.visible=hintAct>=0&&hintAct<4;if(ring.visible){const i=L.next[S.i][hintAct];ring.position.set(cx(i),.03,cz(i));}
  peeks.forEach((p,k)=>{const i=L.next[S.i][k];p.visible=showPeek()&&!over&&i>=0&&i!==L.target;if(p.visible){const d=C.DIRS[k];p.material.map=numTex(C.ORI[C.TURN[S.o][k]][0],'#143d10');p.position.set(cx(i)+d.x*.18,.02,cz(i)+d.y*.18);}});
  pose();
}
const sheet=(h,full)=>{$('intro').hidden=true;$('sheet').innerHTML=`<div class="panel" role="dialog" aria-modal="true">${h}</div>`;$('sheet').className=full?'full':'';$('sheet').hidden=false;$('sheet').querySelector('[aria-current],.go,.reward,button')?.focus({preventScroll:false});};
const close=()=>{$('sheet').hidden=true;$('sheet').innerHTML='';if(inMenu)menuText();};
const X_BTN=`<button class="sq" data-do="close" aria-label="Close">${ic('close')}</button>`;
let page=0;const PER=25;
function levelSheet(p){
  page=Math.max(0,Math.min(Math.ceil(LV.length/PER)-1,p));const a=page*PER+1,b=Math.min(LV.length,a+PER-1);let h='';
  for(let n=a;n<=b;n++){const lock=!dev.all&&n>prog.max;h+=`<button data-lv="${n}" class="${LV[n-1].hard?'hard':''}" ${lock?'disabled':''} ${n===L.id?'aria-current="true"':''} aria-label="Level ${n}${LV[n-1].hard?', hard':''}${lock?', locked':`, ${prog.stars[n]||0} stars`}">${n}<small>${lock?'':stars(prog.stars[n]||0)}</small></button>`;}
  sheet(`<div class="top"><div><h2>Levels</h2><span>${wallet()} stars to spend, ${total()} earned</span></div>${X_BTN}</div><div class="pages"><button class="sq" data-page="-1" aria-label="Earlier levels" ${page?'':'disabled'}>${ic('prev')}</button><b>${a} to ${b}</b><button class="sq" data-page="1" aria-label="Later levels" ${b<LV.length?'':'disabled'}>${ic('next')}</button></div><div class="grid">${h}</div><p class="fine">Solve a level to open the next one. Each level gives stars ${STAR_RUNS} times. Orange levels are hard.</p>`,1);
}
/* ---------- ACCOUNT (saving itself is in account.js) ---------- */
const esc=t=>String(t).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const SYNC={saved:'All progress saved',saving:'Saving',offline:'Not saved yet. It will retry when you are online'};
const signBtn=()=>`<button class="big go" data-acc="in" ${Account.ready?'':'disabled'}>${Account.ready?'Continue with Google':'Getting ready'}</button>`;
function accountBox(){
  if(!Account.available)return'';const u=Account.user;if(!u)Account.load().then(()=>acctRefresh());
  return`<div class="acct" id="acct">${acctInner()}</div>`;
}
function acctInner(){const u=Account.user;
  return u?`<b>${esc(u.name||u.email)}</b><span id="sync">${SYNC[Account.sync]}</span><div class="packs"><button data-acc="out">Sign out</button><button data-acc="del">Delete account</button></div>`
    :`<b>Save your progress</b><span>Sign in to keep your levels, stars and powerups on every phone and computer.</span>${signBtn()}`;}
function acctRefresh(){const a=$('acct');if(a)a.innerHTML=acctInner();const b=$('sheet').querySelector('.ask');if(b)b.innerHTML=signBtn();}
function askSignIn(){
  sheet(`<h2>Keep your progress</h2><p>You have solved ${Object.keys(prog.stars).length} level${Object.keys(prog.stars).length===1?'':'s'} and have ${wallet()} stars. Sign in so you never lose them, even on a new phone.</p><div class="col"><div class="ask">${signBtn()}</div><button class="big" data-do="next">Not now</button></div><p class="fine">You can sign in later from Settings.</p>`);
  Account.load().then(ok=>{acctRefresh();if(!ok)say('Sign-in could not load. You can try again later from Settings.');});
}
let acting=false;
async function accountDo(a){
  if(acting)return;
  if(a==='del'){sheet(`<h2>Delete your account?</h2><p>This erases your saved levels, stars and powerups everywhere. It cannot be undone. Google will ask you to confirm it is you.</p><div class="col"><button class="big go" data-acc="del2">Delete everything</button><button class="big reward" data-acc="back">Keep my account</button></div>`,1);return;}
  if(a==='back'){settings();return;}
  acting=true;say(a==='in'?'Finish signing in with Google in the window that opened':a==='out'?'Saving, then signing out':'Deleting');
  let t='';try{t=await Account[a==='in'?'signIn':a==='out'?'signOut':'remove']();}catch{t='That did not work. Please try again.';}finally{acting=false;}
  say(t);if(!t&&a!=='in'){load(1);goMenu();}
}
Account.init({
  get:()=>prog,
  adopt(p){const{v,...rest}=p;Object.assign(prog,rest);keep();if(L&&!L.lesson&&!anim)refresh();else if(L)$('shop').querySelector('b').textContent=wallet();},
  status(){if(inMenu)menuText();const e=$('sync');if(e&&Account.user)e.textContent=SYNC[Account.sync];else acctRefresh();},
  signedIn(){ // carry on where the player was; a new device jumps to their level
    if(!L)return;const asking=!!$('sheet').querySelector('.ask');acctRefresh();if(inMenu){if(!used&&!prog.stars[prog.max]&&Object.keys(prog.stars).length){L=null;load(prog.max);showMenu(true);refit();}menuText();return;}
    if(L.lesson)return;if(asking){load(Math.max(L.id+1,Math.min(prog.max,LV.length)));}
    else if(L&&!used&&!demo&&prog.max>L.id&&Object.keys(prog.stars).length&&!prog.stars[L.id]){load(prog.max);}
    note=`Signed in. Your progress is saved.`;refresh();},
});
function settings(){
  const box=(id,t,on)=>`<label class="set"><span>${t}</span><input type="checkbox" id="o-${id}" ${on?'checked':''}></label>`;
  sheet(`<div class="top"><h2>Settings</h2>${X_BTN}</div>${box('sound','Sound effects',!opt.mute)}${box('music','Music',opt.music)}${box('nature','Birds and water',opt.nature)}${box('fx','Soft focus and glow',opt.fx)}${box('peek','Show next numbers',showPeek())}<label class="set"><span>Swipe</span><select id="o-mode"><option value="diag">along tile edges</option><option value="straight" ${opt.mode==='straight'?'selected':''}>up, down, left, right</option></select></label>${accountBox()}<p class="links"><a href="how-to-play.html">How to play</a><a href="privacy.html">Privacy</a></p>`,1);
}
/* ---------- DEVELOPER PANEL (only when DEV is true) ---------- */
function devSheet(){
  const box=(id,t)=>`<label class="set"><span>${t}</span><input type="checkbox" data-d="${id}" ${dev[id]?'checked':''}></label>`,b=(id,t)=>`<button data-dev="${id}">${t}</button>`;
  sheet(`<div class="top"><h2>Developer</h2>${X_BTN}</div><div class="jump"><label for="d-n">Go to level</label><input id="d-n" type="number" inputmode="numeric" min="1" max="${LV.length}" value="${L.id}">${b('go','Go')}</div>
  <div class="two">${b('hard','Next hard level')}${b('solve','Play solution')}${b('win','Win now')}${b('lose','Run out of rolls')}${b('stars','Add 10 stars')}${b('bag','Fill the bag')}${b('reset','Reset progress')}</div>
  ${box('all','Unlock all levels')}${box('info','Show speed and level info')}${box('rolls','Unlimited rolls')}${box('help','Free undos, hints, solutions and spins')}${box('ads','Skip ads, give reward at once')}`,1);
}
function devDo(k){
  if(k==='go')load(+$('d-n').value||1);
  else if(k==='hard'){const i=LV.findIndex(l=>l.hard&&l.id>L.id);load(i<0?L.id:i+1);}
  else if(k==='solve')startDemo();
  else if(k==='win'){restart();S={...S,i:L.target,o:C.ORI.findIndex(o=>o[0]===L.n),m:(1<<L.items.length)-1};used=L.par;win();}
  else if(k==='lose'){dev.rolls=false;restart();used=L.moves;over=true;refresh();snd.fail();fail();}
  else if(k==='stars'){prog.bonus+=10;keep();devSheet();const t=document.createElement('p');t.className='fine';t.textContent=`You now have ${wallet()} stars to spend.`;$('sheet').firstChild.append(t);}
  else if(k==='bag'){for(const i in prog.bag)prog.bag[i]+=5;keep();close();note='5 of each powerup added.';refresh();}
  else if(k==='reset'){Object.assign(prog,{max:1,cur:1,stars:{},wins:{},got:{},seen:{},spent:0,bonus:0,bag:{spin:0,flip:0,undo:0,hint:0},asked:0});load(1);}
}
const setFx=on=>{opt.fx=on;quality=2;store.set('fx',on?'on':'off');fit();placeCam(zoom);};
$('sheet').addEventListener('change',e=>{const t=e.target,on=t.checked;
  if(t.id==='o-sound'){opt.mute=!on;store.set('mute',on?'':1);Sound.set('sfx',on);Services.soundChanged(on||opt.music);}for(const k of['music','nature'])if(t.id==='o-'+k){opt[k]=on;store.set(k,on?'on':'off');Sound.set(k,on);}if(t.id==='o-peek'){opt.peek=on;store.set('peek',on?1:'');refresh();}
  if(t.id==='o-fx')setFx(on);if(t.dataset.d){dev[t.dataset.d]=on;store.set('dev',JSON.stringify(dev));refresh();$('info').hidden=!dev.info;}
  if(t.id==='o-mode'){opt.mode=t.value;store.set('mode',t.value);}});
$('sheet').addEventListener('click',async e=>{
  if(e.target===$('sheet')&&!over){close();return;}
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.lv)load(+d.lv);else if(d.lesson){+d.lesson?lesson(+d.lesson):load(prog.cur);}else if(d.do==='home'){close();goMenu();}else if(d.page)levelSheet(page+ +d.page);
  else if(d.do==='close'){close();if(over){if(C.isWin(L,S))restart();else fail();}}
  else if(d.do==='next')load(L.id+1);else if(d.do==='onward'){const k=ASK_SIGN_IN.findIndex((v,i)=>i>=prog.asked&&L.id>=v);
    if(k>=0&&Account.available&&!Account.user){prog.asked=k+1;keep();askSignIn();}else load(L.id+1);}
  else if(d.acc)accountDo(d.acc);else if(d.do==='again')restart();
  else if(d.buy){const k=d.buy;
    if(d.stay){buy(k,+d.i,()=>{const y=$('sheet').firstChild.scrollTop;shop();const q=$('sheet').firstChild;q.style.animation='none';q.scrollTop=y;q.querySelector(`[data-buy=${k}][data-i="${d.i}"]`).focus({preventScroll:true});});}
    else buy(k,+d.i,()=>{const p=pending;pending=null;close();if(p)p();});
  }else if(d.ad){const k=d.ad,p=pending;offer('+'+word(k,SHOP[k].ad),()=>{if(k==='rolls')adMoves++;give(k,SHOP[k].ad);pending=null;close();if(p)p();});}
  else if(d.do==='hint')hint();else if(d.do==='help')help();else if(d.do==='demo')startDemo();
  else if(d.do==='buy'){if(wallet()>=SOLUTION_STARS){prog.spent+=SOLUTION_STARS;unlockDemo();}}else if(d.do==='adsolve')offer('the full solution',unlockDemo);
  else if(d.dev)devDo(d.dev);
});
addEventListener('click',e=>{if(e.target.closest('button'))snd.tap();},true);
$('menu').onclick=goMenu;$('m-play').onclick=play;$('m-learn').onclick=()=>lesson(1);$('m-set').onclick=$('m-acct').onclick=()=>settings();$('m-shop').onclick=()=>shop();$('m-levels').onclick=()=>levelSheet(Math.floor((prog.cur-1)/PER));
$('m-levels').innerHTML=ic('menu')+'Levels';$('m-learn').innerHTML=ic('hint')+'Tutorial';$('m-set').innerHTML=ic('gear')+'Settings';$('gear').onclick=()=>L&&settings();
$('dev').hidden=!DEV;$('info').hidden=!dev.info;$('dev').onclick=()=>L&&!anim&&devSheet();
$('d-play').onclick=()=>{if(!demo)return;if(demo.done)startDemo();else{demo.play=!demo.play;demo.at=0;refresh();}};$('d-step').onclick=()=>{if(demo){demo.play=false;demoStep();refresh();}};$('d-stop').onclick=()=>{if(!anim||demo)restart();};
$('shop').onclick=()=>L&&shop();$('view').innerHTML=ic('view');$('view').onclick=()=>setView(!back);
$('undo').onclick=undo;$('hint').onclick=help;$('reset').onclick=()=>{if(!anim&&!over)restart();};$('spin').onclick=()=>doAct(4);$('flip').onclick=()=>doAct(5);

/* ---------- BOARD AND SCENERY ---------- */
const TOK={R:{c:'#2f8fe0',i:'spin',say:'Spin ready. Press Spin to turn the die in place.'},F:{c:'#8f55cf',i:'flip',say:'Flip ready. Press Flip to turn the die upside down.'},K:{c:'#f2a81d',i:'key',say:'Got the key!'}};
const coin=new T.CylinderGeometry(.29,.29,.11,32).rotateX(Math.PI/2);
function token(t){
  const g=new T.Group(),c=new T.Mesh(coin,M(TOK[t].c,{roughness:.35}));c.castShadow=true;
  const rim=new T.Mesh(new T.TorusGeometry(.275,.05,10,32),M('#fff3d6',{roughness:.4}));rim.castShadow=true;
  const p=new T.Mesh(new T.PlaneGeometry(.44,.44),new T.MeshBasicMaterial({map:icoTex(TOK[t].i,'#ffffff'),transparent:true,fog:false}));p.position.z=.062;
  g.add(c,rim,p);g.rotation.set(-.35,Math.PI/4,0,'YXZ');return g;
}
const GRASS=['#93c845','#7eb638'],EARTH='#8b5736',STEM='#7d4e30';
function buildBoard(){
  for(const o of[...board.children]){board.remove(o);o.traverse(m=>{if(m.isInstancedMesh)m.dispose();});}
  batch=new Map();items=[];let seed=L.id*9301+7;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const pk=a=>a[Math.floor(rnd()*a.length)],on=(x,z)=>x>=0&&z>=0&&x<L.W&&z<L.H&&L.ok[z*L.W+x];
  const sg=back?-1:1,deep=(x,z)=>back?L.W-1-x+L.H-1-z:x+z; // small = far from the camera
  const tuft=(x,y,z,s=1)=>{for(let k=0;k<3;k++)put(G.blade,['#4f9a24','#66ad2c'][k&1],x+(k-1)*.045*s,y+.05*s,z+(k&1)*.03,.05*s,(.12+.05*(k&1))*s,.05*s,0,(k-1)*.25);};
  const flower=(x,y,z,c)=>{for(let k=0;k<5;k++)put(G.dot,c,x+Math.cos(k*1.257)*.045,y+.03,z+Math.sin(k*1.257)*.045,.07,.035,.07);put(G.dot,'#ffd23e',x,y+.045,z,.05);};
  const bush=(x,y,z,s,c)=>{put(G.orb,'#5d9a2a',x,y+.1*s,z,.42*s,.34*s,.42*s);for(let k=0;k<6;k++){const a=k*2.4,r=.16*s*Math.sqrt(k/5);put(G.dot,c,x+Math.cos(a)*r,y+(.3-r*.45/s)*s,z+Math.sin(a)*r,.15*s);}};
  const puff=(x,y,z,s,c='#7cb52e')=>{put(G.stem,STEM,x,y+.22*s,z,.17*s,.5*s,.17*s);put(G.orb,c,x,y+.78*s,z,.8*s,.86*s,.8*s);for(let k=0;k<4;k++){const a=k*1.571+x;put(G.orb,c,x+Math.cos(a)*.26*s,y+(.62+.22*(k%2))*s,z+Math.sin(a)*.26*s,.44*s);}};
  const spire=(x,y,z,s,c)=>{put(G.stem,STEM,x,y+.18*s,z,.14*s,.4*s,.14*s);put(G.orb,c,x,y+.72*s,z,.52*s,.95*s,.52*s);put(G.orb,c,x,y+1.08*s,z,.3*s,.55*s,.3*s);};
  const pine=(x,y,z,s)=>{put(G.stem,STEM,x,y+.1*s,z,.2*s,.25*s,.2*s);[['#2f7d4b',1.05,.14],['#3b9152',.85,.46],['#4ea65a',.62,.78]].forEach(([c,w,h])=>put(G.cone,c,x,y+h*s,z,w*s,.72*s,w*s));};
  const shroom=(x,y,z,s,c='#e8562c')=>{put(G.stem,'#ffeccb',x,y+.12*s,z,.22*s,.28*s,.22*s);put(G.cap,c,x,y+.2*s,z,.66*s,.62*s,.66*s);[[.16,.1],[-.14,.16],[.02,-.2]].forEach(([a,b])=>put(G.dot,'#fff0d0',x+a*s,y+.45*s,z+b*s,.1*s,.06*s,.1*s));};
  const stump=(x,y,z,s)=>{put(G.stem,'#8a5836',x,y+.13*s,z,.34*s,.28*s,.34*s);put(G.disc,'#e0b070',x,y+.275*s,z,.31*s,.02,.31*s);put(G.disc,'#b98148',x,y+.287*s,z,.15*s,.02,.15*s);};
  const rock=(x,y,z,s)=>put(G.rock,rnd()<.5?'#b9ada0':'#a1968c',x,y+.16*s,z,.7*s,.55*s,.62*s,rnd()*6);
  const lily=(x,z)=>{put(G.disc,'#5fae3a',x,-.4,z,.36,.03,.36);flower(x+.04,-.385,z,'#ff7ba5');};
  const path=(x,y,z,dx,dz,n)=>{for(let k=0;k<n;k++)for(const e of[-.13,.13])put(G.foam2,pk(['#d8c6ae','#c7b39c','#e5d5bd']),x+dx*k*.25+(dz?e:0)+rnd()*.04,y+.015,z+dz*k*.25+(dx?e:0)+rnd()*.04,.23,.07,.22,rnd()*.5);};
  // Storybook cottage: timbered walls, gable, two slopes of puffy shingles, chimney, lit windows.
  const cottage=(x,y,z,s,turn,roof)=>{
    const base=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(Y,(turn?-Math.PI/2:0)+(back?Math.PI:0)),new T.Vector3(s,s,s)),o=new T.Object3D();
    const p=(geo,c,X,Yy,Z,a,b=a,d=a,rx=0,ry=0)=>{o.position.set(X,Yy,Z);o.rotation.set(rx,ry,0);o.scale.set(a,b,d);o.updateMatrix();putM(geo,c,base.clone().multiply(o.matrix));};
    const wall=pk(['#f6e6cb','#f1dcc0','#fbeed6']),T1='#7a4a2e',A=.87;
    p(G.slab,'#a39383',0,.06,0,1.16,.16,.98);p(G.slab,wall,0,.4,0,1.08,.78,.9);p(G.gable,wall,0,.74,0,1.02,.62,.88);
    for(const e of[-1,1]){p(G.beam,T1,.535,.42,e*.4,.08,.74,.09);p(G.beam,T1,e*.49,.42,.435,.09,.74,.08);p(G.beam,T1,.54,.98,e*.2,.07,.62,.08,-e*.62);}
    p(G.beam,T1,.54,.76,0,.08,.09,.9);p(G.beam,T1,0,.74,.44,1.06,.08,.08);
    p(G.beam,'#a5562f',.55,.3,-.02,.08,.5,.3);p(G.dot,'#ffd45a',.6,.3,.07,.05);p(G.beam,'#6e3f26',.54,.58,-.02,.1,.09,.4);
    for(const[X,Yy,Z,r]of[[.55,1,0,0],[-.2,.47,.455,1],[.2,.47,.455,1]]){p(G.beam,'#ffffff',X,Yy,Z,r?.28:.05,.28,r?.05:.26);p(G.beam,'*#ffd27a',X+(r?0:.02),Yy,Z+(r?.02:0),r?.2:.05,.2,r?.05:.18);}
    for(const e of[-1,1]){ // slopes
      p(G.beam,roof[1],0,1.03,e*.33,1.26,.08,.98,e*A);
      for(let r=0;r<5;r++){const t=(r+.4)/5,n=6;for(let k=0;k<n;k++){const X=(k-(n-1)/2)*.222+(r&1?.05:-.05);p(G.shin,roof[(k*7+r*3+(e>0?1:0))%3?0:2],X,.71+t*.68+(1-t)*.0,e*(.66-t*.62),.235,.09,.25,e*(A+.1),(rnd()-.5)*.12);}}
    }
    for(let k=0;k<6;k++)p(G.shin,roof[1],(k-2.5)*.225,1.45+(k===0||k===5?.03:0),0,.24,.14,.24);
    p(G.beam,'#a8593c',-.3,1.4,-.3,.22,.62,.22);p(G.beam,'#c9744f',-.3,1.7,-.3,.28,.1,.28);
    if(rnd()<.8){p(G.dot,'#e5683a',.66,.12,.3,.14);p(G.dot,'#ff9b3d',.68,.14,-.34,.15);p(G.dot,'#f06a8d',.66,.13,-.46,.12);}
  };
  const ROOF=[['#f0b429','#cf8a1e','#f7c94a'],['#2f8f86','#1f6b68','#45a99b'],['#dd6a2c','#b04c1e','#ee8642'],['#e0637d','#b5455f','#ee8297'],['#c9473b','#9c322b','#dd6353']];
  const near=(x,z)=>{vv.set(x,0,z).project(cam);const m=back?1.22:1;return Math.abs(vv.x)<(1.15+.56/cam.aspect)*m&&vv.y>-1.25*m&&vv.y<1.12*m;};
  const turf=(x,z,w,d,y,h,g)=>{put(G.slab,EARTH,x,y-.2-h/2,z,w*.97,h,d*.97);put(G.slab,g,x,y-.13,z,w,.27,d);}; // grass over earth
  // playable tiles: bright turf with a crisp checker, standing on brown earth
  for(let i=0;i<L.N;i++){if(!L.ok[i])continue;const[x,z]=xy(i);
    put(G.foam,'#7fd0f5',x,-.5,z,1.14,.2,1.14);put(G.slab,EARTH,x,-.4,z,.9,.42,.9);
    if(i!==L.target)put(G.tile,GRASS[(x+z)&1],x,-.15,z,1);
    const busy=i===L.target||L.itemAt[i]>=0;
    if(!busy){const r=rnd(),px=x+(rnd()<.5?-.3:.3),pz=z+(rnd()<.5?-.3:.3);if(r<.4)tuft(px,0,pz);else if(r<.62)flower(px,0,pz,pk(['#ffffff','#ff8fb0','#ffa23e']));}
  }
  // gaps: tall things only where nothing playable sits behind them on screen
  for(let z=-1;z<=L.H;z++)for(let x=-1;x<=L.W;x++){if(on(x,z))continue;const inside=x>=0&&z>=0&&x<L.W&&z<L.H,clear=!on(x-sg,z-sg)&&!on(x-sg,z)&&!on(x,z-sg)&&!on(x-2*sg,z-2*sg),r=rnd();
    if(clear&&(deep(x,z)<1||r<.3)&&r<.55){put(G.foam,'#7fd0f5',x,-.5,z,1.1,.2,1.1);turf(x,z,.94,.94,-.17,.2,'#5f9f2e');if(r<.2)pine(x,-.2,z,.95);else if(r<.4)puff(x,-.2,z,.85);else spire(x,-.2,z,.95,pk(['#e07a2d','#4f8fd0','#d9563c']));}
    else if(inside||r<.4){if(r<.28){rock(x,-.46,z,.8);rock(x+.3,-.46,z+.2,.4);}else if(r<.5)lily(x+rnd()*.3-.15,z+rnd()*.3-.15);}
  }
  // the village around the board: lower and deeper green, so it never reads as playable
  const mx=(L.W-1)/2,mz=(L.H-1)/2,FL=['#ff8a2b','#f5628c','#ffc22e','#ffffff','#e5482f'];
  for(let gz=-9;gz<=9;gz++)for(let gx=-9;gx<=9;gx++){
    const x=mx+gx*2.15,z=mz+gz*2.15,out=Math.max(-x-1.2,x-L.W-.2,-z-1.2,z-L.H-.2);
    if(out<.8||!near(x,z)||rnd()<.14)continue;
    const front=sg*(x+z)>sg*(mx+mz)+1,w=1.8+rnd()*.35,d=1.8+rnd()*.35,y=-.27,n=rnd(),q=()=>rnd()*.8-.4;
    put(G.foam,'#7fd0f5',x,-.53,z,w+.26,.2,d+.26);turf(x,z,w,d,y,.24,pk(['#6aa82c','#75b331','#5f9d2b']));
    if(!front){
      if(n<.5){const t=rnd()<.5;cottage(x-.12*sg,y,z-.12*sg,.98,t,pk(ROOF));path(x+(t?0:.62)*sg,y,z+(t?.62:0)*sg,t?0:sg,t?sg:0,2);bush(x+.68*sg,y,z+.68*sg,.75,pk(FL));}
      else if(n<.66){pine(x-.4,y,z-.3,1.2);spire(x+.4,y,z-.2,1,pk(['#e07a2d','#4f8fd0','#d9563c']));bush(x,y,z+.55*sg,.8,pk(FL));}
      else if(n<.86){puff(x-.3*sg,y,z-.25*sg,1.25);stump(x+.5*sg,y,z+.1,.9);bush(x+.1,y,z+.62*sg,.8,pk(FL));shroom(x-.6*sg,y,z+.5*sg,.5);}
      else{shroom(x,y,z,1.3);shroom(x+.5,y,z+.4,.7,'#f08a2c');bush(x-.6,y,z+.5,.7,pk(FL));}
    }else{
      if(n<.3){shroom(x+q(),y,z+q(),.7);stump(x+q(),y,z+q(),.9);}else if(n<.55){path(x-.75,y,z+q()*.5,1,0,7);bush(x+q(),y,z+.6,.8,pk(FL));}else if(n<.8){stump(x-.3,y,z+.2,1);rock(x+.4,y,z-.3,.7);}else puff(x,y,z,.62);
      bush(x+q()*1.6,y,z+q()*1.6,.8,pk(FL));bush(x+q()*1.6,y,z+q()*1.6,.65,pk(FL));
    }
    for(let k=0;k<3;k++)flower(x+q()*1.8,y,z+q()*1.8,pk(FL));tuft(x+q()*1.6,y,z+q()*1.6,1.4);
  }
  for(let k=0;k<70;k++){const x=mx+rnd()*26-13,z=mz+rnd()*26-13,w=.35+rnd()*.4;if(!near(x,z))continue;put(G.foam,'#8fdcfa',x,-.425,z,w,.03,.06,Math.PI/4);if(k&1)put(G.foam,'#8fdcfa',x+.2,-.425,z+.05,w*.5,.03,.06,Math.PI/4);}
  for(const[geo,list]of batch){const m=new T.InstancedMesh(geo,geo===G.foam||geo===G.foam2?foamM:white,list.length);list.forEach(([c,mat],i)=>{m.setMatrixAt(i,mat);const k=c[0]==='*';m.setColorAt(i,k?col(c.slice(1)).multiplyScalar(1.5):col(c))});m.castShadow=![G.disc,G.foam,G.foam2,G.dot,G.blade,G.shin].includes(geo);m.receiveShadow=true;m.frustumCulled=false;board.add(m);}
  // moving or changing parts
  const[tx,tz]=xy(L.target);goalTile=new T.Mesh(G.tile,M('#ffc928',{roughness:.5,emissive:col('#ff9d1e')}));goalTile.position.set(tx,-.15,tz);goalTile.receiveShadow=goalTile.castShadow=true;
  goalNum=decal(numTex(L.n,'#4a2410'),.6);goalLock=decal(icoTex('lock','#3f3a44'),.42);
  ring=new T.Mesh(new T.TorusGeometry(.42,.05,8,36).rotateX(-Math.PI/2),M('#ffffff',{emissive:col('#8a8a60')}));
  peeks=[0,1,2,3].map(()=>decal(numTex(1,'#143d10'),.42));
  L.items.forEach(it=>{const g=token(it.t);g.position.set(cx(it.i),.42,cz(it.i));items.push(g);});
  board.add(goalTile,goalNum,goalLock,ring,...peeks,...items);
}

/* ---------- CAMERA ----------
   Full view: the whole board from the front corner.
   Behind view: closer, from the opposite corner, following the die, so its other two sides show. */
const vv=new T.Vector3(),VIEW={front:{a:Math.PI/4,el:.74},back:{a:Math.PI*1.25,el:.64}},cur={a:Math.PI/4,el:.74,d:20,t:new T.Vector3()},dirV=new T.Vector3();
const dirOf=(a,el,v=new T.Vector3())=>v.set(Math.cos(el)*Math.cos(a),Math.sin(el),Math.cos(el)*Math.sin(a));
let back=false,swing=null,hud=[100,110];
const aim=(t,dir,d)=>{cam.position.copy(t).addScaledVector(dir,d);cam.lookAt(t);cam.updateMatrixWorld();};
// Where the camera wants to be for the view in use.
function goalCam(){
  const v=back?VIEW.back:VIEW.front;if(!back)return{...v,d:v.d,t:v.t};
  const d=Math.max(11.5,v.d*.62),dir=dirOf(v.a,v.el),up=new T.Vector3(0,1,0).addScaledVector(dir,-dir.y).normalize();
  // look slightly ahead of the die, toward the middle of the board, and clear of the buttons
  const t=new T.Vector3(rig.position.x*.72+(L.W-1)/2*.28,.2,rig.position.z*.72+(L.H-1)/2*.28).addScaledVector(up,-(hud[1]-hud[0])/innerHeight*Math.tan(cam.fov*Math.PI/360)*d);
  return{...v,d,t};
}
// z runs 0 to 1: each level opens slightly further back and drifts in.
function placeCam(z){const e=1-Math.pow(1-z,3);aim(cur.t,dirOf(cur.a,cur.el,dirV),cur.d*(1.17-.17*e));}
function snapCam(){const g=goalCam();cur.a=g.a;cur.el=g.el;cur.d=g.d;cur.t.copy(g.t);swing=null;placeCam(zoom);}
function moveCam(dt){
  if(inMenu){if(!calm.matches){cur.a=VIEW.front.a+Math.sin(performance.now()/4200)*.1;placeCam(zoom);}return false;} // the village sways gently
  if(swing){swing.t=Math.min(1,swing.t+dt/(calm.matches?.01:.85));const e=ease(swing.t),g=goalCam(),f=swing.from;
    cur.a=f.a+(g.a-f.a)*e;cur.el=f.el+(g.el-f.el)*e;cur.d=f.d+(g.d-f.d)*e;cur.t.lerpVectors(f.t,g.t,e);
    if(!swing.built&&swing.t>=.5){swing.built=true;const keepA={...cur,t:cur.t.clone()};fitAim();buildBoard();Object.assign(cur,{a:keepA.a,el:keepA.el,d:keepA.d});cur.t.copy(keepA.t);refresh();}
    if(swing.t===1)swing=null;placeCam(zoom);return true;}
  if(back){const g=goalCam(),k=1-Math.exp(-dt*5);if(cur.t.distanceToSquared(g.t)>1e-6){cur.t.lerp(g.t,k);placeCam(zoom);return true;}}
  return false;
}
function setView(b){if(!L||b===back||swing)return;back=b;hintAct=-1;swing={t:0,from:{a:cur.a,el:cur.el,d:cur.d,t:cur.t.clone()}};viewBtn();refresh();}
const viewBtn=()=>{$('view').setAttribute('aria-pressed',back);$('view').setAttribute('aria-label',back?'Show the full view':'View from behind the die');};
// Full framing of the board for the current side, used to decide which scenery is needed.
function fitAim(){const v=back?VIEW.back:VIEW.front;aim(v.t,dirOf(v.a,v.el,dirV),v.d*1.17);}
function fit(){
  const W=innerWidth,H=innerHeight;const q=Math.min(quality===2?2:1.25,devicePixelRatio||1);R.setPixelRatio(q);R.setSize(W,H,false);if(fxOn())FX.size(W*q|0,H*q|0);if(!L)return;
  const at=q=>document.querySelector(q).getBoundingClientRect(),wide=inMenu&&innerWidth>=900&&innerHeight>560,sx=wide?.3:0,fw=wide?W*.56:W-28,top=wide?30:inMenu?at('#home h2').bottom+4:at('.goal').bottom+8,bot=wide?30:inMenu?H-at('#m-play').top+16:H-at('.bar:not([hidden])').top+44;hud=[top,bot];
  cam.aspect=W/H;cam.near=4;cam.far=110;cam.updateProjectionMatrix();const tan=Math.tan(cam.fov*Math.PI/360),pts=[];
  for(let i=0;i<L.N;i++)if(L.ok[i])for(const[a,b]of[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){pts.push([cx(i)+a,-.4,cz(i)+b]);pts.push([cx(i)+a*.8,.85,cz(i)+b*.8]);}
  let lo=1,hi=0;
  for(const v of[VIEW.back,VIEW.front]){
    const dir=dirOf(v.a,v.el),t=new T.Vector3((L.W-1)/2,0,(L.H-1)/2),rt=new T.Vector3().crossVectors(Y,dir).normalize(),up=new T.Vector3().crossVectors(dir,rt);let d=20;
    for(let k=0;k<8;k++){
      aim(t,dir,d);let a=9,b=-9,c=9,e=-9;for(const p of pts){vv.set(...p).project(cam);a=Math.min(a,vv.x);b=Math.max(b,vv.x);c=Math.min(c,vv.y);e=Math.max(e,vv.y);}
      t.addScaledVector(rt,((a+b)/2-sx)*tan*d*cam.aspect).addScaledVector(up,((c+e)/2-(bot-top)/H)*tan*d);
      d=Math.max(17,d*Math.max((b-a)/2/(fw/W),(e-c)/2/((H-top-bot)/H)));
    }
    v.d=d;v.t=t;aim(t,dir,d);lo=1;hi=0;for(const p of pts){const y=vv.set(...p).project(cam).y/2+.5;lo=Math.min(lo,y);hi=Math.max(hi,y);}
  }
  // tilt-shift: the top and bottom of the screen always blur, the board itself stays sharp
  FX.band.set(Math.min(.34,Math.max(.2,lo-.01)),Math.max(.68,Math.min(.84,hi+.01)));
  const s=sun.shadow.camera,r=10;Object.assign(s,{left:-r,right:r,top:r,bottom:-r,near:1,far:40});s.updateProjectionMatrix();
  sun.target.position.set((L.W-1)/2,0,(L.H-1)/2);sun.position.copy(sun.target.position).add(new T.Vector3(-7.5,13,2));
}

/* ---------- LOOP ---------- */
const ease=t=>t<.5?2*t*t:1-2*(1-t)*(1-t);
function run(ms,step,done){anim={ms:calm.matches||game.fast?1:ms,t0:performance.now(),step,done};}
let last=0,tick=0;
function update(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(anim){const A=anim,t=Math.min(1,Math.max(0,(now-A.t0)/A.ms));A.step(ease(t));
    if(L&&!over&&A.ms!==undefined&&lean.a>0)pose();
    if(t===1){anim=null;if(A.done)A.done();if(!anim){if(!over)pose();if(queued!==null&&!over){const q=queued;queued=null;doAct(q);}}}}
  if(zoom<1){zoom=Math.min(1,zoom+dt/3.2);placeCam(zoom);}
  camMoving=moveCam(dt);
  if(demo&&demo.play&&!anim&&rise===1&&now>demo.at)demoStep();
  motes.move(calm.matches?0:now/1000);if(goalTile)goalTile.material.emissiveIntensity=goalTile.material.color.b<.2?.1+.07*Math.sin(now/600):0;
  if(rise<1){rise=Math.min(1,rise+dt*2.4);const e=1-Math.pow(1-rise,3);board.position.y=(e-1)*1.1;rig.visible=rise>.45;if(rise>.45&&!anim)rig.position.y=HALF+(1-Math.min(1,(rise-.45)/.55))**2*2;}else{board.position.y=0;rig.visible=true;}
  if(!calm.matches)items.forEach((g,j)=>{g.position.y=.44+Math.sin(now/420+j)*.05;g.rotation.y=Math.PI/2-cur.a+Math.sin(now/700+j)*.28;});
  if(ring?.visible)ring.scale.setScalar(1+Math.sin(now/180)*.06);
  parts=parts.filter(p=>(p.t+=dt)<p.l);
  parts.forEach((p,i)=>{if(p.g)p.v[1]-=p.g*dt;for(let j=0;j<3;j++)p.p[j]+=p.v[j]*dt;po.position.set(...p.p);const f=1-p.t/p.l;po.scale.setScalar(p.s*(p.g?Math.min(1,f*2):f));po.updateMatrix();bits.setMatrixAt(i,po.matrix);bits.setColorAt(i,p.c);});
  bits.count=parts.length;bits.instanceMatrix.needsUpdate=true;bits.instanceColor.needsUpdate=true;
}
let m0=0,mn=0,prev=0;
function meter(now,live){ // frames per second, and a step down in quality on slow phones
  const gap=now-prev;prev=now;if(gap<400&&!game.paused&&!game.lock){slow=slow*.97+gap*.03;if(++frames>90&&slow>30&&quality>0){quality--;frames=0;slow=16;fit();placeCam(zoom);}}
  mn++;if(now-m0>500){fps=Math.round(mn*1000/(now-m0));m0=now;mn=0;if(dev.info&&L){const i=R.info.render;$('info').textContent=`${fps} fps  ${['no effects','low res','full'][opt.fx?quality:0]}  ${Math.round(i.triangles/1000)}k tris\nbest ${L.par}  given ${L.moves}  used ${used}  ${prog.seen[L.id]?'solution seen':''}`;}}
}
function loop(now){
  requestAnimationFrame(loop);if(!L||document.hidden)return;
  // full speed while something moves, half speed when only the tokens bob
  const live=anim||parts.length||rise<1||zoom<1||camMoving||swing||drag;meter(now,live);if(!live&&(tick^=1))return;
  update(now);if(!game.paused)render();
}

/* ---------- INPUT ---------- */
const swipeDir=(dx,dy)=>turned(swipeRaw(dx,dy)),swipeRaw=(dx,dy)=>opt.mode==='straight'?(Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0)):dx>0?(dy>0?1:0):(dy>0?2:3);
let drag=null;
const settle=()=>{if(!anim&&lean.a>0){const a=lean.a;run(110,t=>lean.a=a*(1-t),()=>{lean.a=0;});}};
cv.addEventListener('pointerdown',e=>{if(drag||!L)return;try{cv.setPointerCapture(e.pointerId)}catch{}drag={id:e.pointerId,x:e.clientX,y:e.clientY,used:false};});
cv.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id||drag.used||over)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y,m=Math.hypot(dx,dy);if(m<5)return;const k=swipeDir(dx,dy);
  if(m>=COMMIT_PX){drag.used=true;doAct(k);return;}
  if(!anim&&rise===1){lean={k,a:m/COMMIT_PX*(L.next[S.i][k]>=0?TILT:.14)};pose();}
});
const up=e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y,s=drag;drag=null;
  if(!s.used&&e.type==='pointerup'&&Math.hypot(dx,dy)>=FLICK_PX)doAct(swipeDir(dx,dy));else settle();};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
addEventListener('keydown',e=>{
  if(!L||e.ctrlKey||e.metaKey||e.altKey)return;
  if(inMenu){if(e.key==='Escape')close();return;}
  if(!$('sheet').hidden){if(e.key==='Escape'&&!over)close();return;}
  if(document.querySelector('.ad'))return;
  const k={ArrowUp:0,w:0,ArrowRight:1,d:1,ArrowDown:2,s:2,ArrowLeft:3,a:3,q:4,e:5}[e.key];
  if(k!==undefined){e.preventDefault();if(!e.repeat)doAct(k<4?turned(k):k);}else if(e.key==='v')setView(!back);else if(e.key==='z')undo();else if(e.key==='r'&&!anim&&!over)restart();
});
addEventListener('resize',()=>{fit();if(L){fitAim();buildBoard();refresh();snapCam();}});

/* ---------- START ---------- */
const game=window.game={load,lesson,goMenu,inMenu:()=>inMenu,hint:()=>hintAct,act:doAct,undo,fast:false,paused:false,lock:false,render,demo:()=>demo,tris:()=>{const o={};board.children.forEach(m=>{if(m.isInstancedMesh)o[m.geometry.name]=[m.count,Math.round((m.geometry.index||m.geometry.attributes.position).count/3)*m.count]});return o;},wallet,prog,setView,view:()=>back,screen:i=>{const v=new T.Vector3(cx(i),0,cz(i)).project(cam);return[v.x,-v.y]},get screenFixed(){return[...Array(L.N).keys()].map(i=>this.screen(i))},swinging:()=>!!swing,settle:()=>{zoom=rise=1;snapCam();board.position.y=0;rig.visible=true;pose();},state:()=>({id:L.id,...S,top:C.ORI[S.o][0],left:left(),used,over,win:C.isWin(L,S),busy:!!anim,lean:lean.a,queued,info:R.info.render,par:L.par}),next:()=>C.solve(L,S)?.first,
  // the drawn die must agree with the rules: which face really points up, right and left
  drawn:()=>{const f=[[0,1,0,1],[0,-1,0,6],[1,0,0,3],[-1,0,0,4],[0,0,1,2],[0,0,-1,5]];rig.updateMatrixWorld(true);const q=die.getWorldQuaternion(new T.Quaternion());return[[0,1,0],[1,0,0],[0,0,1]].map(t=>f.find(a=>new T.Vector3(a[0],a[1],a[2]).applyQuaternion(q).dot(new T.Vector3(...t))>.9)?.[3]);}};
(async()=>{
  try{const[data]=await Promise.all([Services.levels(),Promise.race([document.fonts?.load('700 100px Fredoka').catch(()=>{}),new Promise(r=>setTimeout(r,1500))])]);LV=data;}
  catch(e){bootFail();return;}
  boot(90);load(Math.min(prog.cur,LV.length));showMenu(true);refit();requestAnimationFrame(loop);requestAnimationFrame(()=>requestAnimationFrame(()=>boot(100)));
})();
}
