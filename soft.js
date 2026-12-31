// Backup 3D renderer for browsers with graphics acceleration turned off. It draws the same scene on the processor,
// with a depth buffer, shadows, reflections on metal and the same colours. Kitchen uses it like three.js's own renderer.
{
const T=THREE,{min,max,sqrt,abs,floor,ceil}=Math,LD=new T.Vector3(-4.5,10,5).normalize(),SM=320,SR=6.6;
const LX=new T.Vector3(0,1,0).cross(LD).normalize(),LY=LD.clone().cross(LX);
const sm=new Float32Array(SM*SM),lut=new Uint8Array(4097);for(let i=0;i<=4096;i++){const c=i/4096;lut[i]=255*(c<=.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-.055)+.5}
// what shiny things reflect: warm walls and three soft lights
const soft=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
function env(x,y,z,o){let r=.42,g=.27,b=.12,k=0;if(y>.02){const t=8/y,X=x*t,Z=z*t;k=soft(5.4,2.6,abs(X+2))*soft(3.4,.9,abs(Z-1))*5.5;const q=soft(3.4,.9,abs(X-5))*soft(4.6,2,abs(Z+2))*3;r+=k+q;g+=k*.93+q;b+=k*.82+q}
 if(x<-.05){const t=-9/x,q=soft(3.4,1.4,abs(y*t-3))*soft(3.6,1.8,abs(z*t))*1.8;r+=q;g+=q*.75;b+=q*.5}o[0]=r;o[1]=g;o[2]=b}
// geometry as flat arrays; food is thinned out while it moves, big flat panels are cut finer so they can hold shadows
const cache=new WeakMap();
function flat(g,mode,cap=1e9){let all=cache.get(g);if(!all)cache.set(g,all={});let c=all[cap];if(c)return c;const P=g.attributes.position.array,Nn=g.attributes.normal.array,C=g.attributes.color&&g.attributes.color.array,U=g.attributes.uv&&g.attributes.uv.array;let I=g.index?Array.from(g.index.array):[...Array(P.length/3).keys()];
 let p=Array.from(P),n=Array.from(Nn),col=C?Array.from(C):null;
 if(mode==='cut'){for(let pass=0;pass<5;pass++){const J=[],mid={};let hit=0;const M=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(mid[k]!=null)return mid[k];const i=p.length/3;for(let j=0;j<3;j++){p.push((p[a*3+j]+p[b*3+j])/2);n.push((n[a*3+j]+n[b*3+j])/2)}return mid[k]=i};
   const len=(a,b)=>Math.hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2]);
   for(let i=0;i<I.length;i+=3){let a=I[i],b=I[i+1],c2=I[i+2];const x=len(a,b),y=len(b,c2),z=len(c2,a),m=max(x,y,z);if(m<.42){J.push(a,b,c2);continue}hit=1;if(m===y)[a,b,c2]=[b,c2,a];else if(m===z)[a,b,c2]=[c2,a,b];const q=M(a,b);J.push(a,q,c2,q,b,c2)}I=J;if(!hit)break;if(pass===4&&I.length<60000)pass=3}}
 if(mode==='food'&&I.length>cap){for(let s=.014;;s*=1.16){const map=new Map(),id=new Int32Array(P.length/3),a=[];for(let i=0;i<id.length;i++){const j=i*3,k=(floor(P[j]/s)+512)*1048576+(floor(P[j+1]/s)+512)*1024+floor(P[j+2]/s)+512;let q=map.get(k);if(q==null){q=a.length;map.set(k,q);a.push([0,0,0,0,0,0,0,0,0,0])}id[i]=q;const v=a[q];for(let t=0;t<3;t++){v[t]+=P[j+t];v[3+t]+=Nn[j+t];v[6+t]+=C?C[j+t]:1}v[9]++}
   const J=[],seen=new Set();for(let i=0;i<I.length;i+=3){const x=id[I[i]],y=id[I[i+1]],z=id[I[i+2]];if(x===y||y===z||x===z)continue;const w=[x,y,z].sort((e,f)=>e-f),k=(w[0]*8192+w[1])*8192+w[2];if(seen.has(k))continue;seen.add(k);J.push(x,y,z)}
   if(J.length<=cap||s>.2){I=J;p=[];n=[];col=[];for(const v of a)for(let t=0;t<3;t++){p.push(v[t]/v[9]);n.push(v[3+t]);col.push(v[6+t]/v[9])}break}}}
 c={p:new Float32Array(p),n:new Float32Array(n),c:col&&new Float32Array(col),u:mode==='map'?U:null,i:new Uint32Array(I)};const N=c.n;for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}return all[cap]=c}
class SoftRenderer{
 constructor(canvas){this.soft=true;this.domElement=canvas;this.x=canvas.getContext('2d');this.shadowMap={};this.q=.62;this.pr=1;this.w=this.h=0;this.live=new Map()}
 setPixelRatio(p){this.pr=p}
 setSize(w,h){this.w=w;this.h=h}
 dispose(){} forceContextLoss(){}
 buffers(W,H){if(this.W===W&&this.H===H){this.px.fill(0);this.zb.fill(0);return}this.W=W;this.H=H;this.domElement.width=W;this.domElement.height=H;this.img=new ImageData(W,H);this.px=new Uint32Array(this.img.data.buffer);this.zb=new Float32Array(W*H)}
 render(s,cam){const t=performance.now();this.draw(s,cam,this.q,1);const ms=performance.now()-t;this.q=max(.6,min(1,this.q*(ms>30?.94:ms<17?1.05:1)));clearTimeout(this.still);this.still=setTimeout(()=>this.draw(s,cam,min(this.pr,this.w>700?1.25:1.6)),140)} // sharp frame once things stop
 draw(s,cam,q,fast){this.balls=this.food?this.food.children.map(o=>[o.position.x,o.position.y,o.position.z,o.userData.r||.36]):[];const W=max(2,this.w*q|0),H=max(2,this.h*q|0);this.buffers(W,H);s.updateMatrixWorld();cam.updateMatrixWorld();
  const list=[],spr=[];let moved=false;s.traverseVisible(o=>{if(o.isSprite){if(o.material.opacity>.01)spr.push(o);return}if(!o.isMesh)return;const m=o.material,g=o.geometry;const lod=o.parent===this.food?(fast?9000:36000):0,id=lod===36000?1:0;let pair=this.live.get(o);if(!pair)this.live.set(o,pair=[]);let e=pair[id];
   if(!e||e.g!==g){if(m.isShadowMaterial){const f=new T.PlaneGeometry(22,22,66,66);e={g,f:flat(f)}}else e={g,f:flat(g,m.map?'map':g.type==='LatheGeometry'||g.attributes.position.count<700&&g.attributes.color?'':g.attributes.color?'food':g.type==='ExtrudeGeometry'?'cut':'',lod||1e9)};const n=e.f.p.length;e.p=new Float32Array(n);e.n=new Float32Array(n);e.s=new Float32Array(n/3);e.v=new Float32Array(n/3*7);e.m=new Float32Array(16);e.fixed=!lod&&o.parent===s;pair[id]=e}
   const M=o.matrixWorld.elements;let d=e.fresh!==1;for(let i=0;i<16&&!d;i++)if(abs(M[i]-e.m[i])>1e-5)d=true;
   if(d){e.fresh=1;e.dirty=1;moved=true;if(e.fixed)this.base=null;e.m.set(M);const a=e.f.p,b=e.f.n,p=e.p,n=e.n;for(let i=0;i<a.length;i+=3){const x=a[i],y=a[i+1],z=a[i+2],u=b[i],v=b[i+1],w=b[i+2];p[i]=M[0]*x+M[4]*y+M[8]*z+M[12];p[i+1]=M[1]*x+M[5]*y+M[9]*z+M[13];p[i+2]=M[2]*x+M[6]*y+M[10]*z+M[14];const A=M[0]*u+M[4]*v+M[8]*w,B=M[1]*u+M[5]*v+M[9]*w,C=M[2]*u+M[6]*v+M[10]*w,l=1/(sqrt(A*A+B*B+C*C)||1);n[i]=A*l;n[i+1]=B*l;n[i+2]=C*l}}
   e.o=o;list.push(e)});
  if(this.live.size>list.length+40){const k=new Set(list.map(e=>e.o));for(const o of this.live.keys())if(!k.has(o))this.live.delete(o)}
  const sig=list.length+(fast?'f':'s')+list.find(e=>e.f.i.length>9e3&&e.fixed)?.o.material.uuid;if(moved||sig!==this.sig){this.stale=1;this.sig=sig}this.tick=(this.tick||0)+1;if(this.stale&&(!fast||this.tick%3===0||this.sv===undefined)){this.shadows(list);this.stale=0;this.sv=(this.sv||0)+1}
  const cp=cam.position,view=[cp.x,cp.y,cp.z,W,H].join();
  const V=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).elements,E=cam.position;
  const back=list.filter(e=>e.o.material.isShadowMaterial),glass=list.filter(e=>e.o.material.map&&e.o.material.transparent);
  const fk=view+'|'+this.sv+(this.fixedMat=list.filter(e=>e.fixed).map(e=>e.o.material.uuid+(e.o.material.map?e.o.material.map.version:'')).join());
  if(this.fk!==fk||!this.fp||this.fp.length!==this.px.length){this.fk=fk;for(const e of back)this.mesh(e,V,E,view);for(const e of list)if(e.fixed&&!back.includes(e))this.mesh(e,V,E,view);this.fp=this.px.slice();this.fz=this.zb.slice()}else{this.px.set(this.fp);this.zb.set(this.fz)}
  for(const e of list)if(!e.fixed&&!glass.includes(e))this.mesh(e,V,E,view);for(const e of glass)this.mesh(e,V,E,view);
  this.x.putImageData(this.img,0,0);
  for(const o of spr){const v=o.position.clone().project(cam),r=o.scale.x*cam.projectionMatrix.elements[5]*H/4/o.position.distanceTo(cam.position),im=o.material.map.image;this.x.globalAlpha=o.material.opacity;this.x.drawImage(im,(v.x+1)/2*W-r,(1-v.y)/2*H-r,r*2,r*2)}this.x.globalAlpha=1}
 // how far each spot is from the lamp
 shadows(list){const k=SM/2/SR;const order=[...list.filter(e=>e.fixed),null,...list.filter(e=>!e.fixed)];if(this.base){sm.set(this.base);order.splice(0,order.indexOf(null)+1)}else sm.fill(-1e9);for(const e of order){if(!e){this.base=sm.slice();continue}if(!e.o.castShadow)continue;const p=e.p,n=p.length/3,q=e.v;e.shot=1;for(let i=0;i<n;i++){const x=p[i*3],y=p[i*3+1],z=p[i*3+2];q[i*7]=(x*LX.x+y*LX.y+z*LX.z)*k+SM/2;q[i*7+1]=(x*LY.x+y*LY.y+z*LY.z)*k+SM/2;q[i*7+2]=x*LD.x+y*LD.y+z*LD.z}
   const I=e.f.i;for(let t=0;t<I.length;t+=3){const a=I[t]*7,b=I[t+1]*7,c=I[t+2]*7,ax=q[a],ay=q[a+1],bx=q[b],by=q[b+1],cx=q[c],cy=q[c+1];let D=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(abs(D)<1e-6)continue;D=1/D;const x0=max(0,ceil(min(ax,bx,cx)-.5)),x1=min(SM-1,floor(max(ax,bx,cx)+.5)),y0=max(0,ceil(min(ay,by,cy)-.5)),y1=min(SM-1,floor(max(ay,by,cy)+.5));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const u=((bx-x)*(cy-y)-(cx-x)*(by-y))*D,v=((cx-x)*(ay-y)-(ax-x)*(cy-y))*D,w=1-u-v;if(u<-.02||v<-.02||w<-.02)continue;const z=u*q[a+2]+v*q[b+2]+w*q[c+2],j=y*SM+x;if(z>sm[j])sm[j]=z}}}
  for(const e of list){const p=e.p,n=e.n,out=e.s,on=e.o.receiveShadow;for(let i=0;i<out.length;i++){if(!on){out[i]=1;continue}const j=i*3,sd=n[j]*LD.x+n[j+1]*LD.y+n[j+2]*LD.z>=0?.07:-.07,x=p[j]+n[j]*sd,y=p[j+1]+n[j+1]*sd,z=p[j+2]+n[j+2]*sd,X=(x*LX.x+y*LX.y+z*LX.z)*k+SM/2,Y=(x*LY.x+y*LY.y+z*LY.z)*k+SM/2,d=x*LD.x+y*LD.y+z*LD.z+.06;let lit=0;
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const u=floor(X+a*1.5),v=floor(Y+b*1.5);lit+=u<0||v<0||u>=SM||v>=SM||sm[v*SM+u]<=d?1:0}out[i]=lit/9}}}
 mesh(e,V,E,view){const m=e.o.material,f=e.f,p=e.p,n=e.n,s=e.s,q=e.v,c=f.c,W=this.W,H=this.H,N=s.length,sh=m.isShadowMaterial,basic=m.isMeshBasicMaterial,mc=m.color||{r:0,g:0,b:0},metal=m.metalness>.5,gl=metal?1:min(.5,(m.clearcoat||0)*.4+max(0,.5-m.roughness)*.45),ev=[0,0,0],tex=f.u&&this.tex(m.map),vc=m.vertexColors&&c,kind=m.userData.look,BL=this.balls,me=e.o.position,food=kind==='food';
  const key=view+'|'+this.sv+m.uuid;if(e.dirty||e.key!==key||e.shot){e.dirty=0;e.shot=0;e.key=key;for(let i=0;i<N;i++){const j=i*3,o=i*7,x=p[j],y=p[j+1],z=p[j+2],w=1/(V[3]*x+V[7]*y+V[11]*z+V[15]);q[o]=((V[0]*x+V[4]*y+V[8]*z+V[12])*w+1)*.5*W;q[o+1]=(1-(V[1]*x+V[5]*y+V[9]*z+V[13])*w)*.5*H;q[o+2]=w;
   if(sh){q[o+3]=(1-s[i])*.36;continue}if(tex){q[o+5]=f.u[i*2];q[o+6]=f.u[i*2+1]}
   let r=mc.r,g=mc.g,b=mc.b;if(basic){q[o+3]=q[o+4]=1;continue}if(vc){r*=c[j];g*=c[j+1];b*=c[j+2]}if(kind==='wood')q[o+6]=(y*3.1+z*4.7+Math.sin(x*.9+z)*.35)*7;
   let a=n[j],d=n[j+1],h=n[j+2],vx=E.x-x,vy=E.y-y,vz=E.z-z;const l=1/sqrt(vx*vx+vy*vy+vz*vz);vx*=l;vy*=l;vz*=l;let nv=a*vx+d*vy+h*vz;if(nv<0){a=-a;d=-d;h=-h;nv=-nv}
   let ao=1;if(food||kind==='china'){let oc2=0;for(const w of BL){const X=w[0]-x,Y=w[1]-y,Z=w[2]-z,l=X*X+Y*Y+Z*Z;if(l>2.2||food&&abs(w[0]-me.x)+abs(w[1]-me.y)+abs(w[2]-me.z)<.001)continue;const R2=w[3]*w[3],m2=max(l,R2*.55),f2=(a*X+d*Y+h*Z)/sqrt(m2)*.7+.3;if(f2>0)oc2+=R2/m2*f2}ao=Math.exp(-oc2*.6)}
   const D=max(0,a*LD.x+d*LD.y+h*LD.z)*2.25*s[i],up=.5+.5*d,oc=.62+.38*s[i],fi=max(0,a*.77+d*.51-h*.38)*.45;let R,Gg,B;
   if(metal){env(2*nv*a-vx,2*nv*d-vy,2*nv*h-vz,ev);const k=.94;R=r*(ev[0]*k+.06*D+.05)*oc;Gg=g*(ev[1]*k+.06*D+.05)*oc;B=b*(ev[2]*k+.06*D+.05)*oc}
   else{const A=(.5*up+.42*(.5+.5*up))*oc;R=r*(D+A+fi);Gg=g*(D*.86+A*.93+fi*.68);B=b*(D*.7+A*.84+fi*.52);if(gl>.02){env(2*nv*a-vx,2*nv*d-vy,2*nv*h-vz,ev);const F=gl*(.07+.93*(1-nv)**5)*oc;R+=ev[0]*F;Gg+=ev[1]*F;B+=ev[2]*F}}
   if(tex){q[o+3]=R/(r||1);q[o+4]=Gg/(g||1);continue}
   {const k=.92;R*=k*(.30+.70*ao);Gg*=k*(.13+.87*ao);B*=k*(.055+.945*ao)}const X=.59719*R+.35458*Gg+.04823*B,Y=.076*R+.90834*Gg+.01566*B,Z=.0284*R+.13383*Gg+.83777*B,t=v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081),x2=t(X),y2=t(Y),z2=t(Z);
   q[o+3]=lut[max(0,min(1,1.60475*x2-.53108*y2-.07367*z2))*4096|0];q[o+4]=lut[max(0,min(1,-.10208*x2+1.10813*y2-.00605*z2))*4096|0];q[o+5]=lut[max(0,min(1,-.00327*x2-.07276*y2+1.07602*z2))*4096|0]}}
  const I=f.i,px=this.px,zb=this.zb,op=m.transparent&&tex?m.opacity:1;
  for(let t=0;t<I.length;t+=3){const a=I[t]*7,b=I[t+1]*7,k=I[t+2]*7,ax=q[a],ay=q[a+1],bx=q[b],by=q[b+1],cx=q[k],cy=q[k+1];let D=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(D>-1e-7&&D<1e-7)continue;D=1/D;
   const y0=max(0,ceil(min(ay,by,cy)-.5)),y1=min(H-1,floor(max(ay,by,cy)-.5)),x0=max(0,ceil(min(ax,bx,cx)-.5)),x1=min(W-1,floor(max(ax,bx,cx)-.5));if(x1<x0||y1<y0)continue;const ux=(by-cy)*D,vx=(cy-ay)*D,az=q[a+2],bz=q[b+2],cz=q[k+2];
   for(let y=y0;y<=y1;y++){const Y=y+.5,X=x0+.5;let u=((bx-X)*(cy-Y)-(cx-X)*(by-Y))*D,v=((cx-X)*(ay-Y)-(ax-X)*(cy-Y))*D,j=y*W+x0;for(let x=x0;x<=x1;x++,j++,u+=ux,v+=vx){const w=1-u-v;if(u<-1e-4||v<-1e-4||w<-1e-4)continue;const z=u*az+v*bz+w*cz;if(z<=zb[j])continue;
     if(sh){const A=u*q[a+3]+v*q[b+3]+w*q[k+3];if(A>.004)px[j]=(A*255|0)<<24;continue}
     let R,Gg,B;if(tex){const z1=1/z,U=(u*az*q[a+5]+v*bz*q[b+5]+w*cz*q[k+5])*z1,VV=(u*az*q[a+6]+v*bz*q[b+6]+w*cz*q[k+6])*z1,i=(min(tex.h-1,max(0,(1-VV)*tex.h|0))*tex.w+min(tex.w-1,max(0,U*tex.w|0)))*4,li=basic?1:min(1.12,.45+.42*(u*q[a+3]+v*q[b+3]+w*q[k+3]));R=min(255,tex.d[i]*li);Gg=min(255,tex.d[i+1]*li);B=min(255,tex.d[i+2]*li);if(op<1){const o=px[j];if(o>>>24){R=R*op+(o&255)*(1-op);Gg=Gg*op+(o>>8&255)*(1-op);B=B*op+(o>>16&255)*(1-op)}}}
     else{R=u*q[a+3]+v*q[b+3]+w*q[k+3];Gg=u*q[a+4]+v*q[b+4]+w*q[k+4];B=u*q[a+5]+v*q[b+5]+w*q[k+5];if(kind==='wood'){const g=u*q[a+6]+v*q[b+6]+w*q[k+6],h=.86+.09*Math.sin(g)+.06*Math.sin(g*2.7+1);R*=h;Gg*=h;B*=h}}
     zb[j]=z;px[j]=-16777216|(B&255)<<16|(Gg&255)<<8|R&255}}}}
 tex(t){if(t.softV!==t.version||!t.softD){const i=t.image;t.softD={w:i.width,h:i.height,d:i.getContext('2d').getImageData(0,0,i.width,i.height).data};t.softV=t.version}return t.softD}
}
window.SoftRenderer=SoftRenderer;
}
