// The look: surface texture, wet gloss, light passing through thin food, and soft shade where pieces touch.
{
const T=THREE,GN=`
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.6+n3(p*2.3+3.1)*.4;}`;
// shared by every material in the scene: where the food is (for contact shade), the broth height and its colour, wetness
const U={uS:{value:[...Array(60)].map(()=>new T.Vector4(0,-99,0,0))},uN:{value:0},uL:{value:-9},uB:{value:new T.Color('#e8b070')},uWet:{value:0},uT:{value:0}};
// tx: [frequency, bump, colour variation, light through, stretch x, y, z]
function rich(m,tx,o={}){const u={uX:{value:new T.Vector4(tx[0],tx[1],tx[2],tx[3])},uE:{value:new T.Vector3(tx[4]||1,tx[5]||1,tx[6]||1)}},wood=o.wood?'#define WOOD\n':'',cer=o.china?'#define CHINA\n':'',soup=o.soup?'#define SOUP\n':'';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,u);
  s.vertexShader=wood+cer+soup+s.vertexShader.replace('#include <common>',`#include <common>
uniform vec4 uS[60];uniform int uN;varying vec3 vW,vO,vOn;varying float vA;varying mat3 vNM;`).replace('#include <project_vertex>',`#include <project_vertex>
vW=(modelMatrix*vec4(transformed,1.)).xyz;vO=position;vOn=normal;vNM=normalMatrix;{vec3 wn=normalize(mat3(modelMatrix)*objectNormal),c0=modelMatrix[3].xyz;
#ifdef CHINA
wn*=-1.;if(dot(wn.xz,vW.xz)>0.)wn*=-1.;if(length(vW.xz)<.9)wn=vec3(0,1,0);
#endif
float oc=0.;for(int i=0;i<60;i++){if(i>=uN)break;vec4 q=uS[i];vec3 d=q.xyz-vW;
#ifndef CHINA
if(distance(q.xyz,c0)<.001)continue;
#endif
float l2=max(dot(d,d),q.w*q.w*.55);float f=dot(wn,d)/sqrt(l2);oc+=q.w*q.w/l2*clamp(f*.7+.3,0.,1.);}vA=exp(-oc*.62);}`);
  s.fragmentShader=wood+cer+soup+s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vO,vOn;varying float vA;varying mat3 vNM;uniform vec4 uX;uniform vec3 uE,uB;uniform float uL,uWet,uT;'+GN+`
float hh(vec3 p){
#ifdef SOUP
float t=uT*.35;return fb(vec3(vW.x*2.2+t,vW.z*2.2-t*.6,t*.7))*1.2;
#elif defined(WOOD)
return fb(p*vec3(1.2,22.,22.));
#else
return fb(p*uE*uX.x);
#endif
}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
float H=hh(vO);
#ifdef WOOD
float ring=fb(vO*vec3(.35,2.6,2.6)+fb(vO*vec3(.5,1.,1.))*1.1);float g1=.5+.5*sin(ring*46.);diffuseColor.rgb*=mix(vec3(.66,.52,.42),vec3(1.14,1.08,1.),g1*.42+H*.58);
#elif defined(CHINA)
float sp=smoothstep(.80,.86,n3(vW*17.))*.35;diffuseColor.rgb*=1.-sp*vec3(.35,.5,.65);diffuseColor.rgb*=.95+.09*fb(vW*2.);
#elif !defined(SOUP)
diffuseColor.rgb*=1.+uX.z*2.2*(H-.5);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*diffuseColor.rgb*1.25,uX.z*smoothstep(.55,.3,fb(vO*uE*uX.x*.27+7.)));
#endif`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
#ifndef SOUP
roughnessFactor=clamp(roughnessFactor*(.72+.6*H)*(1.-.35*uWet),.06,1.);
#endif`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{float e=.012;vec3 gr=(vec3(hh(vO+vec3(e,0,0)),hh(vO+vec3(0,e,0)),hh(vO+vec3(0,0,e)))-H)/e;
#ifdef SOUP
float t=uT*.35;gr=vec3(fb(vec3((vW.x+.03)*2.2+t,vW.z*2.2-t*.6,t*.7))*1.2-H,0.,fb(vec3(vW.x*2.2+t,(vW.z+.03)*2.2-t*.6,t*.7))*1.2-H)/.03*2.;
#endif
vec3 on=normalize(vOn);gr-=on*dot(gr,on);normal=normalize(normal-vNM*gr*uX.y*.05*faceDirection);}`)
  .replace('#include <clearcoat_normal_fragment_begin>','#include <clearcoat_normal_fragment_begin>\nvec3 baseN=geometryNormal;')
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
#if NUM_DIR_LIGHTS>0
{vec3 L=directionalLights[0].direction,V=normalize(vViewPosition);float nl=dot(normal,L);vec3 thin=pow(diffuseColor.rgb+.02,vec3(.75));
reflectedLight.directDiffuse+=directionalLights[0].color*thin*uX.w*(.20*smoothstep(-.75,.35,nl)*(1.-clamp(nl,0.,1.))+.38*pow(clamp(dot(V,-normalize(L+normal*.35)),0.,1.),3.))*(.35+.65*vA);}
#endif`)
  .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`
{vec3 ao=mix(vec3(.30,.13,.055),vec3(1.),pow(clamp(vA,0.,1.),.85));
#ifdef CHINA
float dp=smoothstep(.1,2.6,vW.y);if(dot(vW.xz,vW.xz)<9.4)ao*=mix(vec3(.86,.70,.52),vec3(1.04),dp);
#endif
#ifndef SOUP
outgoingLight*=ao;
#if !defined(WOOD)&&!defined(CHINA)
if(uL>0.&&dot(vW.xz,vW.xz)<9.&&vW.y>-.05){float dpt=uL-vW.y;float un=smoothstep(-.015,.02,dpt);outgoingLight=mix(outgoingLight,uB*(.55+.35*outgoingLight),un*clamp(.35+dpt*2.4,0.,1.));outgoingLight*=1.-.28*smoothstep(-.10,-.01,-abs(dpt+.03));}
#endif
#endif
}
gl_FragColor=vec4(outgoingLight,diffuseColor.a);`);
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>');
 };m.userData.look=wood?'wood':cer?'china':soup?'soup':'food';m.userData.tx=tx;m.extensions={derivatives:true};m.customProgramCacheKey=()=>wood+cer+soup+'look';return m}
window.LOOK={rich,U};
}
