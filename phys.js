// Solid food. Each model gets a collision shape cut from its own vertices, so pieces rest on each other instead of passing through.
{
// how many blocks each model is cut into along x, y and z; curved and leafy things need more
const CUT={shrimp:[4,1,4],bok:[3,1,5],napa:[3,1,5],spinach:[3,1,5],daisy:[3,1,5],youmai:[3,1,5],doupi:[3,1,4],tripe:[3,1,3],belly:[1,1,6],basa:[4,1,1],fuzhu:[5,1,1],sausage:[3,1,1],youtiao:[3,1,1],suan:[4,1,1],enoki:[4,1,1],broccoli:[2,3,2],fudai:[1,4,1],shiitake:[1,3,1],pinggu:[4,1,2],woodear:[4,1,2],kelp:[5,1,1],qianzhang:[5,1,1],konjac:[3,1,1],kingoyster:[4,1,1],niangao:[3,1,1],potato:[3,1,1],bamboo:[4,1,1],sprout:[3,1,3],yiner:[2,2,2],wide:[3,1,3],vermi:[5,1,1],udon:[5,1,1],mixian:[5,1,1],niujin:[5,1,1]};
const DIR=[];for(let i=0;i<46;i++){const y=1-(i+.5)/23,r=Math.sqrt(1-y*y),a=i*2.39996;DIR.push([Math.cos(a)*r,y,Math.sin(a)*r])}DIR.push([1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]);
const cache={};
function shape(k){if(cache[k])return cache[k];const g=FOOD.geo(k),p=g.attributes.position.array;g.computeBoundingBox();const lo=g.boundingBox.min.toArray(),hi=g.boundingBox.max.toArray();if(k==='shrimp'){lo[2]=-.62;lo[1]=-.24;hi[1]=.24}; // feelers bend out of the way
 const c=CUT[k]||[1,1,1],cell=[...Array(c[0]*c[1]*c[2])].map(()=>[]),sz=hi.map((h,i)=>(h-lo[i])/c[i]);
 for(let i=0;i<p.length;i+=3){if(p[i+2]<lo[2]-1e-4||p[i+1]<lo[1]-1e-4||p[i+1]>hi[1]+1e-4)continue;const f=[0,1,2].map(j=>{const t=(p[i+j]-lo[j])/sz[j],b=Math.min(c[j]-1,Math.max(0,Math.floor(t))),u=t-b,o=[b];if(u<.1&&b>0)o.push(b-1);if(u>.9&&b<c[j]-1)o.push(b+1);return o}); // neighbours share an edge, so there are no cracks
  for(const x of f[0])for(const y of f[1])for(const z of f[2])cell[x+c[0]*(y+c[1]*z)].push(i)}
 const out=[];for(const v of cell){if(v.length<4)continue;const s=new Set();for(const d of DIR){let b=-1e9,w=0;for(const i of v){const q=p[i]*d[0]+p[i+1]*d[1]+p[i+2]*d[2];if(q>b){b=q;w=i}}s.add(w)}
  const a=[];let thin=1e9;for(const d of DIR.slice(-6).filter((_,i)=>i%2===0)){let m=1e9,M=-1e9;for(const i of s){const q=p[i]*d[0]+p[i+1]*d[1]+p[i+2]*d[2];m=Math.min(m,q);M=Math.max(M,q)}thin=Math.min(thin,M-m)}
  const t=thin<.09?(.09-thin)/2+.005:0;for(const i of s)if(t)a.push(p[i],p[i+1]-t,p[i+2],p[i],p[i+1]+t,p[i+2]);else a.push(p[i],p[i+1],p[i+2]);out.push(new Float32Array(a))}
 return cache[k]=out}
// these look right the right way up, so they lean that way as they land and float
const UP=new Set(['shiitake','broccoli','fudai','bok','yiner','niangao','lotus','potato']);
const BALL=new Set(['fishball','beefball','shrimpball','lobster','taro','quail','mianjin']);
class Pile{
 // floorAt(r) is the bowl's inner profile, rim its radius, top its height
 constructor(floorAt,rim,top){const R=this.R=window.RAPIER,w=this.w=new R.World({x:0,y:-24,z:0});w.timestep=1/60;w.integrationParameters.numSolverIterations=8;
  const N=36,rs=[0,.6,1.15,1.5,1.85,2.15,2.4,2.6,2.78,2.93,rim],fix=pts=>{const c=R.ColliderDesc.convexHull(new Float32Array(pts));if(c)w.createCollider(c.setFriction(.35).setRestitution(.05))};
  w.createCollider(R.ColliderDesc.cuboid(1.45,1.5,1.45).setTranslation(0,.16-1.5,0).setFriction(.35).setRestitution(.05));
  for(let i=0;i<N;i++){const A=[i,i+1.02].map(j=>j/N*2*Math.PI),k=1/Math.cos(Math.PI/N);
   for(let j=2;j<rs.length-1;j++){const q=[];for(const a of A)for(const r of[rs[j],rs[j+1]]){const y=floorAt(r),x=Math.cos(a)*r*k,z=Math.sin(a)*r*k;q.push(x,y,z,x*1.25,y-.75,z*1.25)}fix(q)}
   const q=[];for(const a of A)for(const[r,y]of[[rim-.02,top+.1],[rim-.02,top+9],[rim+1,top+.1],[rim+1,top+9]])q.push(Math.cos(a)*r*k,y,Math.sin(a)*r*k);fix(q)} // unseen wall above the rim keeps a tall pile in
  this.rim=rim;this.list=[];this.still=0}
 add(k,pos,rot){const R=this.R,b=this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(pos.x,pos.y,pos.z).setRotation(rot).setLinvel(0,-5,0).setAngvel({x:Math.random()*5-2.5,y:Math.random()*4-2,z:Math.random()*5-2.5}).setLinearDamping(.15).setAngularDamping(1.2).setCcdEnabled(true));
  const cs=[];for(const p of shape(k)){const c=R.ColliderDesc.convexHull(p);if(c)cs.push(this.w.createCollider(c.setFriction(.5).setRestitution(BALL.has(k)?.28:.04).setDensity(1).setContactSkin(.012),b))}
  const o={k,b,cs,vy:-5};this.list.push(o);this.still=0;return o}
 remove(o){this.w.removeRigidBody(o.b);this.list.splice(this.list.indexOf(o),1);for(const a of this.list)a.b.wakeUp();this.still=0}
 clear(){for(const o of this.list)this.w.removeRigidBody(o.b);this.list=[];this.still=0}
 // level: broth height, or below zero for a dry bowl. Food in broth drifts up and slows down
 step(level,hit){let mv=0;for(const o of this.list){if(level>0){const y=o.b.translation().y,d=level-.02-y;o.b.setGravityScale(d>0?-Math.min(.22,d*.8):Math.min(1,-d*2.5),true);o.b.setLinearDamping(d>-.1?4:.3);o.b.setAngularDamping(d>-.1?4:1.2)}}
  for(const o of this.list)if(UP.has(o.k)&&!o.b.isSleeping()){const q=o.b.rotation(),ux=2*(q.x*q.y-q.w*q.z),uy=1-2*(q.x*q.x+q.z*q.z),uz=2*(q.y*q.z+q.w*q.x),w=o.b.angvel(),k=(o.hit?.22:.9)*(uy<-.95?3:1);o.b.setAngvel({x:w.x-uz*k,y:w.y,z:w.z+(ux||.01)*k},true)}
  this.w.step();for(const o of this.list){const v=o.b.linvel(),s=Math.hypot(v.x,v.y,v.z),t=o.b.translation();if(t.y<0||Math.hypot(t.x,t.z)>this.rim+.3){o.b.setTranslation({x:0,y:6.5,z:0},true);o.b.setLinvel({x:0,y:-4,z:0},true)} // safety net
   if(level<0&&o.hit)o.b.setAngularDamping(s<.4?5:1.2);mv=Math.max(mv,o.b.isSleeping()?0:s);if(!o.hit&&o.vy<-3&&v.y>o.vy+2){o.hit=1;hit&&hit(o.k,-o.vy)}o.vy=v.y}this.still=mv<.05?this.still+1:0}
 ray(x,z){const h=this.w.castRay(new this.R.Ray({x,y:9,z},{x:0,y:-1,z:0}),12,true);return h?9-(h.timeOfImpact??h.toi):0}
}
window.Pile=Pile;window.Pile.shape=shape;
// a browser that can't run the physics engine gets simpler, ball-shaped physics
class BallPile{
 constructor(floorAt,rim){Object.assign(this,{floorAt,rim,list:[],still:0})}
 add(k,p,q){const f=FOOD.L[k][8].flat,e=new THREE.Euler((Math.random()-.5)*(f?.6:1.4),Math.random()*6.28,(Math.random()-.5)*(f?.6:1.4)),o={k,p:new THREE.Vector3(p.x,p.y,p.z),v:new THREE.Vector3(0,-5,0),q:q.clone(),t:new THREE.Quaternion().setFromEuler(e),s:FOOD.L[k][8].s};o.b={translation:()=>o.p,rotation:()=>o.q,wakeUp(){}};this.list.push(o);this.still=0;return o}
 remove(o){this.list.splice(this.list.indexOf(o),1);this.still=0}
 clear(){this.list=[];this.still=0}
 step(level,hit){const I=this.list,n=I.length,dt=1/60;let mv=0;for(const a of I){a.o=a.p.clone();const u=level>0&&a.p.y<level-.1;a.v.y+=(u?4:-22)*dt;if(u)a.v.multiplyScalar(.9);a.p.addScaledVector(a.v,dt);a.on=0}
  for(let z=0;z<8;z++){for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=I[i],b=I[j],d=b.p.clone().sub(a.p),R=a.s+b.s,l=d.length();if(l<R&&l>1e-4){d.multiplyScalar((R-l)/l*.45);a.p.sub(d);b.p.add(d);a.on=b.on=1}}
   for(const a of I){let r=Math.hypot(a.p.x,a.p.z);const m=this.rim-a.s;if(r>m){a.p.x*=m/r;a.p.z*=m/r;r=m}const f=(this.floorAt(r+.01)-this.floorAt(r-.01))/.02,l=1/Math.sqrt(1+f*f),d=(a.p.y-this.floorAt(r))*l;if(d<a.s*.85){const k=a.s*.85-d;a.p.y+=k*l;if(r>.01){a.p.x-=a.p.x/r*k*f*l;a.p.z-=a.p.z/r*k*f*l}a.on=1}}}
  for(const a of I){a.v.copy(a.p).sub(a.o).multiplyScalar(60*(a.on?.86:1));const s=a.v.length();if(s>14)a.v.multiplyScalar(14/s);mv=Math.max(mv,s);if(a.on){a.q.slerp(a.t,.16);if(!a.hit){a.hit=1;hit&&hit(a.k,8)}}}this.still=mv<.35?this.still+1:0}
 ray(x,z){let y=0;for(const a of this.list){const d=Math.hypot(a.p.x-x,a.p.z-z);if(d<a.s)y=Math.max(y,a.p.y+Math.sqrt(a.s*a.s-d*d))}return y}
}
const load=()=>import('./rapier.js').then(async m=>{const R=m.default&&m.default.World?m.default:m;await R.init();window.RAPIER=R});
window.physics=load().catch(()=>{window.Pile=BallPile;window.Pile.shape=shape});
}
