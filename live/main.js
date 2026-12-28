// The live journey: one 3D world, one unbroken camera move, driven by scroll.
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as S from './glsl.js';
import places from './sets.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const $=s=>document.querySelector(s),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const Q=new URLSearchParams(location.search),START=-2.7,END=17.3;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches;
const V=(x,y,z)=>new T.Vector3(x,y,z),C=h=>new T.Color(h);
let rnd=(()=>{let s=9;return()=>(s=(s*16807)%2147483647)/2147483647})();
const root=document.documentElement;
const canvas=$('#world');let R;
try{R=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false})}catch{root.classList.add('no3d')}
if(R)root.classList.add('js'),boot().catch(e=>{console.error(e);root.classList.remove('js');root.classList.add('no3d')});

async function boot(){
 const small=Math.min(innerWidth,innerHeight)<600||touch,aniso=Math.min(small?4:8,R.capabilities.getMaxAnisotropy());
 R.toneMapping=T.NoToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.autoClear=false;R.info.autoReset=false;
 // ---------- loading, with honest progress
 let got=0;const jobs=10,step=()=>{got++;const p=Math.round(got/jobs*100);$('#pct').textContent=p;0};
 const tl=new T.TextureLoader(),tex=async(n,srgb,rep)=>{const t=await tl.loadAsync('live/'+n);t.anisotropy=aniso;if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping}step();return t};
 const gl=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const [noise,bA,bN,bM,gA,gN,gM,cA,parts,plan]=await Promise.all([tex('noise.png',0,1),tex('box.jpg',1),tex('box-n.jpg'),tex('box-m.jpg'),tex('ground.jpg',1,1),tex('ground-n.jpg',0,1),tex('ground-m.jpg',0,1),tex('carton.jpg',1),gl.loadAsync('live/parts.glb'),fetch('live/ship.json').then(r=>r.json())]);step();
 noise.anisotropy=aniso;
 const scene=new T.Scene();scene.fog=new T.FogExp2(0xffffff,.001);
 const cam=new T.PerspectiveCamera(40,1,.12,9000);
 // ---------- shared uniforms
 const U={uSun:{value:V(0,1,0)},cZen:{value:C(0)},cHor:{value:C(0)},cSun:{value:C(0)},cCloud:{value:C(0)},uCloud:{value:.4},uStar:{value:0},uFlash:{value:0},uFlashDir:{value:V(.7,.2,-.7).normalize()},uT:{value:0},tN:{value:noise}};
 const W={uAmp:{value:.3},uFlow:{value:0},uWake:{value:0},uStorm:{value:0},uFog:{value:.001},cDeep:{value:C(0)},cFog:{value:C(0)},uLamp:{value:C(0)},uShip:{value:new T.Vector2()}};
 const cLow={value:C(0)};
 const domeM=e=>new T.ShaderMaterial({vertexShader:S.domeV,fragmentShader:S.domeF,uniforms:{...U,cLow,uEnv:{value:e}},side:T.BackSide,depthWrite:false,depthTest:!e});
 const domeG=new T.SphereGeometry(1,48,32),dome=new T.Mesh(domeG,domeM(0));dome.frustumCulled=false;dome.renderOrder=5;scene.add(dome);
 const envScene=new T.Scene(),envDome=new T.Mesh(domeG,domeM(1));envDome.scale.setScalar(50);envDome.frustumCulled=false;envDome.material.vertexShader=`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;envScene.add(envDome);
 const pm=new T.PMREMGenerator(R);const sky=new Map;let envMix=null,envKey='';
 // blends two prepared skies, side by side and level by level
 const mixM=new T.ShaderMaterial({vertexShader:S.fsV,fragmentShader:`varying vec2 vU;uniform samplerCube tA,tB;uniform float k,lod;uniform int face;void main(){vec2 c=vU*2.-1.;vec3 d=face==0?vec3(1.,-c.y,-c.x):face==1?vec3(-1.,-c.y,c.x):face==2?vec3(c.x,1.,c.y):face==3?vec3(c.x,-1.,-c.y):face==4?vec3(c.x,-c.y,1.):vec3(-c.x,-c.y,-1.);gl_FragColor=mix(textureLod(tA,d,lod),textureLod(tB,d,lod),k);}`,uniforms:{tA:{value:null},tB:{value:null},k:{value:0},lod:{value:0},face:{value:0}},depthTest:false,depthWrite:false,blending:T.NoBlending});
 const bake=(s,i)=>{const id=SETS.indexOf(s)*100+i;if(!sky.has(id)){const keep=now,k=s.E[i];weather(k[0]+(i===s.E.length-1?-1e-4:1e-4),s);sky.set(id,pm.fromScene(envScene,0,.1,200,{size:small?64:128}));now=keep}return sky.get(id)};
 const light=(s,tt)=>{const E=s.E;let i=0;while(i<E.length-2&&tt>E[i+1][0])i++;const k=ss(E[i][0],E[i+1][0],tt),id=SETS.indexOf(s)+'|'+i+'|'+k.toFixed(2);if(id===envKey)return;envKey=id;const a=bake(s,i),b=bake(s,i+1);
  if(k<.005||k>.995){scene.environment=(k<.5?a:b).texture;return}
  if(!envMix)envMix=pm.fromScene(envScene,0,.1,200,{size:small?64:128});
  const u=mixM.uniforms,v=R.getRenderTarget(),mp=envMix.texture.mipmaps;u.tA.value=a.texture;u.tB.value=b.texture;u.k.value=+k.toFixed(2);fs.material=mixM;
  for(let l=0;l<mp.length;l++){envMix.viewport.set(0,0,mp[l].width,mp[l].width);u.lod.value=l;for(let f=0;f<6;f++){u.face.value=f;mixM.uniformsNeedUpdate=true;R.setRenderTarget(envMix,f,l);R.render(fsc,fc)}}
  scene.environment=envMix.texture;R.setRenderTarget(v)};
 // ---------- lights
 const sun=new T.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?1024:2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;scene.add(sun,sun.target);
 const flash=new T.DirectionalLight(0xbcd0ff,0);flash.position.set(120,60,-120);scene.add(flash);
 // ---------- materials
 const wetList=[];const std=(c,r,m=0,o={})=>{const x=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o});x.userData.r=r;wetList.push(x);return x};
 const grime=(m,sc=.11,amt=.5)=>{m.customProgramCacheKey=()=>`grime${sc}_${amt}`;m.onBeforeCompile=s=>{s.uniforms.tN={value:noise};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGp;varying vec3 vGn;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGp=position;vGn=normal;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tN;varying vec3 vGp,vGn;').replace('#include <color_fragment>',`#include <color_fragment>
vec3 an=abs(vGn);vec2 gu=an.y>.7?vGp.xz:(an.x>.5?vGp.zy:vGp.xy);gu*=vec2(1.,an.y>.7?1.:.32);float g1=texture2D(tN,gu*${sc.toFixed(3)}*vec2(1.6,.5)).r,g2=texture2D(tN,gu*${(sc*4.1).toFixed(3)}).g;float gd=smoothstep(.40,.95,g1*.6+g2*.5)*${amt.toFixed(2)};diffuseColor.rgb*=1.-gd*.62;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.095,.045),smoothstep(.80,.93,g1*.5+g2*.6)*${amt.toFixed(2)}*.8);`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+gd*.25,.05,1.);')};return m};
 const glow=(c,k)=>{const m=new T.MeshBasicMaterial({color:C(c).multiplyScalar(k)});return m};
 const M={steel:grime(std('#aeb6b9',.5,.2)),crane:grime(std('#d3dade',.42),.07,.55),dark:std('#20262a',.55),rub:std('#101112',.85),yl:grime(std('#f0b01a',.45),.2,.5),white:grime(std('#e6e9e8',.42),.05,.42),gls:std('#0b151a',.06,.1),deck:grime(std('#6b3424',.7),.06,.6),hull:grime(std('#123540',.42),.018,.55),red:grime(std('#6a221b',.6),.03,.5),cabpaint:std('#eceeee',.22),rack:std('#1f5c78',.45),lamp:glow('#ffe3b0',7),tail:glow('#ff2a10',4),line:std('#ded9c8',.65,0,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})};
 M.gls.emissive=C('#ffcf8a');M.gls.emissiveIntensity=0;
 const fuse=g=>{const by=new Map;for(const o of[...g.children]){if(!o.isMesh||o.isInstancedMesh||o.userData.dyn||Array.isArray(o.material)||o.children.length)continue;const a=o.geometry,k=[o.material.uuid,o.castShadow,o.receiveShadow,!!a.index,Object.keys(a.attributes).sort()].join();by.has(k)||by.set(k,[]);by.get(k).push(o)}
  for(const l of by.values()){if(l.length<2)continue;const q=new T.Mesh(mergeGeometries(l.map(o=>{o.updateMatrix();const c=o.geometry.clone().applyMatrix4(o.matrix);c.clearGroups();return c})),l[0].material);q.castShadow=l[0].castShadow;q.receiveShadow=l[0].receiveShadow;l.forEach(o=>g.remove(o));g.add(q)}return g};
 const fuseBox=(g,skip)=>{const by=new Map;for(const o of[...g.children])if(o.isInstancedMesh&&o.count===1){by.has(o.material)||by.set(o.material,[]);by.get(o.material).push(o)}for(const[mt,l]of by){const m=new T.Matrix4,q=new T.InstancedMesh(mergeGeometries(l.map(o=>{o.getMatrixAt(0,m);const c=o.geometry.clone().applyMatrix4(m);c.clearGroups();return c})),mt,1);q.setMatrixAt(0,new T.Matrix4);q.setColorAt(0,l[0].instanceColor?new T.Color().fromBufferAttribute(l[0].instanceColor,0):new T.Color);q.castShadow=q.receiveShadow=true;q.frustumCulled=false;q.position.copy(l[0].position);l.forEach(o=>g.remove(o));g.add(q)}};
 // ---------- containers, one drawing call per stack
 const LX=12.19,LY=2.6,LZ=2.44;
 const at=(x0,y0,x1,y1)=>[x0/2048,1-y1/1344,x1/2048,1-y0/1344],SIDE=at(1,1,2047,439),ROOF=at(1,449,2047,859),DOOR=at(1,873,439,1339),WALL=at(449,873,887,1339);
 const remap=(g,faces)=>{const uv=g.attributes.uv;for(let f=0;f<6;f++)for(let k=0;k<4;k++){const r=faces[f],i=f*4+k;uv.setXY(i,mix(r[0],r[2],uv.getX(i)),mix(r[1],r[3],uv.getY(i)))}return g};
 const boxG=remap(new T.BoxGeometry(LX,LY,LZ),[WALL,DOOR,ROOF,ROOF,SIDE,SIDE]);
 const uCut={value:99};const boxMat=(ns,own)=>{const m=new T.MeshStandardMaterial({map:bA,normalMap:bN,roughnessMap:bM,roughness:1,normalScale:new T.Vector2(ns,ns)});m.userData.r=1;wetList.push(m);
  m.customProgramCacheKey=()=>'box'+!!own;m.onBeforeCompile=s=>{if(own){s.uniforms.uCut=uCut;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vCx;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCx=(instanceMatrix*vec4(position,1.)).x;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vCx;uniform float uCut;').replace('#include <clipping_planes_fragment>','if(vCx>uCut)discard;')}s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 tx=texture2D(map,vMapUv);vec3 mk=texture2D(roughnessMap,vMapUv).rgb;').replace('#include <color_fragment>','diffuseColor.rgb=tx.rgb*mix(vec3(1.),vColor.rgb*1.12,mk.r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.78,.72),mk.b*.85);').replace('#include <normal_fragment_maps>','vec3 n0=normal;\n#include <normal_fragment_maps>\nvec2 fw=fwidth(vNormalMapUv);normal=normalize(mix(normal,n0,smoothstep(3.5,11.,length(fw*vec2(2048.,1344.)))));').replace('#include <lights_physical_fragment>','vec3 ddn=max(abs(dFdx(normal)),abs(dFdy(normal)));roughnessFactor=min(1.,sqrt(roughnessFactor*roughnessFactor+min(dot(ddn,ddn)*.55,.22)));\n#include <lights_physical_fragment>')};return m};
 const cm=boxMat(1.25);
 const stack=(list)=>{const m=new T.InstancedMesh(boxG,cm,list.length),o=new T.Object3D,c=new T.Color;list.forEach((b,i)=>{o.position.set(b[0],b[1]+LY/2,b[2]);o.rotation.set(0,(rnd()-.5)*.004,0);o.updateMatrix();m.setMatrixAt(i,o.matrix);c.set(b[3]);c.multiplyScalar(1.25+rnd()*.7);m.setColorAt(i,c)});m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();return m};
 // our box: real ribs, rods and hinges
 const heroCol=C('#ff5410');
 const hero=new T.Group(),leaves=[];
 {const pos=[],uv=[],idx=[];const quad=(a,b,c,d,ua,ub)=>{const k=pos.length/3;for(const p of[a,b,c,d])pos.push(...p);uv.push(ua[0],ua[1],ub[0],ua[1],ub[0],ub[1],ua[0],ub[1]);idx.push(k,k+1,k+2,k,k+2,k+3)};
  const px=2048/LX,X0=-LX/2,pts=[[.155,0]];for(let i=0;i<44;i++)for(const t of[0,.2,.5,.7]){const x=(i+t)*.28;if(x>.17&&x<LX-.17)pts.push([x,(t===.2||t===.5)?1:0])}pts.push([LX-.155,0]);
  for(const s of[1,-1])for(let i=0;i<pts.length-1;i++){const flat=x=>(s>0?x>LX*.83:x<LX*.17),a=pts[i][0],b=pts[i+1][0],ha=flat(a)?.6:pts[i][1],hb=flat(b)?.6:pts[i+1][1],za=s*(LZ/2-.012-(1-ha)*.04),zb=s*(LZ/2-.012-(1-hb)*.04),y0=-LY/2+.15,y1=LY/2-.1;
   const u=x=>s>0?SIDE[0]+(SIDE[2]-SIDE[0])*x/LX:SIDE[2]-(SIDE[2]-SIDE[0])*x/LX,v0=SIDE[1]+(SIDE[3]-SIDE[1])*(.15/LY),v1=SIDE[1]+(SIDE[3]-SIDE[1])*(1-.1/LY);
   s>0?quad([X0+a,y0,za],[X0+b,y0,zb],[X0+b,y1,zb],[X0+a,y1,za],[u(a),v0],[u(b),v1]):quad([X0+b,y0,zb],[X0+a,y0,za],[X0+a,y1,za],[X0+b,y1,zb],[u(b),v0],[u(a),v1])}
  const side=new T.BufferGeometry;side.setAttribute('position',new T.Float32BufferAttribute(pos,3));side.setAttribute('uv',new T.Float32BufferAttribute(uv,2));side.setIndex(idx);side.computeVertexNormals();
  const hm=boxMat(.4,1),hm2=boxMat(1.2,1),one=(g,m,x=0,y=0,z=0,rx=0,rz=0)=>{const q=new T.InstancedMesh(g,m,1),o=new T.Object3D;o.position.set(x,y,z);o.rotation.set(rx,0,rz);o.updateMatrix();q.setMatrixAt(0,o.matrix);q.setColorAt(0,heroCol);q.castShadow=q.receiveShadow=true;q.frustumCulled=false;hero.add(q);return q};
  one(side,hm);
  const face=(w,h,r)=>{const g=new T.PlaneGeometry(w,h),a=g.attributes.uv;for(let i=0;i<4;i++)a.setXY(i,mix(r[0],r[2],a.getX(i)),mix(r[1],r[3],a.getY(i)));return g};
  const fr=at(300,3,1700,24),plain=(g)=>{const a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,mix(fr[0],fr[2],a.getX(i)),mix(fr[1],fr[3],a.getY(i)));return g};
  const roof=one(face(LX-.1,LZ-.1,ROOF),hm2,0,LY/2-.03,0,-Math.PI/2);
  const toLeaf=(q,s)=>{const l=leaves[s>0?1:0];l.add(q);q.position.set(-l.position.x,0,-l.position.z)};for(const s of[-1,1]){const l=new T.Group;l.position.set(-LX/2+.03,0,s*(LZ/2-.05));l.userData.s=s;leaves.push(l);hero.add(l)}
  for(const s of[-1,1]){const w=(LZ-.1)/2,mid=(DOOR[0]+DOOR[2])/2,g=face(w,LY-.1,s>0?[mid,DOOR[1],DOOR[2],DOOR[3]]:[DOOR[0],DOOR[1],mid,DOOR[3]]);const d=one(g,hm);const o=new T.Object3D;o.position.set(-LX/2+.03,0,s*w/2);o.rotation.set(0,-Math.PI/2,0);o.updateMatrix();d.setMatrixAt(0,o.matrix);toLeaf(d,s);
   const bk=new T.Mesh(new T.BoxGeometry(.035,LY-.14,w-.03),new T.MeshStandardMaterial({color:'#8f8a80',roughness:.7}));bk.position.set(.025,0,-s*w/2);bk.castShadow=true;leaves[s>0?1:0].add(bk)}
  const e=one(face(LZ-.1,LY-.1,WALL),hm2);{const o=new T.Object3D;o.position.set(LX/2-.03,0,0);o.rotation.set(0,Math.PI/2,0);o.updateMatrix();e.setMatrixAt(0,o.matrix)}
  for(const s of[-1,1]){one(plain(new T.BoxGeometry(LX,.16,.09)),hm,0,-LY/2+.08,s*(LZ/2-.045));one(plain(new T.BoxGeometry(LX,.11,.08)),hm,0,LY/2-.055,s*(LZ/2-.04));for(const x of[-1,1]){one(plain(new T.BoxGeometry(.16,LY,.16)),hm,x*(LX/2-.08),0,s*(LZ/2-.08));for(const y of[-1,1])one(plain(new T.BoxGeometry(.19,.13,.18)),hm2,x*(LX/2-.09),y*(LY/2-.06),s*(LZ/2-.085))}
   for(const z of[.36,.86]){toLeaf(one(plain(new T.CylinderGeometry(.021,.021,LY-.25,10)),hm,-LX/2-.028,0,s*z),s);for(const y of[-.95,-.35,.35,.95])toLeaf(one(plain(new T.BoxGeometry(.05,.07,.13)),hm,-LX/2-.01,y,s*z),s)}
   toLeaf(one(plain(new T.BoxGeometry(.03,.04,.46)),hm,-LX/2-.06,-.12,s*.6),s);for(const y of[-.95,-.32,.32,.95])one(plain(new T.BoxGeometry(.04,.15,.07)),hm,-LX/2+.0,y,s*(LZ/2-.05))}
  for(const y of[-1,1])for(const x of[-1,1])one(plain(new T.BoxGeometry(.1,.12,LZ)),hm,x*(LX/2-.05),y*(LY/2-.06),0)}
 fuseBox(hero);leaves.forEach(l=>fuseBox(l));
 // inside our box
 const inside=new T.Group(),strapsG=new T.Group(),inM=new T.MeshStandardMaterial({map:cA,roughness:.85,envMapIntensity:.3,emissive:C('#1d6cff'),emissiveIntensity:0});let shell;{
  const rib=new T.MeshStandardMaterial({color:'#b9b4aa',roughness:.8,normalMap:bN,normalScale:new T.Vector2(1.6,1.6),side:T.BackSide,envMapIntensity:.35});
  const g=remap(new T.BoxGeometry(LX-.18,LY-.2,LZ-.2),[WALL,WALL,ROOF,ROOF,SIDE,SIDE]);g.setIndex([...g.index.array].slice(6));shell=new T.Mesh(g,rib);inside.add(shell,strapsG);
  const wood=new T.Mesh(new T.PlaneGeometry(LX-.2,LZ-.2,1,1),new T.MeshStandardMaterial({color:'#80572f',roughness:.8,map:cA,envMapIntensity:.3}));wood.rotation.x=-Math.PI/2;wood.position.y=-LY/2+.13;inside.add(wood);
  const cg=new T.BoxGeometry(.575,.545,.535),list=[];for(let i=0;i<11;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)if(!(i===10&&k===3&&j!==1)&&!(i===10&&j===2&&k===1))list.push([-LX/2+.42+i*.585,-LY/2+.41+k*.55,-.825+j*.55]);
  const im=new T.InstancedMesh(cg,inM,list.length),o=new T.Object3D;list.forEach((b,i)=>{o.position.set(b[0]+(rnd()-.5)*.012,b[1],b[2]);o.rotation.set(0,Math.PI+(rnd()-.5)*.03,0);o.updateMatrix();im.setMatrixAt(i,o.matrix);const v=.86+rnd()*.24;im.setColorAt(i,C('#fff').multiplyScalar(v))});im.frustumCulled=false;im.castShadow=im.receiveShadow=true;inside.add(im);
  const strap=new T.MeshStandardMaterial({color:'#1b5fa8',roughness:.7}),bx=-LX/2+.42+10*.585+.30;for(const y of[-.75,-.1])strapsG.add(new T.Mesh(new T.BoxGeometry(.012,.055,2.2),strap)),strapsG.children.at(-1).position.set(bx,y,0);for(const z of[-.8,-.28,.28,.8])strapsG.add(new T.Mesh(new T.BoxGeometry(.01,1.9,.05),strap)),strapsG.children.at(-1).position.set(bx+.006,-.3,z);
  hero.add(inside)}
 const lamp=new T.PointLight('#ffdcae',0,9,1.6);scene.add(lamp);
 // ---------- our carton: opens, shows its goods, and is the one thing that travels the whole way
 const my=new T.Group,flapL=[];const panG=new T.LatheGeometry([[0,0],[.15,0],[.17,.012],[.185,.085],[.195,.088],[.193,.094],[.18,.09],[.163,.018],[.15,.008],[0,.008]].map(p=>new T.Vector2(...p)),small?28:48),chrome=new T.MeshStandardMaterial({color:'#e9ecee',metalness:1,roughness:.16,side:T.DoubleSide}),brass=new T.MeshStandardMaterial({color:'#d9a441',metalness:1,roughness:.25});
 {const tx=(f)=>{const c=document.createElement('canvas');c.width=c.height=512;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso;return t},base=c=>{c.fillStyle='#ee5518';c.fillRect(0,0,512,512);for(let i=0;i<2600;i++){c.fillStyle=`rgba(${Math.random()<.5?'90,20,0':'255,190,140'},.05)`;c.fillRect(Math.random()*512,Math.random()*512,20+Math.random()*60,1.5)}};
  const side=tx(c=>{base(c);c.fillStyle='rgba(255,236,214,.35)';c.fillRect(222,0,68,150);c.fillStyle='#fbf8f2';c.fillRect(262,216,206,214);c.fillStyle='#141b1f';c.font='800 34px Shoulders,Impact,sans-serif';c.fillText('YOUR ORDER',278,256);c.font='600 17px Public,sans-serif';c.fillText('From  Pune, India',278,286);c.fillText('To  a front door in England',278,310,176);let x=278;while(x<448){const w=1.5+Math.random()*5;c.fillRect(x,328,w,74);x+=w+1.5+Math.random()*4}c.strokeStyle=c.fillStyle='#4a1400';c.lineWidth=9;for(const x0 of[62,128]){c.beginPath();c.moveTo(x0,426);c.lineTo(x0,356);c.stroke();c.beginPath();c.moveTo(x0-22,364);c.lineTo(x0,326);c.lineTo(x0+22,364);c.fill()}c.fillRect(36,436,122,8)});
  const top=tx(base),sm=new T.MeshStandardMaterial({map:side,roughness:.78}),tm=new T.MeshStandardMaterial({map:top,roughness:.8,side:T.DoubleSide}),bx=.575,by=.545,bz=.535;
  const add=(w,h,m,x,y,z,ry,rx=0)=>{const q=new T.Mesh(new T.PlaneGeometry(w,h),m);q.position.set(x,y,z);q.rotation.set(rx,ry,0);q.castShadow=q.receiveShadow=true;my.add(q)};
  add(bx,by,sm,0,0,bz/2,0);add(bx,by,sm,0,0,-bz/2,Math.PI);add(bz,by,sm,bx/2,0,0,Math.PI/2);add(bz,by,sm,-bx/2,0,0,-Math.PI/2);const din=new T.MeshStandardMaterial({color:'#a84216',roughness:.9,side:T.BackSide});const il=new T.Mesh(new T.BoxGeometry(bx-.006,by-.004,bz-.006),[din,din,new T.MeshBasicMaterial({visible:false}),din,din,din]);my.add(il);
  for(const[ax,s,w,l]of[['x',1,bz,bx/2-.02],['x',-1,bz,bx/2-.02],['z',1,bx,bz/2-.001],['z',-1,bx,bz/2-.001]]){const p=new T.Group,q=new T.Mesh(new T.PlaneGeometry(ax==='x'?l:w,ax==='x'?w:l).rotateX(-Math.PI/2),tm);p.position.set(ax==='x'?s*bx/2:0,by/2+(ax==='z'?.003:0),ax==='z'?s*bz/2:0);q.position[ax]=-s*l/2;q.castShadow=q.receiveShadow=true;p.add(q);p.userData={ax,s};my.add(p);flapL.push(p)}
  const tape=new T.Mesh(new T.PlaneGeometry(bx+.002,.062).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:'#f7d9b4',roughness:.35,transparent:true,opacity:.75}));tape.position.y=by/2+.006;my.add(tape);my.userData.tape=tape;
  const goods=new T.Group;for(let i=0;i<3;i++){const p=new T.Mesh(panG,chrome);p.position.set(-.08,.02+i*.06,-.05);p.rotation.y=i;p.castShadow=p.receiveShadow=true;goods.add(p)}const bowl=new T.Mesh(panG,brass);bowl.scale.set(.6,1.3,.6);bowl.position.set(.17,.10,.13);bowl.rotation.x=.16;goods.add(bowl);const paper=new T.Mesh(new T.PlaneGeometry(.56,.52,14,14).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:'#f4efe6',roughness:.9,flatShading:true,side:T.DoubleSide}));const pp=paper.geometry.attributes.position;for(let i=0;i<pp.count;i++)pp.setY(i,.02+rnd()*.05);goods.add(paper);my.add(goods);my.userData.goods=goods;scene.add(my)}
 const flaps=o=>{for(const p of flapL){const{ax,s}=p.userData,a=o*2.25*(ax==='x'?1:1.05);p.rotation.set(ax==='z'?s*a:0,0,ax==='x'?-s*a:0)}my.userData.tape.visible=o<.02;my.userData.goods.visible=o>.01};flaps(0);
 const rest=V(-LX/2+.42+10*.585,-LY/2+.41+.55,-.825+1.1);const boxAt=()=>{my.position.copy(rest).applyEuler(inside.rotation).applyQuaternion(hero.quaternion).add(hero.position);my.quaternion.copy(hero.quaternion)};
 const doors=o=>{for(const l of leaves)l.rotation.y=l.userData.s*o*1.78};
 const sealM=new T.Group;{const m=new T.MeshStandardMaterial({color:'#ffd400',roughness:.35}),b=new T.Mesh(new T.CylinderGeometry(.013,.013,.12,14),chrome),c=new T.Mesh(new T.CylinderGeometry(.026,.026,.06,18),m);c.position.y=-.05;sealM.add(b,c);sealM.position.set(-LX/2-.1,-.2,.36);hero.add(sealM)}
 // x-ray skin
 const xray=new T.Mesh(new T.BoxGeometry(LX,LY,LZ),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{uCut},vertexShader:'varying vec3 vP,vN,vE;void main(){vP=position;vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vE=m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec3 vP,vN,vE;uniform float uCut;void main(){if(vP.x<uCut)discard;float f=pow(1.-abs(dot(normalize(vN),normalize(vE))),2.);float r=smoothstep(.42,.5,abs(fract(vP.x/.28)-.5));vec3 a=abs(vP)/vec3(6.095,1.3,1.22);float e=step(.985,max(min(a.x,a.y),max(min(a.y,a.z),min(a.x,a.z))));float l=exp(-(vP.x-uCut)*2.2);gl_FragColor=vec4(vec3(.10,.42,1.)*(.05+.22*f+.10*r+e*1.1+l*1.3),1.);}'}));xray.visible=false;xray.renderOrder=7;hero.add(xray);
 // ---------- parts from Blender
 const node={};parts.scene.updateMatrixWorld(true);
 for(const n of['ship','crane','trolley','spreader','truck']){const src=parts.scene.getObjectByName(n),g=new T.Group;src.traverse(o=>{if(o.isMesh){const old=o.geometry,q=new T.BufferGeometry;for(const k of['position','normal']){const a=old.attributes[k],f=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){f[i*3]=a.getX(i);f[i*3+1]=a.getY(i);f[i*3+2]=a.getZ(i)}q.setAttribute(k,new T.BufferAttribute(f,3))}q.setIndex(old.index);q.applyMatrix4(o.matrixWorld);o=new T.Mesh(q,o.material);g.add(o);o.material=M[o.material.name.replace('m_','')]||M.steel;o.castShadow=o.receiveShadow=!(o.material===M.lamp||o.material===M.tail)}});node[n]=g}
 const clone=n=>node[n].clone();
 // ---------- ship
 const SHX=-68.37,ship=new T.Group,SY=-4,SZ=27,rock=new T.Group;ship.position.set(SHX,SY,SZ);ship.add(rock);scene.add(ship);rock.add(node.ship);
 const slots=[];for(let i=0;i<plan.slots.length;i+=4)slots.push([plan.slots[i],17.2+2.62*plan.slots[i+2],-plan.slots[i+1],plan.colors[plan.slots[i+3]]]);
 const row=slots.filter(b=>Math.abs(b[0]-68.37)<.1&&Math.abs(b[2]+2.52)<.2),topY=Math.max(...row.map(b=>b[1]));
 rock.add(stack(slots.filter(b=>!(Math.abs(b[0]-68.37)<.1&&Math.abs(b[2]+2.52)<.2&&b[1]===topY))));
 const slot=V(68.37,topY,-2.52),slotW=V(SHX+68.37,SY+topY,SZ-2.52);
 {// lashing rods between bays, seen up close in the storm
  const rods=[],o=new T.Object3D;for(const x of[...new Set(slots.map(b=>b[0]))])for(const z of new Set(slots.filter(b=>b[0]===x).map(b=>b[2])))for(const s of[-1,1])rods.push([x+6.35,19.6,z,s]);const im=new T.InstancedMesh(new T.CylinderGeometry(.03,.03,5.4,5),M.steel,rods.length);rods.forEach((r,i)=>{o.position.set(r[0],r[1],r[2]);o.rotation.set(r[3]*.42,0,0);o.updateMatrix();im.setMatrixAt(i,o.matrix)});rock.add(im)}
 const mast=[];for(const[x,y,z,c]of[[-20,60,0,'#fff2d0'],[45.5,59,0,'#fff2d0'],[45.5,47.5,23,'#30ff70'],[45.5,47.5,-23,'#ff3020'],[-148,22,0,'#fff2d0'],[146,24,0,'#fff2d0']]){const q=new T.Mesh(new T.SphereGeometry(.35,10,8),glow(c,8));q.position.set(x,y,z);rock.add(q);mast.push(q)}
 // floodlight from the bridge onto our box
 const spot=new T.SpotLight('#ffd9a0',0,170,.36,.7,1.1);spot.position.set(47,49,2);spot.target.position.copy(slot).add(V(3,0,0));rock.add(spot,spot.target);
 // ---------- port
 function port(){const P=new T.Group;
  const gm=new T.MeshStandardMaterial({map:gA,normalMap:gN,roughnessMap:gM,roughness:1,normalScale:new T.Vector2(small?.45:.7,small?.45:.7)});gm.userData.r=1;gm.userData.ground=1;wetList.push(gm);gm.onBeforeCompile=s=>{s.uniforms.tN={value:noise};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vGp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGp=position.xy;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tN;varying vec2 vGp;').replace('#include <color_fragment>','float pu=smoothstep(.52,.64,texture2D(tN,vGp*.0173).r*.62+texture2D(tN,vGp*.061+.3).r*.40)*(1.-smoothstep(30.,120.,length(vViewPosition))*.85);float wr=texture2D(tN,vGp*.0061).r;diffuseColor.rgb*=(1.-pu*.45)*(.72+.5*wr);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.06*roughness+.02,pu);').replace('#include <normal_fragment_maps>','vec3 n0=normal;\n#include <normal_fragment_maps>\nvec2 fw=fwidth(vNormalMapUv);normal=normalize(mix(normal,n0,max(pu*.94,smoothstep(1.2,5.,max(fw.x,fw.y)*1024.)*.9)));').replace('#include <lights_physical_fragment>','vec3 ddn=max(abs(dFdx(normal)),abs(dFdy(normal)));roughnessFactor=min(1.,sqrt(roughnessFactor*roughnessFactor+min(dot(ddn,ddn)*.55,.22)));\n#include <lights_physical_fragment>')};
  const g=new T.PlaneGeometry(1500,420);g.attributes.uv.array.forEach((v,i,a)=>a[i]=v*(i%2?420/17:1500/17));const q=new T.Mesh(g,gm);q.rotation.x=-Math.PI/2;q.position.set(0,0,3.6-210);q.receiveShadow=true;P.add(q);
  const w=new T.Mesh(new T.PlaneGeometry(1500,9),grime(std('#6d6a63',.9),.08,.7));w.position.set(0,-4.5,3.6);P.add(w);
  const add=(sx,sy,sz,m,x,y,z)=>{const b=new T.Mesh(m===M.line?new T.PlaneGeometry(sx,sz,75,1).rotateX(-Math.PI/2):new T.BoxGeometry(sx,sy,sz,sx>100?75:1),m);b.position.set(x,y,z);b.receiveShadow=true;P.add(b);return b};
  add(1500,.35,.9,M.yl,0,.1,3.2);for(const z of[0,-30])for(const d of[-.35,.35])add(1500,.05,.09,M.dark,0,.03,z+d);
  for(const z of[-6.5,-11,-19,-23.5])add(1500,.012,.16,M.line,0,.012,z);
  const inst=(geo,m,list)=>{const im=new T.InstancedMesh(geo,m,list.length),o=new T.Object3D;list.forEach((p,i)=>{o.position.set(...p);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.castShadow=true;P.add(im)};
  const b=[],f=[],ph=[],pl=[];for(let x=-600;x<=600;x+=24){b.push([x+8,.45,2.2]);f.push([x,-1.8,4.1])}for(let x=-480;x<=480;x+=80){ph.push([x+40,16,-40]);pl.push([x+40,32,-40])}
  inst(new T.CylinderGeometry(.32,.26,.9,12),M.dark,b);inst(new T.BoxGeometry(1.2,3.6,1),M.rub,f);inst(new T.CylinderGeometry(.16,.28,32,8),M.steel,ph);const lh=new T.InstancedMesh(new T.BoxGeometry(3,.3,1),lampM,pl.length),o=new T.Object3D;pl.forEach((p,i)=>{o.position.set(...p);o.updateMatrix();lh.setMatrixAt(i,o.matrix)});P.add(lh);
  const y=[],cols=plan.colors;for(let bx=-6;bx<=6;bx++)for(let rz=0;rz<14;rz++){if(bx%3===0&&rz>6)continue;const h=1+Math.floor(rnd()*rnd()*2.2+rnd()*3);for(let k=0;k<h;k++)y.push([bx*13.4+(bx<0?-4:4)+(rnd()-.5)*.1,k*2.62,-56-rz*2.75-(rz>6?9:0),cols[Math.floor(rnd()*cols.length)]])}
  for(let bx=-26;bx<=26;bx++){if(Math.abs(bx)<=6)continue;for(let rz=0;rz<6;rz++){const h=2+Math.floor(rnd()*3.4);for(let k=0;k<h;k++)y.push([bx*13.4,k*2.62,-58-rz*2.75,cols[Math.floor(rnd()*cols.length)]])}}
  fuse(P);P.add(stack(y));return P}
 const lampM=glow('#ffd9a0',1);
 const portA=port();scene.add(portA);portA.add(node.crane);const crane2=[[-84,1],[92,1],[178,1],[-190,1]].map(([x])=>{const g=clone('crane'),t=clone('trolley');g.position.x=x;t.position.set(x,0,10+rnd()*26);portA.add(g,t);return g});
 const trolley=node.trolley,spreader=new T.Group;{const b=(sx,sy,sz,x,y,z,m=M.yl)=>{const q=new T.Mesh(new T.BoxGeometry(sx,sy,sz),m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;spreader.add(q)};
  for(const s of[-1,1]){b(11.6,.34,.26,0,.30,s*.52);b(.34,.40,2.44,s*5.92,.24,0);b(.30,.34,1.9,s*3.1,.32,0);b(.26,.5,2.0,s*1.45,.55,0);for(const z of[-1,1]){b(.42,.62,.10,s*5.92,-.02,z*1.27);b(.22,.30,.22,s*5.92,.06,z*1.10,M.dark);b(.10,.16,.10,s*5.92,-.10,z*1.10,M.steel)}}
  b(3.6,.5,1.5,0,.72,0);b(4.9,.30,.34,0,1.12,-.95);b(4.9,.30,.34,0,1.12,.95);b(1.3,.6,.9,-.2,1.22,0,M.dark);b(.8,.35,.6,4.4,.55,0,M.dark);
  for(const x of[-2.4,2.4])for(const z of[-1,1]){const q=new T.Mesh(new T.CylinderGeometry(.3,.3,.14,24),M.dark);q.rotation.x=Math.PI/2;q.position.set(x,1.42,z);q.castShadow=true;spreader.add(q)}}portA.add(trolley,spreader);
 const cab=[];for(const a of[-2.4,2.4])for(const b of[-1,1]){const c=new T.Mesh(new T.BoxGeometry(.07,1,.07),M.dark);c.userData={a,b};portA.add(c);cab.push(c)}
 const truck=node.truck;truck.position.set(.2,0,-15);portA.add(truck);{const lt=[[34,-21],[62,-15],[-70,-21]];const l2=lt.map(([x,z],i)=>{const t=clone('truck');t.position.set(x,0,z);portA.add(t);return[x-.2,1.4,z,['#27465a','#24483f','#949b9b'][i]]});portA.add(stack(l2))}
 // people, for scale
 let man;{const vest=std('#ff7a12',.8),navy=std('#1b2733',.85),skin=std('#8a5a3c',.7),hat=std('#f5f2e6',.35),refl=std('#f3f1df',.3);
  man=(par,x,z,r,arm,home)=>{const g=new T.Group,a=(geo,m,px,py,pz,rx=0,rz=0)=>{const q=new T.Mesh(geo,m);q.position.set(px,py,pz);q.rotation.set(rx,0,rz);q.castShadow=true;g.add(q)};
   for(const s of[-1,1]){a(new T.CapsuleGeometry(.085,.62,4,10),navy,s*.10,.46,s*.05,s*.09);a(new T.BoxGeometry(.11,.09,.27),M.dark,s*.10,.045,s*.05+.05);a(new T.CapsuleGeometry(.055,.5,4,8),vest,s*.27,arm&&s>0?1.52:1.14,arm&&s>0?.12:0,0,arm&&s>0?-2.4:s*.13)}
   const tor=new T.CapsuleGeometry(.185,.38,6,14);tor.scale(1,1,.7);a(tor,vest,0,1.16,0);const rf=new T.CylinderGeometry(.192,.192,.05,16,1,true);rf.scale(1,1,.72);a(rf,refl,0,1.02,0);a(rf,refl,0,1.2,0);a(new T.SphereGeometry(.105,14,12),skin,0,1.60,0);const h=new T.SphereGeometry(.135,16,10,0,6.3,0,1.6);a(h,hat,0,1.625,0);g.position.set(x,0,z);g.rotation.y=r;fuse(g);par.add(g);if(home){const kn=std('#7a3f52',.95),hr=std('#2a1a12',.9);g.traverse(o=>{if(o.isMesh){if(o.material===vest)o.material=kn;if(o.material===hat)o.material=hr;if(o.material===refl)o.visible=false}})}return g};
  man(portA,17,-10.2,-1.9,1);man(portA,18.6,-9.4,-2.4,0);man(portA,40,-5,1,0);man(portA,-26,-4.5,1.2,0)}
 const portB=new T.Group;for(const c of portA.children)if(c.isMesh||c.isInstancedMesh)portB.add(c.clone());for(const x of[-150,-60,30,120]){const g=clone('crane');g.position.x=x;portB.add(g)}scene.add(portB);
 const X={M,std,grime,glow,C,V,small,stack,clone,man,fuse,port,hero,my,noise,gA,gN,cA,bN,bA,LX,LY,LZ,rnd,ss,mix,cl,plan,boxAt,flaps,doors,panG,chrome,brass,calm,dark:0,B:null,cut:v=>{uCut.value=v},seal:v=>{sealM.visible=v>.01;sealM.position.y=-.2+(1-v)*.4},straps:v=>{strapsG.visible=v},lamp:(x,y,z,i)=>{lamp.position.set(x,y,z);lamp.intensity=i}};
 scene.add(hero);
 // ---------- sea
 let seaMesh;
 {const g=new T.BufferGeometry,p=[],ix=[],NR=small?96:150,NA=small?128:220;for(let r=0;r<=NR;r++){const d=r===0?0:1.2*Math.pow(6500/1.2,(r-1)/(NR-1));for(let a=0;a<NA;a++){const t=a/NA*Math.PI*2;p.push(Math.cos(t)*d,0,Math.sin(t)*d)}}for(let r=0;r<NR;r++)for(let a=0;a<NA;a++){const i=r*NA+a,j=r*NA+(a+1)%NA;ix.push(i,j,i+NA,j,j+NA,i+NA)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
  const m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:S.seaV,fragmentShader:S.seaF,uniforms:{...U,...W}}));m.frustumCulled=false;m.renderOrder=2;scene.add(m);seaMesh=m}
 // ---------- rain and spray
 const rain=(()=>{const n=small?2600:6500,g=new T.InstancedBufferGeometry,q=new T.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);const a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=rnd();g.setAttribute('aS',new T.InstancedBufferAttribute(a,4));g.instanceCount=n;const m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:S.rainV,fragmentShader:S.rainF,transparent:true,depthWrite:false,uniforms:{uT:U.uT,uRain:{value:0},uWind:{value:V(-13,0,3)},cRain:{value:C('#9fb4c4')}}}));m.frustumCulled=false;m.renderOrder=9;scene.add(m);return m})();
 const spray=(()=>{const n=small?700:1900,g=new T.BufferGeometry,a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=rnd();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aS',new T.BufferAttribute(a,4));const m=new T.Points(g,new T.ShaderMaterial({vertexShader:S.sprayV,fragmentShader:S.sprayF,transparent:true,depthWrite:false,uniforms:{tN:U.tN,uT:U.uT,uOn:{value:0},uPx:{value:900},uBow:{value:V(SHX+147,-1,SZ)},cSpray:{value:C('#c6d3da')}}}));m.frustumCulled=false;m.renderOrder=8;scene.add(m);return m})();
 // ---------- lightning
 const bolt=new T.Mesh(new T.BufferGeometry,new T.MeshBasicMaterial({color:C('#cfe0ff').multiplyScalar(26),side:T.DoubleSide,fog:false,transparent:true,depthWrite:false}));bolt.frustumCulled=false;bolt.visible=false;bolt.renderOrder=6;scene.add(bolt);let fl=0,nextFl=3;
 function strike(ndc){const d=V(ndc?ndc.x:Math.random()*1.4-.7,.2,.5).unproject(cam).sub(cam.position).setY(0).normalize(),o=cam.position.clone().addScaledVector(d,1300),side=V(-d.z,0,d.x),p=[];
  const br=(x,y,to,w,dep)=>{while(y>to){const nx=x+(Math.random()-.5)*70,ny=y-18-Math.random()*36;for(const[a,b,c]of[[x-w,y,0],[x+w,y,0],[nx+w,ny,0],[x-w,y,0],[nx+w,ny,0],[nx-w,ny,0]])p.push(o.x+side.x*a,b,o.z+side.z*a);if(dep<2&&Math.random()<.2)br(nx,ny,ny-90-Math.random()*190,w*.5,dep+1);x=nx;y=ny;w*=.985}};
  br(0,620,-6,1.9,0);bolt.geometry.dispose();bolt.geometry=new T.BufferGeometry;bolt.geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));U.uFlashDir.value.copy(d).setY(.28).normalize();flash.position.copy(hero.position).addScaledVector(d,200).add(V(0,120,0));flash.target=hero;fl=1;thunder()}
 // ---------- weather and light along the journey
 const E=[ // t, sun az, elev, zenith, horizon, sun colour, cloud colour, cloud, star, fog, sea deep, amp, storm, light, lightK, env, exposure
  [0,   152,15,'#4c86bd','#ffd3a6','#ff9d50','#fff0dc',.36,0,.0008,'#0f434d',.22,0,'#ffc48a',7.1,.8,1.22],
  [3.4, 152,15,'#467db3','#ffc793','#ff9446','#ffe6c8',.38,0,.0008,'#0e3f4a',.26,0,'#ffbb7c',6.9,.8,1.22],
  [5.0, 140,6,'#33588a','#f7a878','#ff7a34','#f8c0a0',.46,.04,.0007,'#0c3745',.8,.05,'#ff9a58',6.1,.8,1.22],
  [5.7, 132,0,'#1b2b45','#8a6c74','#c0542f','#7f7480',.74,.1,.0012,'#08252f',4.5,.5,'#a78f9a',1.7,1.3,1.5],
  [6.3, 122,-9,'#142230','#40535f','#101820','#7690a0',1,0,.0023,'#0a2a32',13.5,1,'#9db8cc',1.9,1.9,1.75],
  [8.1, 122,-9,'#142230','#40535f','#101820','#7690a0',1,0,.0023,'#0a2a32',12.5,1,'#9db8cc',1.9,1.9,1.75],
  [8.7, -8,4,'#3f7ab8','#f2b98a','#ffa65a','#ffeed2',.40,0,.0008,'#14566a',1.0,0,'#ffc48c',5.7,.8,1.22],
  [10,  -8,9,'#3f80c4','#efc199','#ffb870','#fff3e2',.38,0,.0007,'#186078',.5,0,'#ffd2a0',6.7,1.1,1.32]];
 const eA=C(0),eB=C(0);const pair=t=>{const E=now.E;let i=0;while(i<E.length-2&&t>E[i+1][0])i++;return[E[i],E[i+1],ss(E[i][0],E[i+1][0],t)]};
 let now={};function weather(t,set){now={E:set.E};const[a,b,k]=pair(t),n=i=>mix(a[i],b[i],k),c=(i,o)=>o.copy(eA.set(a[i])).lerp(eB.set(b[i]),k);const az=(t>8.3&&t<10.4?-8:n(1))*Math.PI/180,el=n(2)*Math.PI/180;
  U.uSun.value.set(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el));c(3,U.cZen.value);c(4,U.cHor.value);c(5,U.cSun.value);c(6,U.cCloud.value);U.uCloud.value=n(7);U.uStar.value=n(8);W.uFog.value=n(9);c(10,W.cDeep.value);W.uAmp.value=n(11);W.uStorm.value=n(12);
  c(13,sun.color);now={E:set.E,lk:n(14),env:n(15),ex:n(16),storm:n(12)};const sg=mix(1.9,1,cl(n(12)*1.6));for(const k of['cZen','cHor','cCloud'])U[k].value.multiplyScalar(sg);W.cFog.value.copy(U.cHor.value).lerp(U.cZen.value,.15);scene.fog.color.copy(W.cFog.value).multiplyScalar(.92);scene.fog.density=n(9)*.95;cLow.value.copy(W.cDeep.value).lerp(U.cHor.value,.22)}
 // ---------- what the box, crane and ship do
 const B=V(0,0,0);X.B=B;const Bq=new T.Quaternion,up=36;let KY=46,TZ=-15;
 function action(t,time){
  const flow=t<4.62?0:Math.pow(t-4.62,2.15)*620;portA.position.x=-flow;portA.visible=flow<4200;if(portA.visible)drift=0;W.uFlow.value=flow+drift;W.uWake.value=ss(4.7,5.3,t)*(1-.65*ss(9.5,10,t));
  portB.visible=t>8.6;portB.position.x=mix(1500,430,ss(8.7,10.1,t));portB.position.z=-2;
  const s=now.storm,sea=ss(4.7,5.4,t)*(calm?0:1);rock.rotation.set((Math.sin(time*.52)*.052+Math.sin(time*.31+1)*.022)*(s+.05)*sea,0,(Math.sin(time*.63+.6)*.030+Math.sin(time*.37)*.012)*(s+.05)*sea);rock.position.y=(Math.sin(time*.63-.7)*2.2*s+.15*Math.sin(time*.5))*sea;ship.updateMatrixWorld(true);
  // crane
  const lift=ss(2.15,3.35,t),over=ss(3.15,4.05,t),down=ss(3.85,4.5,t),away=ss(4.52,4.85,t);let y=mix(1.4,up,lift);y=mix(y,slotW.y,down);const z=mix(-15,slotW.z,over);
  const sp=t<2.05?mix(33,1.4+LY,ss(1.0,2.0,t)):mix(y+LY,42,away);TZ=z;KY=sp;const sway=(1-down)*lift*Math.sin(time*.9)*.12;
  trolley.position.set(0,0,z);spreader.position.set(0,sp+.02,z+sway);for(const c of cab){const h=46-sp-1.5;c.scale.y=h;c.position.set(c.userData.a,sp+1.5+h/2,z+c.userData.b+sway/2)}
  if(t<4.5){hero.position.set(0,y+LY/2,z+sway);hero.quaternion.identity()}else{hero.position.copy(slot).add(V(0,LY/2,0)).applyMatrix4(rock.matrixWorld);hero.quaternion.setFromRotationMatrix(rock.matrixWorld)}doors(0);sealM.visible=true;sealM.position.y=-.2;strapsG.visible=true;flaps(0);boxAt();lamp.position.set(3.2,.95,.2).applyQuaternion(hero.quaternion).add(hero.position);
  B.copy(hero.position);Bq.copy(hero.quaternion)}
 // ---------- camera: t, follow box, x,y,z, look follow, lx,ly,lz, view height deg, phone pull back, subject shift
 const K=[
  [0,   1,-7.45,.05,.42, 1,-5.6,.01,.42, 38,1,0],
  [.3,  1,-10.6,-1.35,9.2, 1,-1.6,.5,0, 38,1.75,1],
  [.75, 1,-8.4,-.7,11.0, 1,-.4,.6,0, 38,1.6,1],
  [1.45,1,-10.4,1.2,12.5, 1,0,3.6,0, 42,1.30,1],
  [2.1, 1,-9.4,3.6,7.0, 1,-.4,.7,0, 44,1.6,1],
  [2.45,1,-13.2,6.3,5.6, 1,.4,-.6,0, 42,1.0,1],
  [2.8,1,-9.6,5.2,6.4, 1,.6,-1.2,0, 48,1.3,1],
  [3.35,1,-9.4,6.6,5.2, 1,1.6,-3.2,-.6, 50,1.25,1],
  [3.95,1,-14,8.6,-2.0, 1,2.5,-5.6,1.2, 48,1.20,1],
  [4.5, 1,-15,7.2,-7.5, 1,1.5,-.6,.4, 44,1.25,1],
  [5.15,0,58,46,168, 0,-34,10,24, 40,1.55,.8],
  [5.75,0,186,19,118, 0,22,16,27, 38,1.5,.8],
  [6.35,0,172,7,66, 0,58,13,27, 40,1.35,.8],
  [6.95,0,118,15,50, 0,40,19,26, 46,1.2,.9],
  [7.4,.7,30,24,15, 1,-3,0,0, 46,1.1,.9],
  [7.82,1,7.2,8.2,5.0, 1,1,0,0, 46,1.0,.6],
  [8.12,1,4.5,.55,.25, 1,-2,-.1,0, 56,1.0,.45],
  [8.75,1,3.3,.30,-.1, 1,-3,-.25,0, 54,1.0,.45],
  [8.98,1,4.4,1.3,-.2, 1,-2.4,-.2,0, 56,1.0,.4],
  [9.35, 1,-13,15,14, 1,14,0,-1, 50,1.05,.8],
  [9.7, 1,-15,16,9, 1,60,-2,-6, 50,1.03,.8],
  [10,  1,-17,13,6, 1,74,-4,-9, 50,1.0,.8],
  [10.18,1,-15,11,4, 1,50,-4,-6, 50,1.0,.6],
  [10.4,1,-1.3,2.35,.1, 1,.4,1.2,0, 44,1,0]];
 // smooth, no overshoot
 const curve=(K,i)=>{const n=K.length,m=new Array(n).fill(0),d=[];for(let k=0;k<n-1;k++)d.push((K[k+1][i]-K[k][i])/(K[k+1][0]-K[k][0]));for(let k=1;k<n-1;k++)m[k]=d[k-1]*d[k]<=0?0:2/(1/d[k-1]+1/d[k]);return(t,j)=>{const h=K[j+1][0]-K[j][0],s=cl((t-K[j][0])/h),a=s*s*s,b=s*s;return(2*a-3*b+1)*K[j][i]+(a-2*b+s)*h*m[j]+(-2*a+3*b)*K[j+1][i]+(a-b)*h*m[j+1]}};
 const PL=places(X),port1={g:null,a:0,b:10.4,E,K,sea:1,sh:null},SETS=[PL.pack,port1,PL.scan,PL.rail,PL.ware,PL.home];for(const s of SETS){s.cv=[...Array(12).keys()].map(i=>i?curve(s.K,i):0);if(s.g){s.g.visible=false;scene.add(s.g)}}
 const setAt=t=>SETS.find(s=>t<s.b)||SETS.at(-1);let cur=null;
 const tmp2=V(0,0,0),tmp3=V(0,0,0),tmp4=V(0,0,0);const look={x:0,y:0,tx:0,ty:0,dx:0,dy:0,drag:false},P=V(0,0,0),L=V(0,0,0),tmp=V(0,0,0);let VW=1,VH=1;
 function camera(t,time){const K=cur.K,cv=cur.cv,sea=cur===port1;let j=0;while(j<K.length-2&&t>K[j+1][0])j++;const g=i=>cv[i](t,j),tall=VW<VH,wf=g(1),wl=g(5),pull=tall?g(10):1,inn=ss(7.95,8.12,t)*(1-ss(8.92,9.05,t));
  P.set(g(2),g(3),g(4));L.set(g(6),g(7),g(8));
  // while inside, the view is fixed to the box, so the sway of the ship is felt
  if(inn>0){tmp.copy(P).applyQuaternion(Bq);P.lerp(tmp,inn);tmp.copy(L).applyQuaternion(Bq);L.lerp(tmp,inn)}
  P.addScaledVector(B,wf);L.addScaledVector(B,wl);P.sub(L).multiplyScalar(pull);
  const sph=new T.Spherical().setFromVector3(P),am=1-inn*.55;sph.theta+=look.x*am;sph.phi=cl(sph.phi+look.y*am,.12,Math.max(1.6,sph.phi));P.setFromSpherical(sph).add(L);
  const st=now.storm*(1-inn);if(!calm&&st>0){P.y+=Math.sin(time*.7)*1.1*st;P.x+=Math.sin(time*.43)*.8*st}
  if(!sea)P.y=Math.max(P.y,.3);else if(inn<.5&&!(t>7.9&&t<9.1))P.y=Math.max(P.y,t<4.7?.7:-4+W.uAmp.value*.62+1.2);
  cam.position.copy(P);cam.up.set(0,1,0);if(inn>0)cam.up.lerp(V(0,1,0).applyQuaternion(Bq),inn*.35).normalize();cam.lookAt(L);
  let fv=g(9);if(tall)fv=cl(fv*1.42,30,74);cam.fov=fv;cam.near=cl(cam.position.distanceTo(L)*.06,.1,1.1);cam.aspect=VW/VH;const sh=g(11);const ox=tall?0:-VW*.17*sh*cl((VW/VH-.9)/.6),oy=tall?VH*.13*sh:0;cam.setViewOffset(VW,VH,ox,oy,VW,VH);cam.updateProjectionMatrix();cam.updateMatrixWorld()}
 // ---------- picture: glow, film colour, water on the lens
 const hf={type:T.HalfFloatType,depthBuffer:false};let main,lv=[];const fs=new T.Mesh(new T.PlaneGeometry(2,2)),fsc=new T.Scene,fc=new T.OrthographicCamera(-1,1,1,-1,0,1);fs.frustumCulled=false;fsc.add(fs);
 const sm=(f,u)=>new T.ShaderMaterial({vertexShader:S.fsV,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false}),dn=sm(S.downF,{tA:{value:null},uTx:{value:new T.Vector2},uFirst:{value:0}}),ub=sm(S.upF,{tA:{value:null},tB:{value:null},uTx:{value:new T.Vector2}}),fin=sm(S.outF,{tA:{value:null},tB:{value:null},tN:U.tN,uT:U.uT,uDrop:{value:0},uExp:{value:1},uFade:{value:0},uAspect:{value:1},uBloom:{value:.55},uGrain:{value:small?.009:.022}});
 let dpr=Math.min(devicePixelRatio||1,small?1.35:1.6);
 function size(){VW=canvas.clientWidth;VH=canvas.clientHeight;R.setPixelRatio(dpr);R.setSize(VW,VH,false);const w=Math.max(2,Math.floor(VW*dpr)),h=Math.max(2,Math.floor(VH*dpr));main?.dispose();lv.forEach(l=>{l.a.dispose();l.b.dispose()});main=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:4});lv=[];for(let i=1;i<=(small?4:5);i++){const a=Math.max(2,w>>i),b=Math.max(2,h>>i);lv.push({w:a,h:b,a:new T.WebGLRenderTarget(a,b,hf),b:new T.WebGLRenderTarget(a,b,hf)})}fin.uniforms.uAspect.value=w/h;spray.material.uniforms.uPx.value=h*1.1;dirty=true}
 const pass=(m,rt)=>{fs.material=m;R.setRenderTarget(rt);R.render(fsc,fc)};
 function draw(){R.info.reset();R.setRenderTarget(main);R.clear();R.render(scene,cam);let src=main.texture,w=main.width,h=main.height;lv.forEach((l,i)=>{dn.uniforms.tA.value=src;dn.uniforms.uTx.value.set(1/w,1/h);dn.uniforms.uFirst.value=i?0:1;pass(dn,l.a);src=l.a.texture;w=l.w;h=l.h});
  let up=lv.at(-1).a.texture;for(let i=lv.length-2;i>=0;i--){ub.uniforms.tA.value=up;ub.uniforms.tB.value=lv[i].a.texture;ub.uniforms.uTx.value.set(1/lv[i+1].w,1/lv[i+1].h);pass(ub,lv[i].b);up=lv[i].b.texture}
  fin.uniforms.tA.value=main.texture;fin.uniforms.tB.value=up;pass(fin,null)}
 // ---------- captions and labels
 const caps=[...document.querySelectorAll('.cap')].map(e=>({e,a:+e.dataset.a,b:+e.dataset.b})),tags=[...document.querySelectorAll('.tag')].map(e=>({e,a:+e.dataset.a,b:+e.dataset.b,on:e.dataset.on})),bars=[...document.querySelectorAll('#line button')];
 const anchors={spreader:()=>tmp.set(-3.5,KY+1.1,TZ).setX(tmp.x+portA.position.x),slot:()=>tmp.copy(slotW).add(V(-6,LY,0)),bridge:()=>tmp.set(45.5,44,0).applyMatrix4(rock.matrixWorld),rods:()=>tmp.set(75,20,20).applyMatrix4(rock.matrixWorld),ours:()=>tmp.copy(B).add(V(0,1.3,0)),carton:()=>tmp.copy(my.position).add(V(0,.3,0)),ours2:()=>tmp.copy(my.position).add(V(.2,.32,-.2)),light:()=>tmp.set(19,5.1,-17.9),engine:()=>tmp.set(88,4.4,0),reader:()=>tmp.set(-12,1.95,-.275)};
 const spots=JSON.parse($('#where').dataset.at),wh=$('#where');let wi=-1;function where(t){let i=0;while(i<spots.length-1&&t>=spots[i+1][0])i++;if(i!==wi){wi=i;wh.textContent=spots[i][1]}}
 function words(t){for(const c of caps){const o=ss(c.a,c.a+.16,t)*(c.b>=END?1:1-ss(c.b-.14,c.b,t));c.e.style.opacity=c.a<=START?1-ss(c.b-.14,c.b,t):o;c.e.style.transform=`translateY(${(1-(c.a<=START?1:o))*26*(t<(c.a+c.b)/2?1:-1)}px)`;c.e.classList.toggle('on',(c.a<=START?1-ss(c.b-.14,c.b,t):o)>.4)}
  for(const g of tags){let o=ss(g.a,g.a+.1,t)*(1-ss(g.b-.1,g.b,t));if(o>0){anchors[g.on]().project(cam);if(tmp.z>1||Math.abs(tmp.x)>.96||Math.abs(tmp.y)>.9||tmp.y<(VW<VH?-.12:-.55))o=0;else g.e.style.transform=`translate(${((tmp.x*.5+.5)*VW).toFixed(1)}px,${((-tmp.y*.5+.5)*VH).toFixed(1)}px)`}g.e.style.opacity=o;g.e.classList.toggle('left',tmp.x>.35)}
  where(t);bars.forEach((b,i)=>{const a=+b.dataset.t,z=+(bars[i+1]?.dataset.t??END);b.style.setProperty('--p',cl((t-a)/(z-a)));b.setAttribute('aria-current',t>=a&&t<z||(t>=END&&i===bars.length-1)?'step':'false')})}
 // ---------- scroll, touch, sound
 const track=$('#journey'),stage=$('#stage');let target=0,t=0,last=performance.now(),clock=0,drift=0,dirty=true,ready=false,seenLock=false;
 const top=()=>track.getBoundingClientRect().top+scrollY,span=()=>track.offsetHeight-stage.offsetHeight;
 const read=()=>{target=cl(-track.getBoundingClientRect().top/span())*(END-START)+START};
 const go=v=>{const far=Math.abs(v-t)>2.4;if(far)hopping=true;scrollTo({top:top()+span()*(v-START)/(END-START),behavior:calm||far?'instant':'smooth'})};
 document.querySelectorAll('[data-ride]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();go(+a.dataset.ride)}));
 bars.forEach(b=>b.onclick=()=>go(+b.dataset.go));
 let px=0,py=0,moved=0;
 stage.addEventListener('pointerdown',e=>{if(e.target.closest('a,button,details'))return;look.drag=true;look.sure=e.pointerType==='mouse';px=e.clientX;py=e.clientY;moved=0});
 addEventListener('pointermove',e=>{if(look.drag){const dx=e.clientX-px,dy=e.clientY-py;if(!look.sure){if(Math.abs(dy)>10&&Math.abs(dy)>=Math.abs(dx)){look.drag=false;return}if(Math.abs(dx)<16||Math.abs(dx)<Math.abs(dy)*1.5)return;look.sure=true;px=e.clientX;py=e.clientY;moved=99;return}px=e.clientX;py=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);look.dx=cl(look.dx-dx/VW*2.6,-1.5,1.5);if(e.pointerType==='mouse')look.dy=cl(look.dy-dy/VH*1.4,-.7,.5)}else if(e.pointerType==='mouse'){look.tx=-(e.clientX/innerWidth-.5)*.16;look.ty=-(e.clientY/innerHeight-.5)*.07}});
 const drop=e=>{if(look.drag&&e.type==='pointerup'&&moved<9&&now.storm>.5&&!(t>8.05&&t<9))strike({x:e.clientX/innerWidth*2-1});look.drag=false};addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
 let ac,out,lpf,hum,son=false;const snd=$('#snd');
 function buf(sec,k){const b=ac.createBuffer(1,ac.sampleRate*sec,ac.sampleRate),c=b.getChannelData(0);let q=0;for(let i=0;i<c.length;i++){q=q*k+(Math.random()*2-1)*(1-k);c[i]=q*3.2}return b}
 snd.onclick=()=>{son=!son;snd.textContent=son?'Sound on':'Sound off';snd.setAttribute('aria-pressed',son);if(!ac){ac=new AudioContext;out=ac.createGain();out.gain.value=0;lpf=ac.createBiquadFilter();const n=ac.createBufferSource();n.buffer=buf(7,.9);n.loop=true;n.connect(lpf).connect(out).connect(ac.destination);n.start();hum=ac.createGain();hum.gain.value=0;for(const f of[41,62,83]){const o=ac.createOscillator();o.type='triangle';o.frequency.value=f;o.connect(hum);o.start()}hum.connect(ac.destination)}son?ac.resume():ac.suspend()};
 const hit=(f,len,vol,k=.97)=>{if(!son)return;const n=ac.createBufferSource(),g=ac.createGain(),l=ac.createBiquadFilter();n.buffer=buf(len,k);l.frequency.value=f;g.gain.setValueAtTime(0,ac.currentTime);g.gain.linearRampToValueAtTime(vol,ac.currentTime+.03);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+len);n.connect(l).connect(g).connect(ac.destination);n.start()};
 const thunder=()=>setTimeout(()=>hit(t>8.05&&t<9?110:260,4.5,1.6,.985),350);
 // ---------- each frame
 const wetOf=t=>ss(5.9,6.4,t)*(1-ss(8.8,9.2,t));
 let hop=0,hopping=false;function state(tt,time,dt){U.uT.value=time;const s=setAt(tt),sea=s===port1;if(s!==cur){doors(0);flaps(0);X.seal(1);X.straps(true);if(cur?.g)cur.g.visible=false;cur=s;if(s.g)s.g.visible=true;ship.visible=sea;seaMesh.visible=!!s.sea;if(!sea)portA.visible=portB.visible=false;inside.rotation.y=s.rot?Math.PI:0;shell.visible=s!==PL.scan;hero.visible=s!==PL.home;uCut.value=99;W.uFlow.value=sea?W.uFlow.value:0;W.uWake.value=0}
  weather(tt,s);X.dark=0;if(sea)action(tt,time);else{s.act(tt,time,dt);Bq.copy(hero.quaternion)}camera(tt,time);xray.visible=s===PL.scan&&uCut.value<LX/2;inM.emissiveIntensity=xray.visible?.28:0;inM.color.set(xray.visible?'#7da6dc':'#ffffff');my.children.forEach(o=>{if(o.isMesh&&!Array.isArray(o.material)){o.material.depthTest=!xray.visible;o.renderOrder=xray.visible?8:0}});
  const inn=ss(8.0,8.10,tt)*(1-ss(8.92,9.02,tt)),st=now.storm;
  if(dt){fl=Math.max(0,fl-dt*1.9);if(sea&&st>.8&&time>nextFl){nextFl=time+4+Math.random()*6;if(fl===0&&!calm)strike()}}
  const f=fl>0?fl*(.55+.45*Math.sin(fl*46)):0;U.uFlash.value=st>.3&&!calm?Math.max(0,f)*.55:0;flash.intensity=U.uFlash.value*8*(1-inn);bolt.visible=sea&&U.uFlash.value>.14&&inn<.5;
  // sun and its shadow follow the action
  const d=U.uSun.value,near=!sea||tt<4.7||(tt>7.6&&tt<9.35),r=s.sh?s.sh[0]:near?34:(tt<5?90:170);sun.target.position.copy(near?B:tmp.set(-20,8,20));{const z=tmp2.copy(d.y>.03?d:tmp2.set(d.x,.45,d.z)).normalize(),rx=tmp3.set(z.z,0,-z.x).normalize(),uy=tmp4.crossVectors(z,rx),q=2*r/sun.shadow.mapSize.x,p=sun.target.position,a=p.dot(rx),b=p.dot(uy),c=p.dot(z);p.set(0,0,0).addScaledVector(rx,Math.round(a/q)*q).addScaledVector(uy,Math.round(b/q)*q).addScaledVector(z,Math.round(c))}sun.position.copy(sun.target.position).addScaledVector(d.y>.03?d:tmp.set(d.x,.45,d.z).normalize(),320);sun.intensity=now.lk*(1-inn);const sc=sun.shadow.camera;if(sc.right!==r||sc.near!==(s.sh?320-s.sh[1]:tt<4.7?(tt>3.1?309:292):120)){sc.left=sc.bottom=-r;sc.right=sc.top=r;sc.near=s.sh?320-s.sh[1]:tt<4.7?(tt>3.1?309:292):120;sc.far=700;sc.updateProjectionMatrix()}
  sun.target.updateMatrixWorld();scene.environmentIntensity=now.env*(1-inn*.96);if(sea)lamp.intensity=inn*(8+(calm?0:Math.sin(time*.63)*.7));inside.visible=sea?tt>7.3&&tt<9.3:s===PL.scan?xray.visible:s!==PL.rail;my.visible=s===PL.home||inside.visible;
  const night=1-ss(-3,6,Math.asin(cl(d.y,-1,1))*57.3);M.gls.emissiveIntensity=night*1.5*(1-inn);lampM.color.set('#ffd9a0').multiplyScalar(.7+5*Math.max(night,ss(9,8,Math.asin(d.y)*57.3)*.6));spot.intensity=night*120*(1-inn);W.uLamp.value.set('#ffb765').multiplyScalar(night);for(const m of mast)m.visible=night>.25;
  const w=wetOf(tt);for(const m of wetList){const q=m.userData.r;m.roughness=q*(1-(m.userData.ground?.25:.45)*w)}
  rain.material.uniforms.uRain.value=ss(5.85,6.5,tt)*(1-inn)*(tt>8.5?0:1);rain.visible=sea&&rain.material.uniforms.uRain.value>.01;rain.material.uniforms.cRain.value.copy(U.cHor.value).lerp(C('#c8d8e6'),.35).multiplyScalar(1.3+U.uFlash.value*3);
  spray.material.uniforms.uOn.value=ss(5.8,6.4,tt)*(tt<8.1?1:0);spray.visible=sea&&spray.material.uniforms.uOn.value>.01;spray.material.uniforms.uBow.value.y=-3+rock.position.y;spray.material.uniforms.cSpray.value.copy(U.cHor.value).multiplyScalar(1.5).add(C('#aab8c4').multiplyScalar(.25+U.uFlash.value));
  fin.uniforms.uDrop.value=calm||!sea?0:rain.material.uniforms.uRain.value*(1-ss(7.6,8,tt));fin.uniforms.uExp.value=now.ex*mix(1,1.05,inn);fin.uniforms.uFade.value=Math.max(ss(7.96,8.06,tt)*(1-ss(8.06,8.17,tt)),ss(8.90,8.98,tt)*(1-ss(8.98,9.08,tt)),1-cl(Math.abs(tt-10.4)/.06),X.dark,hop)*.96;
  hero.children.forEach(o=>{if(o!==inside&&o!==xray&&o!==sealM)o.visible=inn<.9});
  if(son&&ac){const T0=ac.currentTime,q=(p,v,k=.4)=>p.setTargetAtTime(v,T0,k);const z=s.snd;q(out.gain,z?z[0]:mix(mix(.05,.42,st),.16,inn));q(lpf.frequency,z?z[1]:mix(mix(480,1500,st),190,inn));q(hum.gain,z?z[2]:.02+.05*ss(4.7,5.4,tt)+.03*inn)}
  light(s,tt)}
 let ft=16,cnt=0;
 function loop(n){requestAnimationFrame(loop);const dt=Math.min(.05,(n-last)/1000);const raw=n-last;last=n;if(!ready||document.hidden)return;const b=track.getBoundingClientRect();if(b.bottom<0||b.top>innerHeight)return;
  // slow device: lower the resolution, always just before drawing so no empty frame is seen
  if(raw<200){ft+=(raw-ft)*.05;if(++cnt>110&&ft>23&&dpr>.72){cnt=0;ft=17;dpr=Math.max(.7,dpr*.85);size()}}
  read();  const d=target-t;if(Math.abs(d)>9)hopping=true;if(hopping){hop=Math.min(1,hop+dt*4);if(hop>=1){t=target;hopping=false}}else{hop=Math.max(0,hop-dt*2.5);t+=calm?d:cl(d*(1-Math.exp(-dt*6)),-dt*4.5,dt*4.5)}if(Math.abs(d)<.0004)t=target;clock+=dt*(calm?.25:1);if(!portA.visible)drift+=dt*9*(calm?.2:1);
  const k=1-Math.exp(-dt*6);if(!look.drag){look.dx*=1-dt*(t<9.2?.55:.8);look.dy*=1-dt*.55}look.x+=(look.tx+look.dx-look.x)*k;look.y+=(look.ty+look.dy-look.y)*k;
  if(t>2.02&&!seenLock){seenLock=true;hit(420,.5,1.1,.8)}if(t<1.9)seenLock=false;
  state(t,clock,dt);words(t);draw();}
 addEventListener('resize',()=>{if(touch&&canvas.clientWidth===VW&&Math.abs(canvas.clientHeight-VH)<2)return;size();read()});
 size();read();t=target;
 window.__live={set(tt,time=8,lx=0,ly=0,flashOn=0){ready=false;look.x=lx;look.y=ly;fl=0;hop=0;if(!portA.visible)drift=0;state(tt,time,0);if(flashOn){Math.random=(()=>{let s=5;return()=>(s=(s*16807)%2147483647)/2147483647})();strike({x:.35});fl=.98;state(tt,time,0)}state(tt,time,0);words(tt);draw();const i=R.info.render;return{calls:i.calls,tri:i.triangles,dpr}},size,info:()=>({ft,dpr,t,target,look:look.x,hop}),programs:()=>R.info.programs.length};
 if(Q.has('hold')){(root.classList.add('ready'),$('#load')?.classList.add('open'),setTimeout(()=>$('#load')?.remove(),1400));return}
 // warm every scene once behind the doors, so nothing stutters later
 for(const s of SETS)for(let i=0;i<s.E.length;i++)bake(s,i);const px1=new Uint8Array(4),G=R.getContext();let ms=0;
 for(const q of[-2.5,0,3.3,5.2,6.6,8.4,9.8,10.9,12.3,14.2,16.5]){state(q,1,0);draw();G.readPixels(0,0,1,1,G.RGBA,G.UNSIGNED_BYTE,px1);if([3.3,6.6,12.3].includes(q)){const a=performance.now();for(let k=0;k<2;k++){state(q,1.1+k*.1,0);draw();G.readPixels(0,0,1,1,G.RGBA,G.UNSIGNED_BYTE,px1)}ms=Math.max(ms,(performance.now()-a)/2)}await new Promise(r=>setTimeout(r))}
 // choose one picture size for this device before the doors open, instead of changing it on the way
 if(ms>11){dpr=Math.max(.75,dpr*Math.sqrt(11/ms));size()}step();
 state(t,0,0);words(t);draw();ready=true;last=performance.now();setTimeout(()=>(root.classList.add('ready'),$('#load')?.classList.add('open'),setTimeout(()=>$('#load')?.remove(),1400)),200);requestAnimationFrame(loop)}
