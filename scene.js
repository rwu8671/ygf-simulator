// The counter in 3D: scale, bowl, falling food, broth, and the small renders used on the trays.
{
const T=THREE,{sin,cos,min,max,abs,sqrt,PI}=Math,lin=h=>new T.Color(h).convertSRGBToLinear();
const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches;
const newGL=(canvas,o={})=>{const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,...o});r.outputEncoding=T.sRGBEncoding;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.66;return r};
// a softbox kitchen, used only for reflections
function env(r){const s=new T.Scene(),box=(w,h,d,x,y,z,c,k)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);s.add(m)};
 box(20,14,20,0,3,0,'#6b5548',.55);box(8,.1,3,-2,9,1,'#fff6e8',7);box(3,.1,6,5,8.5,-2,'#ffffff',4);box(.1,4,5,-9,4,0,'#ffe2c0',2.4);const p=new T.PMREMGenerator(r),t=p.fromScene(s,.03).texture;p.dispose();return t}
function lights(s,sh){s.add(new T.HemisphereLight('#fff5e6','#7a5a48',.5));const d=new T.DirectionalLight('#fff0da',2.1);d.position.set(-4.5,10,5);if(sh){d.castShadow=true;d.shadow.mapSize.set(1024,1024);const c=d.shadow.camera;c.left=c.bottom=-6;c.right=c.top=6;c.near=2;c.far=22;d.shadow.bias=-.0008;d.shadow.normalBias=.03;d.shadow.radius=4}s.add(d);const f=new T.DirectionalLight('#ffd9c0',.45);f.position.set(6,4,-3);s.add(f)}
const steel=()=>new T.MeshStandardMaterial({color:lin('#c3c8ca'),metalness:.92,roughness:.33,side:T.DoubleSide});

// tray pictures, one per frame, each drawn into its own small canvas
function trays(list,done){let gl;try{gl=newGL(document.createElement('canvas'),{preserveDrawingBuffer:true})}catch(e){return}
 const W=300,H=200;gl.setSize(W,H,false);gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
 const s=new T.Scene();s.environment=env(gl);lights(s,true);const cam=new T.PerspectiveCamera(22,W/H,.1,60);cam.position.set(0,9.6,5.6);cam.lookAt(0,.1,.12);
 const m=steel();m.roughness=.45;m.color=lin('#8f9698');const fl=new T.Mesh(new T.BoxGeometry(9,.1,7),m);fl.position.y=-.36;fl.receiveShadow=true;s.add(fl);
 let i=0;const step=()=>{if(i>=list.length){gl.dispose();gl.forceContextLoss();done&&done();return}
  const [k,cv]=list[i++],z=FOOD.L[k][8].s,fl2=FOOD.L[k][8].flat,G=new T.Group(),geo=FOOD.geo(k),mt=FOOD.mat(k),big=geo.boundingSphere.radius,g=max(.52,min(1.15,big*1.22)),nx=Math.ceil(5.4/g),nz=Math.ceil(3.8/g);let q=i*37;const R=()=>{q=(q*16807+11)%2147483647;return q/2147483647};
  for(let l=0;l<2;l++)for(let a=0;a<nx-l;a++)for(let b=0;b<nz-l;b++){if(l&&R()<.3)continue;const o=new T.Mesh(geo,mt);o.castShadow=o.receiveShadow=true;o.position.set((a-(nx-1-l)/2)*g+(R()-.5)*g*.5,-.3+z*.55+l*z*.95+R()*.08,(b-(nz-1-l)/2)*g+(R()-.5)*g*.5);const t=fl2?.45:.9;o.rotation.set((R()-.5)*t,R()*6.28,(R()-.5)*t);G.add(o)}
  s.add(G);gl.render(s,cam);const x=cv.getContext('2d');cv.width=W;cv.height=H;x.drawImage(gl.domElement,0,0);s.remove(G);setTimeout(step,0)};step()}

// bowl profile: height of the inner wall at radius r
const RIM=3.05,TOP=2.35,floorAt=r=>{const k=max(0,(r-1.15)/(RIM-1.15));return .16+TOP*Math.pow(k,1.75)},slope=r=>(floorAt(r+.01)-floorAt(r-.01))/.02;
const Q=(...a)=>new T.Quaternion().setFromEuler(new T.Euler(...a));
class Kitchen{
 constructor(canvas){
  this.gl=newGL(canvas);const gl=this.gl;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;this.c=canvas;
  const s=this.s=new T.Scene();s.environment=env(gl);lights(s,true);this.cam=new T.PerspectiveCamera(30,1,.1,80);this.items=[];this.level=-1;this.yaw=0;this.fr=0;
  const gnd=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.34}));gnd.rotation.x=-PI/2;gnd.position.y=-1.62;gnd.receiveShadow=true;s.add(gnd);
  const box=(w,h,d,y,m,bev=.12)=>{const sh=new T.Shape(),a=w/2-bev,b=d/2-bev,r=.28;sh.moveTo(-a+r,-b);sh.lineTo(a-r,-b);sh.quadraticCurveTo(a,-b,a,-b+r);sh.lineTo(a,b-r);sh.quadraticCurveTo(a,b,a-r,b);sh.lineTo(-a+r,b);sh.quadraticCurveTo(-a,b,-a,b-r);sh.lineTo(-a,-b+r);sh.quadraticCurveTo(-a,-b,-a+r,-b);const g=new T.ExtrudeGeometry(sh,{depth:h-bev*2,bevelSize:bev,bevelThickness:bev,bevelSegments:4,curveSegments:8});g.rotateX(-PI/2);const o=new T.Mesh(g,m);o.position.y=y+bev;o.castShadow=o.receiveShadow=true;s.add(o);return o};
  box(6.2,1.0,5.3,-1.62,new T.MeshStandardMaterial({color:lin('#34383b'),roughness:.5,metalness:.1}));
  const pl=steel();this.plate=box(5.6,.26,4.6,-.36,pl,.08);
  // display
  const d=this.led=document.createElement('canvas');d.width=512;d.height=150;this.tex=new T.CanvasTexture(d);this.tex.encoding=T.sRGBEncoding;this.tex.anisotropy=4;
  const sc=new T.Mesh(new T.PlaneGeometry(2.9,.85),new T.MeshBasicMaterial({map:this.tex,toneMapped:false}));sc.position.set(0,-1.1,2.665);s.add(sc);
  // bowl
  const pts=[];for(let i=0;i<=26;i++){const r=RIM*i/26;pts.push(new T.Vector2(r,floorAt(r)))}pts.push(new T.Vector2(RIM+.1,TOP+.2),new T.Vector2(RIM+.17,TOP+.17),new T.Vector2(RIM+.14,TOP+.05));for(let i=26;i>=8;i--){const r=RIM*i/26;pts.push(new T.Vector2(r+.1,max(-.06,floorAt(r)-.17)))}pts.push(new T.Vector2(.9,-.1),new T.Vector2(0,-.1));
  const bg=new T.LatheGeometry(pts,96),p=bg.attributes.position,col=new Float32Array(p.count*3),white=lin('#f6efe0'),red=lin('#b3261a');for(let i=0;i<p.count;i++){const j=i%pts.length,out=j>29,y=p.getY(i),c=out&&y>1.55&&y<2.05?red:white;col.set([c.r,c.g,c.b],i*3)}bg.setAttribute('color',new T.BufferAttribute(col,3));
  this.metal=steel();this.china=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.25,clearcoat:1,clearcoatRoughness:.1,side:T.DoubleSide});this.bowl=new T.Mesh(bg,this.metal);this.bowl.castShadow=this.bowl.receiveShadow=true;s.add(this.bowl);
  this.food=new T.Group();s.add(this.food);this.extra=new T.Group();s.add(this.extra);
  const sm=document.createElement('canvas');sm.width=sm.height=64;const x=sm.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,32);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);const st=new T.CanvasTexture(sm);
  this.steam=[...Array(12)].map((_,i)=>{const o=new T.Sprite(new T.SpriteMaterial({map:st,transparent:true,depthWrite:false,opacity:0}));o.userData.p=i/12;s.add(o);return o});
  let dn=null;canvas.addEventListener('pointerdown',e=>{dn=e.clientX;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(dn===null)return;this.yaw-=(e.clientX-dn)*.008;dn=e.clientX;this.wake()});for(const t of['pointerup','pointercancel'])canvas.addEventListener(t,()=>dn=null);
  this.ro=new ResizeObserver(()=>this.size());this.ro.observe(canvas.parentElement);this.size();this.show('0.00')}
 size(){const w=this.c.parentElement.clientWidth,h=this.c.parentElement.clientHeight;if(!w||!h)return;this.gl.setPixelRatio(min(devicePixelRatio||1,this.dpr||2));this.gl.setSize(w,h,false);this.cam.aspect=w/h;
  // fit the scale (about 7.4 wide, 6.6 tall on screen) under the order text and above the buttons
  const f=2*Math.tan(15*PI/180);const pad=h<400?92:105;this.dist=max(8/(f*this.cam.aspect),6.9/(f*max(.4,(h-pad)/h)));this.cam.setViewOffset(w,h,0,-(h<400?40:46),w,h);this.cam.updateProjectionMatrix();this.wake()}
 show(t){if(t===this.txt)return;this.txt=t;const c=this.led.getContext('2d'),SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg','-':'g'},P={a:[9,0,47,0],b:[55,8,55,40],c:[55,54,55,88],d:[9,95,47,95],e:[0,54,0,88],f:[0,8,0,40],g:[9,47,47,47]};c.fillStyle='#150b07';c.fillRect(0,0,512,150);c.lineCap='round';c.lineWidth=12;let x=58;for(const ch of t){if(ch==='.'){c.fillStyle='#ff6a35';c.beginPath();c.arc(x-12,123,8,0,7);c.fill();x+=16;continue}for(const k in P){c.strokeStyle=(SEG[ch]||'').includes(k)?'#ff6a35':'#2c1710';const p=P[k];c.beginPath();c.moveTo(x+p[0],28+p[1]);c.lineTo(x+p[2],28+p[3]);c.stroke()}x+=96}c.fillStyle='#ff6a35';c.font='700 50px Figtree,Arial,sans-serif';c.fillText('lb',420,124);this.tex.needsUpdate=true;this.wake()}
 add(k,settled){const o=FOOD.L[k][8],m=new T.Mesh(FOOD.geo(k),FOOD.bowlMat(k));m.castShadow=m.receiveShadow=!this.noSh;const a=Math.random()*6.28,r=sqrt(Math.random())*1.5,p=new T.Vector3(cos(a)*r,settled?2+this.items.length*.12:6.3,sin(a)*r);
  const it={k,m,s:o.s*.94,p,v:new T.Vector3(0,-4,0),q:Q(Math.random()*6,Math.random()*6,Math.random()*6),t:o.flat?Q((Math.random()-.5)*.8,Math.random()*6.28,(Math.random()-.5)*.8):Q((Math.random()-.5)*1.7,Math.random()*6.28,(Math.random()-.5)*1.7),hit:0};
  m.position.copy(p);m.quaternion.copy(it.q);this.food.add(m);this.items.push(it);this.calm=0;this.wake()}
 pop(){const it=this.items.pop();if(it)this.food.remove(it.m);this.calm=0;this.wake()}
 clear(){this.items=[];this.food.clear();this.extra.clear();this.level=-1;this.cooking=0;this.bowl.material=this.metal;this.steam.forEach(o=>o.material.opacity=0);this.wake()}
 step(dt){const I=this.items,n=I.length;let mv=0;
  for(const a of I){a.o=a.p.clone();let g=-22;if(this.level>0&&a.p.y<this.level-.02){g=9*min(1,(this.level-a.p.y)*2);a.v.multiplyScalar(.9)}a.v.y+=g*dt;a.p.addScaledVector(a.v,dt)}
  for(let z=0;z<5;z++){for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=I[i],b=I[j],dx=b.p.x-a.p.x,dy=b.p.y-a.p.y,dz=b.p.z-a.p.z,R=a.s+b.s,d2=dx*dx+dy*dy+dz*dz;if(d2<R*R&&d2>1e-7){const d=sqrt(d2),k=(R-d)/d*.4;a.p.x-=dx*k;a.p.y-=dy*k;a.p.z-=dz*k;b.p.x+=dx*k;b.p.y+=dy*k;b.p.z+=dz*k;a.hit=b.hit=1}}
   for(const a of I){let r=Math.hypot(a.p.x,a.p.z);const lim=RIM-a.s*.75;if(r>lim){a.p.x*=lim/r;a.p.z*=lim/r;r=lim}const f=slope(r),l=1/sqrt(1+f*f),d=(a.p.y-floorAt(r))*l;if(d<a.s*.8){const k=a.s*.8-d;a.p.y+=k*l;if(r>.01){a.p.x-=a.p.x/r*k*f*l;a.p.z-=a.p.z/r*k*f*l}a.hit=1}}}
  for(const a of I){a.v.copy(a.p).sub(a.o).multiplyScalar(1/dt);const fr=a.hit?.86:.995;a.v.multiplyScalar(fr);const l=a.v.length();if(l>14)a.v.multiplyScalar(14/l);mv=max(mv,l);if(a.hit)a.q.slerp(a.t,.16);else a.q.multiply(Q(.05,.03,.04));a.m.position.copy(a.p);a.m.quaternion.copy(a.q)}
  this.calm=mv<.35?this.calm+1:0}
 pour(b){const c={bone:['#ecd2a2','#d23c18',1],tomato:['#d9431f','#ff9a4a',.8],golden:['#e8ae35','#ffd968',.7],chicken:['#f3e0ac','#ffe9a0',.5],dry:null}[b];
  this.bowl.material=this.china;for(const a of this.items){a.m.geometry=FOOD.cook(a.k)}
  const lift=min(1.62,.95+this.items.length*.03),sp=(o)=>{this.extra.add(o);return o};
  if(c){const cv=document.createElement('canvas');cv.width=cv.height=512;const x=cv.getContext('2d');x.fillStyle=c[0];x.fillRect(0,0,512,512);for(let i=0;i<60;i++){const q=Math.random()*512,w=Math.random()*512,r=20+Math.random()*60,g=x.createRadialGradient(q,w,0,q,w,r);g.addColorStop(0,'rgba(255,255,255,.13)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,512,512)}
   for(let i=0;i<150*c[2];i++){const a=Math.random()*7,r=(i%3?1-Math.random()**2*.6:Math.random())*250,z=2+Math.random()**3*22;x.globalAlpha=.55+Math.random()*.35;x.fillStyle=c[1];x.beginPath();x.ellipse(256+cos(a)*r,256+sin(a)*r,z,z*(.7+Math.random()*.3),a,0,7);x.fill()}x.globalAlpha=1;
   const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;const R=1.15+(RIM-1.15)*Math.pow((lift-.16)/TOP,1/1.75);this.soupR=R;const g=new T.CircleGeometry(1,72);g.rotateX(-PI/2);this.soup=sp(new T.Mesh(g,new T.MeshPhysicalMaterial({map:t,roughness:.12,clearcoat:1,clearcoatRoughness:.04,transparent:true,opacity:.94})));this.soup.receiveShadow=true;this.soup.visible=false;this.lift=lift}
  else{this.lift=0;for(const a of this.items)a.m.material=FOOD.bowlMat(a.k,1)}
  this.garn=[];const ring=new T.TorusGeometry(.085,.03,6,14),seed=new T.SphereGeometry(.045,6,5),chi=new T.TorusGeometry(.09,.032,6,14),G=(g,h,n,sx)=>{const mt=new T.MeshStandardMaterial({color:lin(h),roughness:.45});for(let i=0;i<n;i++){const o=new T.Mesh(g,mt),a=Math.random()*6.28,r=sqrt(Math.random())*(b==='dry'?1.45:this.soupR*.82);if(sx)o.scale.set(1,.5,.6);o.castShadow=true;o.userData={x:cos(a)*r,z:sin(a)*r};o.rotation.set(-PI/2+Math.random()*.9-.45,Math.random()*.9-.45,Math.random()*6);o.visible=false;sp(o);this.garn.push(o)}};
  G(ring,'#6f9a35',16);if(b==='bone'||b==='dry')G(seed,'#f3e2b8',50,1);if(b==='golden'||b==='dry')G(chi,'#c42315',9);
  this.cooking=.001;this.calm=0;this.wake()}
 // height of the food surface, so the garnish lands on top of it
 topAt(x,z){let y=max(this.lift||0,floorAt(Math.hypot(x,z)));for(const a of this.items){const d=Math.hypot(a.p.x-x,a.p.z-z),R=a.s*1.05;if(d<R)y=max(y,a.p.y+sqrt(R*R-d*d)*.85)}return y+.05}
 wake(){this.idle=0;if(!this.raf)this.raf=requestAnimationFrame(t=>this.frame(t))}
 frame(t){this.raf=0;const dt=min(.05,(t-(this.last||t))/1000||.016);this.last=t;this.idle++;this.tune(dt);
  if(this.calm<25||this.cooking&&this.cooking<2.6){this.acc=(this.acc||0)+dt;let c=0;while(this.acc>=1/60&&c++<3){this.acc-=1/60;this.step(1/60)}if(c>3)this.acc=0;this.idle=0}
  if(this.cooking){this.cooking+=dt;const k=min(1,this.cooking/1.5),e=1-(1-k)**2;if(this.soup&&this.lift){this.level=.2+(this.lift-.2)*e;this.soup.visible=true;this.soup.position.y=this.level;const r=1.15+(RIM-1.15)*Math.pow(max(0,this.level-.16)/TOP,1/1.75);this.soup.scale.set(r,1,r)}
   if(this.cooking>1.7)for(const o of this.garn){o.visible=true;o.position.set(o.userData.x,this.topAt(o.userData.x,o.userData.z)+max(0,2.4-this.cooking)*3,o.userData.z)}
   if(!quiet&&this.cooking<14){this.idle=0;for(const o of this.steam){const q=(o.userData.p+this.cooking*.22)%1,a=o.userData.p*19;o.position.set(cos(a)*1.5+sin(q*5+a)*.3,1.9+q*3.6,sin(a)*1.1);const z=1+q*2.2;o.scale.set(z,z,1);o.material.opacity=sin(q*PI)*.42*min(1,this.cooking-.6>0?this.cooking-.6:0)*min(1,(14-this.cooking)/2)}}}
  const D=this.dist||17,el=.72;this.cam.position.set(sin(this.yaw)*D*cos(el),D*sin(el)+.35,cos(this.yaw)*D*cos(el));this.cam.lookAt(0,.42,0);
  this.gl.render(this.s,this.cam);if(this.idle<3)this.wake2()}
 // slow device: drop to normal sharpness first, then turn shadows off
 tune(dt){this.slow=(this.slow||0)*.94+dt*.06;if(++this.fr>45&&this.slow>.04&&!window.noTune){this.fr=0;this.slow=.016;if(!this.dpr){this.dpr=1;this.size()}else if(this.dpr===1){this.dpr=.99;this.gl.shadowMap.enabled=false;this.s.traverse(o=>{o.castShadow=false;if(o.material)o.material.needsUpdate=true});this.noSh=1}}}
 wake2(){if(!this.raf)this.raf=requestAnimationFrame(t=>this.frame(t))}
}
window.Kitchen=Kitchen;window.drawTrays=trays;
}
