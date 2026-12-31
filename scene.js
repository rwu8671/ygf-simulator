// The counter in 3D: scale, bowl, falling food, broth, and the small renders used on the trays.
{
const T=THREE,{sin,cos,min,max,abs,sqrt,PI}=Math,lin=h=>new T.Color(h).convertSRGBToLinear();
const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches;
// no graphics acceleration? draw it on the processor instead (soft.js)
const newGL=(canvas,o={})=>{let r;try{if(window.forceSoft||/[?&]soft\b/.test(location.search))throw 0;r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,...o})}catch(e){let c=canvas;if(!c.getContext('2d')){c=canvas.cloneNode();canvas.replaceWith(c)}return new SoftRenderer(c)}r.outputEncoding=T.sRGBEncoding;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.70;return r};
// a softbox kitchen, used only for reflections
function env(r){const s=new T.Scene(),box=(w,h,d,x,y,z,c,k)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);s.add(m)};
 box(22,15,22,0,3,0,'#d08a3a',.62);box(7,.1,4,-3,9,2,'#fff4dc',9);box(2.4,.1,7,5,8.8,-2,'#fff0d0',5);box(.1,5,6,-9.5,4,1,'#ffd48a',4);box(9,4,.1,0,5,-9.5,'#ffc766',2.6);box(20,.1,20,0,-3.5,0,'#8a4312',.7);const p=new T.PMREMGenerator(r),t=p.fromScene(s,.02).texture;p.dispose();return t}
function lights(s,sh){s.add(new T.HemisphereLight('#fff0d0','#b5642a',.42));const d=new T.DirectionalLight('#fff0d2',2.35);d.position.set(-4.5,10,5);if(sh){d.castShadow=true;d.shadow.mapSize.set(2048,2048);const c=d.shadow.camera;c.left=c.bottom=-5.2;c.right=c.top=5.2;c.near=2;c.far=22;d.shadow.bias=-.0006;d.shadow.normalBias=.022;d.shadow.radius=5}s.add(d);const f=new T.DirectionalLight('#ffb35c',.9);f.position.set(5,4,-6);s.add(f)}
const woodMat=(c,r=.5)=>LOOK.rich(new T.MeshPhysicalMaterial({color:lin(c),roughness:r,clearcoat:.25,clearcoatRoughness:.35,envMapIntensity:.6}),[1,.35,.1,0],{wood:1});
const steel=()=>new T.MeshStandardMaterial({color:lin('#c3c8ca'),metalness:.92,roughness:.33,side:T.DoubleSide});

// tray pictures, one per frame, each drawn into its own small canvas
function trays(list,done){let gl;try{gl=newGL(document.createElement('canvas'),{preserveDrawingBuffer:true})}catch(e){return}
 const W=300,H=200;gl.setSize(W,H,false);gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
 const s=new T.Scene();gl.toneMappingExposure=.60;s.environment=env(gl);lights(s,true);const cam=new T.PerspectiveCamera(22,W/H,.1,60);cam.position.set(0,9.6,5.6);cam.lookAt(0,.1,.12);
 const wd=woodMat('#b5642c');for(const[w,h,d,x,y,z]of[[9,.1,7,0,-.36,0],[9,1.1,.26,0,.1,-2.08],[9,.9,.3,0,.04,2.0],[.26,1,7,-3.05,.06,0],[.26,1,7,3.05,.06,0]]){const b=new T.Mesh(new T.BoxGeometry(w,h,d),wd);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;s.add(b)}
 let i=0;const step=()=>{if(i>=list.length){gl.dispose();gl.forceContextLoss();done&&done();return}
  const [k,cv]=list[i++],z=FOOD.L[k][8].s,fl2=FOOD.L[k][8].flat,G=new T.Group(),geo=FOOD.geo(k),mt=FOOD.mat(k),big=geo.boundingSphere.radius,g=max(.52,min(1.15,big*1.22)),nx=Math.ceil(5.0/g),nz=Math.ceil(2.9/g);let q=i*37;const R=()=>{q=(q*16807+11)%2147483647;return q/2147483647};
  for(let l=0;l<2;l++)for(let a=0;a<nx-l;a++)for(let b=0;b<nz-l;b++){if(l&&R()<.3)continue;const o=new T.Mesh(geo,mt);o.castShadow=o.receiveShadow=true;o.position.set((a-(nx-1-l)/2)*g+(R()-.5)*g*.5,-.3+z*.55+l*z*.95+R()*.08,(b-(nz-1-l)/2)*g*.94+(R()-.5)*g*.35-.12);const t=fl2?.45:.9;o.rotation.set((R()-.5)*t,R()*6.28,(R()-.5)*t);G.add(o)}
  s.add(G);{const S=LOOK.U.uS.value,l=G.children.slice(0,60);LOOK.U.uN.value=l.length;l.forEach((o,i)=>S[i].set(o.position.x,o.position.y,o.position.z,z*.9))}gl.render(s,cam);const x=cv.getContext('2d');cv.width=W;cv.height=H;x.drawImage(gl.domElement,0,0);s.remove(G);setTimeout(step,0)};step()}

// bowl profile: height of the inner wall at radius r
const RIM=3.05,TOP=1.9,floorAt=r=>{const k=max(0,(r-1.15)/(RIM-1.15));return .16+TOP*Math.pow(k,1.75)},slope=r=>(floorAt(r+.01)-floorAt(r-.01))/.02;
const Q=(...a)=>new T.Quaternion().setFromEuler(new T.Euler(...a));
class Kitchen{
 constructor(canvas){
  this.gl=newGL(canvas);const gl=this.gl;canvas=gl.domElement;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;this.c=canvas;
  const s=this.s=new T.Scene();if(!gl.soft)s.environment=env(gl);lights(s,true);this.cam=new T.PerspectiveCamera(30,1,.1,80);this.items=[];this.level=-1;this.yaw=0;this.fr=0;
  const gnd=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.42,color:lin('#5a1c02')}));gnd.rotation.x=-PI/2;gnd.position.y=-1.62;gnd.receiveShadow=true;s.add(gnd);
  const box=(w,h,d,y,m,bev=.12)=>{const sh=new T.Shape(),a=w/2-bev,b=d/2-bev,r=.28;sh.moveTo(-a+r,-b);sh.lineTo(a-r,-b);sh.quadraticCurveTo(a,-b,a,-b+r);sh.lineTo(a,b-r);sh.quadraticCurveTo(a,b,a-r,b);sh.lineTo(-a+r,b);sh.quadraticCurveTo(-a,b,-a,b-r);sh.lineTo(-a,-b+r);sh.quadraticCurveTo(-a,-b,-a+r,-b);const g=new T.ExtrudeGeometry(sh,{depth:h-bev*2,bevelSize:bev,bevelThickness:bev,bevelSegments:4,curveSegments:8});g.rotateX(-PI/2);const o=new T.Mesh(g,m);o.position.y=y+bev;o.castShadow=o.receiveShadow=true;s.add(o);return o};
  box(6.2,1.0,5.3,-1.62,woodMat('#8f3f14'));
  const pl=woodMat('#b8622a',.45);this.plate=box(5.6,.26,4.6,-.36,pl,.08);
  // display
  const d=this.led=document.createElement('canvas');d.width=512;d.height=150;this.tex=new T.CanvasTexture(d);this.tex.encoding=T.sRGBEncoding;this.tex.anisotropy=4;
  const sc=new T.Mesh(new T.PlaneGeometry(2.9,.85),new T.MeshBasicMaterial({map:this.tex,toneMapped:false}));sc.position.set(0,-1.1,2.665);s.add(sc);
  // bowl
  const pts=[];for(let i=0;i<=26;i++){const r=RIM*i/26;pts.push(new T.Vector2(r,floorAt(r)))}pts.push(new T.Vector2(RIM+.1,TOP+.2),new T.Vector2(RIM+.17,TOP+.17),new T.Vector2(RIM+.14,TOP+.05));for(let i=26;i>=8;i--){const r=RIM*i/26;pts.push(new T.Vector2(r+.1,max(-.06,floorAt(r)-.17)))}pts.push(new T.Vector2(1.02,-.1),new T.Vector2(1,-.1),new T.Vector2(0,-.1));
  const bg=new T.LatheGeometry(pts,96),p=bg.attributes.position,col=new Float32Array(p.count*3),white=lin('#fff6e2'),red=lin('#c9a878');for(let i=0;i<p.count;i++){const j=i%pts.length,out=j>29,y=p.getY(i),c=y>TOP+.13?red:white;col.set([c.r,c.g,c.b],i*3)}bg.setAttribute('color',new T.BufferAttribute(col,3));
  this.china=this.metal=LOOK.rich(new T.MeshPhysicalMaterial({vertexColors:true,roughness:.34,clearcoat:.8,clearcoatRoughness:.14,envMapIntensity:.62,side:T.DoubleSide}),[1,.12,0,.12],{china:1});this.bowl=new T.Mesh(bg,this.metal);this.bowl.castShadow=this.bowl.receiveShadow=true;s.add(this.bowl);
  this.food=new T.Group();s.add(this.food);gl.food=this.food;this.extra=new T.Group();s.add(this.extra);
  const sm=document.createElement('canvas');sm.width=sm.height=128;{const x=sm.getContext('2d');for(let w=0;w<5;w++){let a=30+w*17,y=122;x.beginPath();x.moveTo(a,y);const f=w*1.7;for(;y>6;y-=4)x.lineTo(a+13*sin(y*.055+f)*(1-y/160),y);for(const[l,o]of[[20,.035],[11,.05],[5,.07]]){x.lineWidth=l;x.lineCap='round';x.strokeStyle='rgba(255,250,238,'+o+')';x.stroke()}}x.globalCompositeOperation='destination-in';const g=x.createRadialGradient(64,64,10,64,64,62);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}const st=new T.CanvasTexture(sm);
  this.steam=[...Array(12)].map((_,i)=>{const o=new T.Sprite(new T.SpriteMaterial({map:st,transparent:true,depthWrite:false,opacity:0}));o.userData.p=i/12;s.add(o);return o});
  this.dn=null;this.hands(canvas);
  // the graphics driver can crash or be taken away mid-game; carry on with the backup
  if(!gl.soft)canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=setTimeout(()=>{const c=canvas.cloneNode();canvas.replaceWith(c);this.c=c;this.gl=new SoftRenderer(c);this.gl.food=this.food;this.hands(c);this.size()},1200)});canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(this.lost);this.wake()});
  this.ro=new ResizeObserver(()=>this.size());this.ro.observe(canvas.parentElement);this.size();this.show('0.00')}
 hands(c){c.addEventListener('pointerdown',e=>{this.dn=e.clientX;c.setPointerCapture(e.pointerId)});c.addEventListener('pointermove',e=>{if(this.dn===null)return;this.yaw-=(e.clientX-this.dn)*.008;this.dn=e.clientX;this.wake()});for(const t of['pointerup','pointercancel'])c.addEventListener(t,()=>this.dn=null)}
 size(){const w=this.c.parentElement.clientWidth,h=this.c.parentElement.clientHeight;if(!w||!h)return;this.gl.setPixelRatio(min(devicePixelRatio||1,this.dpr||2));this.gl.setSize(w,h,false);this.cam.aspect=w/h;
  // fit the scale (about 7.4 wide, 6.6 tall on screen) under the order text and above the buttons
  const f=2*Math.tan(15*PI/180);const pad=h<400?96:126;this.dist=max(8/(f*this.cam.aspect),6.9/(f*max(.4,(h-pad)/h)));this.cam.setViewOffset(w,h,0,-(h<400?50:62),w,h);this.cam.updateProjectionMatrix();this.wake()}
 show(t){if(t===this.txt)return;this.txt=t;const c=this.led.getContext('2d'),SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg','-':'g'},P={a:[9,0,47,0],b:[55,8,55,40],c:[55,54,55,88],d:[9,95,47,95],e:[0,54,0,88],f:[0,8,0,40],g:[9,47,47,47]};c.fillStyle='#150b07';c.fillRect(0,0,512,150);c.lineCap='round';c.lineWidth=12;let x=58;for(const ch of t){if(ch==='.'){c.fillStyle='#ff6a35';c.beginPath();c.arc(x-12,123,8,0,7);c.fill();x+=16;continue}for(const k in P){c.strokeStyle=(SEG[ch]||'').includes(k)?'#ff6a35':'#2c1710';const p=P[k];c.beginPath();c.moveTo(x+p[0],28+p[1]);c.lineTo(x+p[2],28+p[3]);c.stroke()}x+=96}c.fillStyle='#ff6a35';c.font='700 50px Figtree,Arial,sans-serif';c.fillText('lb',420,124);this.tex.needsUpdate=true;this.wake()}
 // onHit(key, speed) fires when a piece first lands
 add(k){if(!this.pile){if(!window.RAPIER&&Pile.name!=='BallPile')return;this.pile=new Pile(floorAt,RIM,TOP)}
  const o=FOOD.L[k][8],m=new T.Mesh(FOOD.geo(k),FOOD.bowlMat(k));m.castShadow=m.receiveShadow=!this.noSh;let y=6.6;for(const a of this.items){const t=a.o.b.translation();if(t.y>4.4)y=max(y,t.y+1.6)}
  const a=Math.random()*6.28,r=sqrt(Math.random())*1.35,z=o.flat?.5:1.2,q=Q((Math.random()-.5)*z,Math.random()*6.28,(Math.random()-.5)*z),it={k,m,o:this.pile.add(k,{x:cos(a)*r,y,z:sin(a)*r},q)};m.userData.r=o.s*1.05;this.sync(it);this.food.add(m);this.items.push(it);this.wake()}
 sync(it){const b=it.o.b;it.m.position.copy(b.translation());it.m.quaternion.copy(b.rotation())}
 pop(){const it=this.items.pop();if(it){this.food.remove(it.m);this.pile.remove(it.o)}this.wake()}
 clear(){this.items=[];this.food.clear();this.extra.clear();this.pile&&this.pile.clear();this.soup=null;this.level=-1;this.cooking=0;this.drops=[];LOOK.U.uWet.value=0;this.steam.forEach(o=>o.material.opacity=0);this.wake()}
 pour(b){const c={bone:['#bd6216','#b23205',.8,'#dd9440','#f07a28'],tomato:['#b02c08','#8f1802',.7,'#d9531c','#f58a3c'],golden:['#cd7006','#c44d02',.7,'#eaa024','#f8b838'],chicken:['#cf8f2c','#c07408',.5,'#ecc06a','#f4c04a'],dry:null}[b];if(c)LOOK.U.uB.value.copy(lin(c[0]));LOOK.U.uWet.value=1;
  this.bowl.material=this.china;for(const a of this.items){a.m.geometry=FOOD.cook(a.k)}
  const lift=min(1.32,.66+this.items.length*.026),sp=(o)=>{this.extra.add(o);return o};
  if(c){const cv=document.createElement('canvas');cv.width=cv.height=1024;const x=cv.getContext('2d');x.fillStyle=c[0];x.fillRect(0,0,1024,1024);
   for(let i=0;i<150;i++){const a=Math.random()*7,r=sqrt(Math.random())*520,X=512+cos(a)*r,Y=512+sin(a)*r,z=40+Math.random()*150,g=x.createRadialGradient(X,Y,0,X,Y,z),k=i%3;g.addColorStop(0,k?c[3]:c[1]);g.addColorStop(1,'rgba(255,255,255,0)');x.globalAlpha=k?.20:.10;x.fillStyle=g;x.setTransform(1,.35*sin(a*3),.2,1,0,0);x.fillRect(0,0,1300,1300)}x.setTransform(1,0,0,1,0,0);
   for(let i=0;i<1100*c[2];i++){const a=Math.random()*7,r=(i%4?1-Math.random()**1.7*.75:Math.random())*500,z=1.5+Math.random()**6*17,X=512+cos(a)*r,Y=512+sin(a)*r;x.globalAlpha=.22+Math.random()*.33;const g=x.createRadialGradient(X-z*.3,Y-z*.3,z*.1,X,Y,z);g.addColorStop(0,c[4]);g.addColorStop(.72,c[1]);g.addColorStop(1,c[1]);x.fillStyle=g;x.beginPath();x.ellipse(X,Y,z,z*(.75+Math.random()*.25),a,0,7);x.fill()}
   for(let i=0;i<260;i++){const a=Math.random()*7,r=505-Math.random()**2*60,z=2+Math.random()*7;x.globalAlpha=.4;x.strokeStyle='#fff6e2';x.lineWidth=1.4;x.beginPath();x.arc(512+cos(a)*r,512+sin(a)*r,z,0,7);x.stroke()}x.globalAlpha=1;
   const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;const R=1.15+(RIM-1.15)*Math.pow((lift-.16)/TOP,1/1.75);this.soupR=R;const g=new T.CircleGeometry(1,72);g.rotateX(-PI/2);this.soup=sp(new T.Mesh(g,LOOK.rich(new T.MeshPhysicalMaterial({map:t,roughness:.5,clearcoat:.55,clearcoatRoughness:.08,transparent:true,opacity:.92,envMapIntensity:.42}),[1,.9,0,.25],{soup:1})));this.soup.receiveShadow=true;this.soup.visible=false;this.lift=lift}
  else{this.lift=0;for(const a of this.items)a.m.material=FOOD.bowlMat(a.k,1)}
  this.garn=[];const ring=new T.TorusGeometry(.085,.03,6,14),seed=new T.SphereGeometry(.045,6,5),chi=new T.TorusGeometry(.09,.032,6,14),G=(g,h,n,sx)=>{const mt=new T.MeshStandardMaterial({color:lin(h),roughness:.45});for(let i=0;i<n;i++){const o=new T.Mesh(g,mt),a=Math.random()*6.28,r=sqrt(Math.random())*(b==='dry'?1.45:this.soupR*.82);if(sx)o.scale.set(1,.5,.6);o.castShadow=true;o.userData={x:cos(a)*r,z:sin(a)*r};o.rotation.set(-PI/2+Math.random()*.9-.45,Math.random()*.9-.45,Math.random()*6);o.visible=false;sp(o);this.garn.push(o)}};
  G(ring,'#6f9a35',16);if(b==='bone'||b==='dry')G(seed,'#f3e2b8',50,1);if(b==='golden'||b==='dry')G(chi,'#c42315',9);
  if(c){const dm=new T.MeshPhysicalMaterial({color:lin(c[0]).lerp(lin('#ffe9c4'),.3),roughness:.15,clearcoat:1}),dg=new T.SphereGeometry(1,12,9);this.drops=quiet?[]:[...Array(34)].map((_,i)=>{const o=new T.Mesh(dg,dm),a=Math.random()*6.28,r=.4+Math.random()*1.7;o.castShadow=true;o.visible=false;o.userData={d:.25+Math.random()*1.1,x:cos(a)*r,z:sin(a)*r,vx:cos(a)*.7*Math.random(),vz:sin(a)*.7*Math.random(),vy:3.2+Math.random()*3.4,s:.03+Math.random()**2*.085};sp(o);return o})}else this.drops=[];
  this.cooking=.001;if(this.pile)this.pile.still=0;for(const a of this.items)a.o.b.wakeUp();this.wake()}
 // height of the food surface, so the garnish lands on top of it
 topAt(x,z){return max(this.lift||0,floorAt(Math.hypot(x,z)),this.pile?this.pile.ray(x,z):0)+.04}
 wake(){this.idle=0;if(!this.raf)this.raf=requestAnimationFrame(t=>this.frame(t))}
 frame(t){this.raf=0;const dt=min(.05,(t-(this.last||t))/1000||.016);this.last=t;this.idle++;this.tune(dt);
  if(this.pile&&(this.pile.still<25&&this.items.length||this.cooking&&this.cooking<3.4)){this.acc=(this.acc||0)+dt;let c=0;while(this.acc>=1/60&&c++<3){this.acc-=1/60;this.pile.step(this.level,this.onHit)}if(c>3)this.acc=0;for(const it of this.items)this.sync(it);this.idle=0}
  if(this.cooking){this.cooking+=dt;const k=min(1,this.cooking/1.5),e=1-(1-k)**2;if(this.soup&&this.lift){this.level=.2+(this.lift-.2)*e;this.soup.visible=true;this.soup.position.y=this.level;const r=1.15+(RIM-1.15)*Math.pow(max(0,this.level-.16)/TOP,1/1.75);this.soup.scale.set(r,1,r)}
   if(this.cooking>1.7)for(const o of this.garn){o.visible=true;o.position.set(o.userData.x,this.topAt(o.userData.x,o.userData.z)+max(0,2.4-this.cooking)*3,o.userData.z)}
   for(const o of this.drops||[]){const u=o.userData,t=this.cooking-u.d,y=this.level+u.vy*t-7*t*t;o.visible=t>0&&y>this.level-.05;if(o.visible){o.position.set(u.x+u.vx*t,y,u.z+u.vz*t);const v=u.vy-14*t;o.scale.set(u.s,u.s*(1+min(1.4,abs(v)*.16)),u.s)}}
   if(!quiet&&this.cooking<14){this.idle=0;for(const o of this.steam){const q=(o.userData.p+this.cooking*.22)%1,a=o.userData.p*19;o.position.set(cos(a)*1.5+sin(q*5+a)*.3,1.9+q*3.6,sin(a)*1.1);const z=1.7+q*2.6;o.scale.set(z,z,1);o.material.opacity=sin(q*PI)*.95*min(1,this.cooking-.6>0?this.cooking-.6:0)*min(1,(14-this.cooking)/2)}}}
  const D=this.dist||17,el=.72;this.cam.position.set(sin(this.yaw)*D*cos(el),D*sin(el)+.35,cos(this.yaw)*D*cos(el));this.cam.lookAt(0,.42,0);
  {const S=LOOK.U.uS.value,n=min(60,this.items.length);LOOK.U.uN.value=this.lite?0:n;for(let i=0;i<n;i++){const it=this.items[i],p=it.m.position;S[i].set(p.x,p.y,p.z,FOOD.L[it.k][8].s*1.05)}LOOK.U.uL.value=this.soup&&this.lift?this.level:-9;LOOK.U.uT.value=this.cooking||0}
  this.gl.render(this.s,this.cam);if(this.idle<3)this.wake2()}
 // slow device: drop to normal sharpness first, then turn shadows off
 tune(dt){if(this.gl.soft)return;this.slow=(this.slow||0)*.94+dt*.06;if(++this.fr>45&&this.slow>.04&&!window.noTune){this.fr=0;this.slow=.016;if(!this.dpr){this.dpr=1;this.size()}else if(this.dpr===1){this.dpr=.99;this.gl.shadowMap.enabled=false;this.s.traverse(o=>{o.castShadow=false;if(o.material)o.material.needsUpdate=true});this.noSh=1}else if(!this.lite){this.lite=1;this.dpr=.75;this.size()}}}
 wake2(){if(!this.raf)this.raf=requestAnimationFrame(t=>this.frame(t))}
}
window.Kitchen=Kitchen;window.drawTrays=trays;
}
