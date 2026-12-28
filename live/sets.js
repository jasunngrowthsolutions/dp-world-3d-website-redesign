// The places before and after the sea: factory, customs scan, railway, warehouse, front door.
import * as T from 'three';
export default function sets(X){
 const {M,std,grime,glow,C,V,small,stack,clone,man,fuse,port,hero,my,noise,gA,gN,cA,bN,bA,LX,LY,LZ,rnd,ss,mix,cl,plan,boxAt}=X;
 const cv=(w,h,f,o={})=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(!o.lin)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=small?4:8;return t};
 const mk=()=>{const g=new T.Group;const add=(geo,m,x=0,y=0,z=0,o={})=>{const q=new T.Mesh(geo,m);q.position.set(x,y,z);if(o.r)q.rotation.set(...o.r);q.castShadow=!!o.c;q.receiveShadow=o.s!==0;(o.p||g).add(q);return q};
  const box=(sx,sy,sz,m,x,y,z,o)=>add(new T.BoxGeometry(sx,sy,sz),m,x,y,z,o);
  const inst=(geo,m,l,o={})=>{const q=new T.InstancedMesh(geo,m,l.length),d=new T.Object3D,c=new T.Color;l.forEach((p,i)=>{d.position.set(p[0],p[1],p[2]);d.rotation.set(0,p[3]||0,0);const s=p[4]||1;Array.isArray(s)?d.scale.set(...s):d.scale.setScalar(s);d.updateMatrix();q.setMatrixAt(i,d.matrix);if(p[5])q.setColorAt(i,c.set(p[5]).multiplyScalar(p[6]||1))});q.castShadow=!!o.c;q.receiveShadow=true;(o.p||g).add(q);return q};return{g,add,box,inst}};
 const dy=q=>{q.userData.dyn=1;return q};
 const conc=std('#a9a69f',.55,0,{map:(()=>{const t=gA.clone();t.repeat.set(5,3);return t})(),envMapIntensity:1.1});
 const carton=new T.MeshStandardMaterial({map:cA,roughness:.85}),wall=grime(std('#d5d8d6',.7),.05,.35),blue=std('#1f4e79',.45),orange=std('#e2611c',.45),strip=glow('#fff4e0',5),belt=std('#1b1e20',.75);
 // ---------- a big indoor hall; the container is backed up to its wall
 const FL=LY/2-.13; // container floor level with the hall floor
 function hall(k){const S=mk(),{box,inst,add}=S,WX=-5.75,far=-58,H=11,W=17;
  add(new T.PlaneGeometry(WX-far,W*2).rotateX(-Math.PI/2),conc,(WX+far)/2,0,0);
  const wm=k?wall:grime(std('#c9d0cf',.7),.05,.35);
  for(const s of[-1,1]){box(.2,H,W-1.235,wm,WX,H/2,s*(1.235+(W-1.235)/2));box(WX-far,H,.2,wm,(WX+far)/2,H/2,s*W)}
  box(.2,H-2.49,2.64,wm,WX,2.49+(H-2.49)/2,0);box(.2,H,W*2,wm,far,H/2,0);
  add(new T.PlaneGeometry(WX-far,W*2).rotateX(Math.PI/2),std('#7e868a',.8),(WX+far)/2,H,0,{s:0});
  for(const s of[-1,1]){box(.1,2.9,.34,M.rub,WX-.14,1.45,s*1.42);box(.26,1.1,.26,M.yl,WX-1.2,.55,s*2.0,{c:1})}box(.1,.36,3.18,M.rub,WX-.14,2.72,0);
  // closed dock doors either side
  const roll=cv(64,256,(c,w,h)=>{c.fillStyle='#8c989d';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=32){c.fillStyle='#5d696f';c.fillRect(0,y,w,3);c.fillStyle='#a9b4b8';c.fillRect(0,y+3,w,4)}});const rm=std('#ffffff',.5,.2,{map:roll});
  const num=cv(512,128,(c)=>{c.fillStyle='#0f222b';c.fillRect(0,0,512,128);c.fillStyle='#fff';c.font='800 104px Shoulders,Impact,sans-serif';c.textAlign='center';['11','12','14','15'].forEach((t,i)=>c.fillText(t,64+i*128,102))});
  [-12,-6.2,6.2,12].forEach((z,i)=>{box(.12,3.4,3.2,rm,WX-.12,1.7,z);const g=new T.PlaneGeometry(1.1,1.1);g.attributes.uv.array.forEach((v,j,a)=>{if(j%2===0)a[j]=(i+v)/4});add(g,new T.MeshStandardMaterial({map:num,roughness:.6}),WX-.12,4.3,z,{r:[0,-Math.PI/2,0]})});
  // roof frames and lights
  const fr=[],li=[];for(let x=WX-4;x>far;x-=7)fr.push([x,H-.7,0]);inst(new T.BoxGeometry(.25,.5,W*2),M.steel,fr);const cb=[];for(let x=WX-4;x>far;x-=7)for(const s of[-1,1])cb.push([x,H/2,s*(W-.3)]);inst(new T.BoxGeometry(.35,H,.35),M.steel,cb);
  for(let x=WX-3;x>far;x-=5)for(const z of[-11,-3.6,3.6,11])li.push([x,H-1.15,z]);inst(new T.BoxGeometry(3.1,.08,.28),strip,li);
  // racks full of cartons
  const up=[],be=[],ca=[],pa=[],rack=(z,x0,x1,lv)=>{for(let x=x0;x>=x1;x-=2.8){for(const s of[-.5,.5])up.push([x,lv*.85+.2,z+s,0,[1,lv*1.7+.4,1]]);if(x-2.8>=x1)for(let l=0;l<lv;l++){if(l)for(const s of[-.5,.5])be.push([x-1.4,l*1.7,z+s]);for(let p=0;p<2;p++){if(rnd()<.10)continue;const cx=x-.75-p*1.3,y=l*1.7+(l?.06:0);pa.push([cx,y+.07,z]);const h=1+Math.floor(rnd()*2.9);for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<h;c++)ca.push([cx-.29+a*.58,y+.14+.24+c*.48,z-.27+b*.54,Math.PI*(z>0?-.5:.5)+(rnd()-.5)*.05,1,'#ffffff',.8+rnd()*.35])}}}};
  if(k){for(const z of[-14.6,-11.4,-7.2,-4.0,4.0,7.2,11.4,14.6])rack(z,-15,-55,5)}else{for(const z of[-14.6,-10.5,10.5,14.6])rack(z,-10,-52,4)}
  inst(new T.BoxGeometry(.11,1,.09),blue,up);inst(new T.BoxGeometry(2.7,.13,.05),orange,be);inst(new T.BoxGeometry(1.15,.13,1.05),std('#9a774c',.85),pa);inst(new T.BoxGeometry(.52,.47,.56),carton,ca,{c:!small});
  for(const z of k?[-1.9,1.9]:[-2.4,2.4])box(far*-1-8,.012,.1,M.yl,(far-8)/2,.008,z);
  return S}
 const BZ=-.275,BY=.555; // belt line, level with the empty place in the stack
 const conveyor=(S,x0,x1)=>{const g=new T.Group;S.g.add(g);const o={p:g,c:1},n=x1-x0,c=(x0+x1)/2;for(const s of[-1,1])S.box(n,.13,.045,orange,c,BY-.05,BZ+s*.36,o);S.box(n,.03,.66,belt,c,BY-.016,BZ,o);const l=[],r=[];for(let x=x0+.3;x<x1;x+=1.8)for(const s of[-1,1])l.push([x,(BY-.1)/2,BZ+s*.36]);for(let x=x0+.06;x<x1;x+=.6)for(const s of[-1,1])r.push([x,BY-.05,BZ+s*.388]);S.inst(new T.BoxGeometry(.06,BY-.1,.05),M.dark,l,o);S.inst(new T.CylinderGeometry(.022,.022,.02,10).rotateX(Math.PI/2),M.steel,r,o);return g};
 // moving marks on a belt show its speed
 const marks=(S,p,x0,x1)=>{const l=[];for(let x=x0;x<x1;x+=.9)l.push([x,BY+.0015,BZ]);const q=S.inst(new T.BoxGeometry(.03,.003,.64),std('#33383b',.8),l,{p});return q};
 const boxC=V(0,FL,0),flat=new T.Quaternion;
 const SX=.175; // where our carton rests inside
 const steady=()=>{hero.position.copy(boxC);hero.quaternion.identity()};

 // ================= 1. factory
 const A=hall(0),beltA=conveyor(A,-36,-5.2),tele=conveyor(A,-5.2,-.62),mA=marks(A,beltA,-35.5,-5.5);
 const queue=[];for(let i=0;i<7;i++){const q=A.add(new T.BoxGeometry(.575,.545,.535),carton,0,BY+.2725,BZ,{c:1});q.rotation.y=Math.PI+(i%2?.04:-.03);queue.push(dy(q))}
 // packing bench with steel pans, the goods we ship
 {const {box,add}=A;box(3.2,.07,1.0,std('#8a6a45',.6),-20.3,.86,-1.75,{c:1});for(const x of[-21.7,-18.9])for(const z of[-2.1,-1.4])box(.07,.84,.07,M.dark,x,.42,z);
  const pan=X.panG;for(let i=0;i<5;i++)for(let j=0;j<3;j++){if(rnd()<.2)continue;add(pan,X.chrome,-21.5+i*.42,.93+j*.10,-1.75+(i%2)*.12,{c:1})}
  box(.5,.03,.38,M.dark,-19.2,.92,-1.7);box(.5,.34,.02,M.dark,-19.2,1.12,-1.95,{r:[-.18,0,0]});add(new T.PlaneGeometry(.46,.3),glow('#9fd0e6',1.3),-19.2,1.12,-1.936,{r:[-.18,0,0]});
  man(A.g,-20.2,-2.55,.1,0);man(A.g,-10.4,3.3,-2.6,0);man(A.g,-30,5.2,1.2,0);man(A.g,-14.5,-4.6,.6,1)}
 const px=t=>mix(-20,-SX,ss(-2.05,-.92,t));
 const pack={g:A.g,a:-2.7,b:0,sh:[13,90],snd:[.10,520,.03],rot:1,
  E:[[-2.7,48,52,'#aab2b8','#8f8c86','#ffe9cc','#ffffff',.5,0,.0009,'#75706a',.1,0,'#fff0dc',2.6,1.0,1.4],[0,48,52,'#aab2b8','#8f8c86','#ffe9cc','#ffffff',.5,0,.0009,'#75706a',.1,0,'#fff0dc',2.6,1.0,1.4]],
  K:[[-2.7,1,-.95,.98,1.25, 1,.12,.02,0, 36,1.18,1],[-2.2,1,-1.25,.78,1.55, 1,.25,.03,0, 38,1.18,1],[-1.85,1,-2.3,.9,1.35, 1,1.2,.15,0, 44,1.05,.9],[-1.3,1,-2.7,1.02,.95, 1,2.0,.1,.1, 50,1,.8],[-.95,1,-2.5,.95,.72, 1,1.6,.05,.15, 52,1,.8],[-.76,1,-7.5,.85,.45, 1,-1.5,.1,.25, 50,1,.8],[-.6,1,-9.2,.85,1.5, 1,-4,.35,.3, 48,1.05,.9],[-.32,1,-10.0,.75,2.6, 1,-5.6,.38,.3, 46,1.15,.8],[0,1,-7.45,.38,.42, 1,-5.6,.34,.42, 38,1,0]],
  act(t,time){steady();const x=px(t);my.position.set(x,BY+.2725,BZ);my.rotation.set(0,0,0);X.flaps(1-ss(-2.42,-2.12,t));X.B.copy(my.position);
   const run=x+20;queue.forEach((q,i)=>{q.position.x=x-1.7-i*1.55;q.visible=q.position.x>-35&&q.position.x<-5.6});mA.position.x=run%.9;
   const back=ss(-.9,-.66,t);tele.position.x=-back*7;tele.visible=back<.99;queue.forEach(q=>{q.position.x-=back*4});
   X.doors(1-ss(-.66,-.2,t));X.seal(ss(-.2,-.1,t));X.straps(t>-.92);X.lamp(hero.position.x-3,2.1,.2,11*(1-ss(-.4,-.15,t)))}};

 // ================= 2. customs scan
 const Bx=port();const S2={g:Bx};{const S=mk();Bx.add(S.g);const {box,add}=S;const Z=-15;
  for(const s of[-1,1]){box(2.2,6.2,1.1,M.white,0,3.1,Z+s*3.6,{c:1});box(2.26,.5,1.16,M.yl,0,.35,Z+s*3.6);box(.10,5.0,.06,glow('#58c4ff',5),-.4,3.1,Z+s*3.03);box(.10,5.0,.06,glow('#58c4ff',5),.4,3.1,Z+s*3.03)}
  box(2.2,1.0,8.3,M.white,0,6.2,Z,{c:1});box(2.24,.16,8.34,orange,0,5.78,Z);box(.10,.06,6,glow('#58c4ff',5),0,5.66,Z);
  S2.beam=dy(add(new T.PlaneGeometry(6,5.6),new T.MeshBasicMaterial({color:C('#3aa9ff').multiplyScalar(.5),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}),0,2.8,Z,{r:[0,Math.PI/2,0],s:0}));
  const sign=cv(1024,128,(c,w,h)=>{c.fillStyle='#0f222b';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='800 92px Shoulders,Impact,sans-serif';c.textAlign='center';c.fillText('CUSTOMS SCAN',w/2,98)});add(new T.PlaneGeometry(6.4,.8),new T.MeshStandardMaterial({map:sign,roughness:.5}),-1.115,6.22,Z,{r:[0,-Math.PI/2,0]});
  // gate: lights, arm and booth
  box(.24,5,.24,M.dark,19,2.5,Z-3.3,{c:1});box(.5,1.6,.6,M.dark,19,5.4,Z-3.3,{c:1});S2.am=add(new T.SphereGeometry(.21,18,12),glow('#ffab1a',1),19,5.8,Z-2.98,{s:0});S2.gr=add(new T.SphereGeometry(.21,18,12),glow('#2cff7a',1),19,5.1,Z-2.98,{s:0});dy(S2.am);dy(S2.gr);S2.am.material=S2.am.material.clone();S2.gr.material=S2.gr.material.clone();
  box(.6,1.2,.6,M.yl,21,.6,Z-3.3,{c:1});S2.arm=new T.Group;S2.arm.position.set(21,1.15,Z-3.2);S.g.add(S2.arm);for(let i=0;i<7;i++)box(.09,.13,.9,i%2?M.red:M.white,0,0,.45+i*.9,{p:S2.arm,c:1});
  box(4.2,3,2.6,M.white,23,1.5,Z-6,{c:1});box(4.3,.2,2.8,M.dark,23,3.1,Z-6);box(3.6,1.1,.06,M.gls,23,1.9,Z-4.68);man(S.g,18.6,Z-4.6,-1.2,0);man(S.g,-3.5,Z+5.6,2.6,0);
  for(const x of[-150,-60,40,130,220]){const q=clone('crane');q.position.x=x;Bx.add(q)}
  S2.truck=clone('truck');Bx.add(S2.truck)}
 const sx=t=>t<11.05?mix(-24,13,ss(10.42,11.05,t)*.96+.04*cl((t-10.4)/.65)):mix(13,64,Math.pow(cl((t-11.32)/.5),1.6));
 const scan={g:Bx,a:10.4,b:11.8,sh:[24,200],snd:[.08,420,.05],sea:1,rot:1,
  E:[[10.4,118,24,'#3f80c4','#dcc2a6','#ffc78a','#fff0dc',.4,0,.0008,'#186078',.3,0,'#ffe0b8',5.2,.8,1.12],[11.8,118,24,'#3f80c4','#dcc2a6','#ffc78a','#fff0dc',.4,0,.0008,'#186078',.3,0,'#ffe0b8',5.2,.8,1.12]],
  K:[[10.4,1,-1.3,2.35,.1, 1,.4,1.2,0, 44,1,0],[10.62,1,-13,4.2,11, 1,1,.2,0, 46,1.25,1],[10.85,1,-6,1.6,13.5, 1,.6,.1,0, 42,1.45,1],[11.1,1,4.5,1.2,14, 1,.4,.3,0, 40,1.6,1],[11.35,1,-7,1.9,12.5, 1,2.6,.5,0, 42,1.45,1],[11.62,1,-1,.6,9, 1,.4,0,0, 40,1.2,.6],[11.8,1,1.2,.02,3.0, 1,1.2,0,0, 38,1,0]],
  act(t,time){const x=sx(t);hero.position.set(x,1.4+LY/2,-15);hero.quaternion.identity();S2.truck.position.set(x+.2,0,-15);X.B.copy(hero.position);boxAt();
   const seen=ss(11.16,11.32,t);X.cut(mix(Math.max(-x,-LX/2-.3),LX/2+.3,seen));S2.beam.material.opacity=(.6+.25*Math.sin(time*9))*(1-seen);S2.beam.visible=t<11.3;
   const ok=t>11.2;S2.am.material.color.set('#ffab1a').multiplyScalar(ok?.12:6);S2.gr.material.color.set('#2cff7a').multiplyScalar(ok?7:.1);S2.arm.rotation.x=-ss(11.2,11.34,t)*1.35;X.lamp(0,0,0,0)}};

 // ================= 3. railway through green country
 const Rr=mk(),PER=480,land=[];
 const hh=(x,z)=>{const a=Math.abs(z),k=ss(9,70,a),w=Math.PI*2/PER;return k*(7*Math.sin(x*w*2+z*.021)+5*Math.sin(x*w*3-z*.034+1)+3*Math.sin(x*w*5+z*.06))+ss(60,420,a)*34*(.6+.4*Math.sin(x*w+z*.008))-.55*ss(3.2,6,a)};
 const leaf=cv(256,256,(c)=>{for(let i=0;i<210;i++){const a=Math.random()*6.3,r=Math.pow(Math.random(),.6)*112;c.save();c.translate(128+Math.cos(a)*r,128+Math.sin(a)*r);c.rotate(Math.random()*6.3);const g=165+Math.random()*90;c.fillStyle=`rgb(${g*.62|0},${g*.8|0},${g*.36|0})`;c.beginPath();c.ellipse(0,0,13,6,0,0,6.3);c.fill();c.restore()}});
 const leafM=new T.MeshStandardMaterial({map:leaf,alphaTest:.45,alphaToCoverage:true,side:T.DoubleSide,roughness:.9,envMapIntensity:.8});leafM.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};leafM.customProgramCacheKey=()=>'leaf';
 const tree=(()=>{const n=small?70:130,p=[],no=[],uv=[],ix=[],bl=[];for(let i=0;i<8;i++)bl.push([(rnd()-.5)*3.4,3.6+rnd()*3.6,(rnd()-.5)*3.4,1.2+rnd()*1.1]);const e=new T.Euler,q=V(0,0,0),c=V(0,4.8,0);for(let i=0;i<n;i++){const b=bl[i%8],d=V(rnd()-.5,rnd()-.5,rnd()-.5).normalize(),o=V(b[0],b[1],b[2]).addScaledVector(d,b[3]);e.set(rnd()*6.3,rnd()*6.3,rnd()*6.3);const s=.95;[[-s,-s],[s,-s],[s,s],[-s,s]].forEach(([a,g],k)=>{q.set(a,g,0).applyEuler(e).add(o);p.push(q.x,q.y,q.z);const m=q.clone().sub(c).normalize();no.push(m.x,m.y*.8+.35,m.z);uv.push(k===1||k===2?1:0,k>1?1:0)});const j=i*4;ix.push(j,j+1,j+2,j,j+2,j+3)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(no,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g})();
 const thin=m=>{m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec4 gw=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float gd=distance(cameraPosition,gw.xyz);transformed.y*=1.-smoothstep('+(small?'10.,26.':'26.,70.')+',gd);transformed.xz*=1.+gd*.03;}')};m.customProgramCacheKey=()=>'thin';return m};
 const grass=(()=>{const p=[],no=[],co=[];for(let i=0;i<26;i++){const x=(rnd()-.5)*1.5,z=(rnd()-.5)*1.5,a=rnd()*6.3,h=.25+rnd()*.5,w=.022,l=(rnd()-.5)*.3;p.push(x-w*Math.cos(a),0,z-w*Math.sin(a),x+w*Math.cos(a),0,z+w*Math.sin(a),x+l,h,z+l);for(let k=0;k<3;k++){no.push(0,1,0);const g=k===2?1.25:.5;co.push(g,g,g)}}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(no,3));g.setAttribute('color',new T.Float32BufferAttribute(co,3));return g})();
 {const nx=small?80:120,nz=small?70:100,p=[],co=[],ix=[],c=new T.Color,f=['#5d7a35','#6f8a3c','#8a9446','#4f7032','#a39a52'].map(h=>C(h));
  for(let j=0;j<=nz;j++){const v=j/nz*2-1,z=Math.sign(v)*Math.pow(Math.abs(v),2.4)*620;for(let i=0;i<=nx;i++){const x=(i/nx-.5)*PER;p.push(x,hh(x,z),z);const fx=Math.floor(((x+PER/2)%PER)/60+Math.floor(z/70)*.5),fz=Math.floor(z/70);c.copy(Math.abs(z)<11?f[1]:f[Math.abs((fx%8)*7+fz*13)%5]);c.multiplyScalar(.85+.3*Math.abs(Math.sin(x*12.9+z*4.1)));co.push(c.r,c.g,c.b)}}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;ix.push(a,b,a+1,a+1,b,b+1)}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(co,3));g.setIndex(ix);g.computeVertexNormals();
  const gm=grime(new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),.23,.55,1);
  const tr=[],gr=[],po=[];const put=(x,z,s)=>tr.push([x,hh(x,z)-.2,z,rnd()*6.3,s,['#ffffff','#e2efb8','#ffe9a8','#c9dda8'][Math.floor(rnd()*4)],.75+rnd()*.5]);
  for(let i=0;i<(small?120:230);i++){const z=(rnd()<.5?-1:1)*(16+Math.pow(rnd(),1.7)*260);put((rnd()-.5)*PER,z,.7+rnd()*.7)}
  for(let k=0;k<5;k++){const z0=(k%2?-1:1)*(40+k*24);for(let x=-PER/2;x<PER/2;x+=small?11:7)if(rnd()<.8)put(x,z0+rnd()*3,.42+rnd()*.3)}
  for(let i=0;i<(small?900:2600);i++){const s=rnd()<.5?-1:1,z=s*(4.4+Math.pow(rnd(),1.5)*13),x=(rnd()-.5)*PER;gr.push([x,hh(x,z),z,rnd()*6,.7+rnd()*.9,['#7d9a44','#a3a657','#64853a'][Math.floor(rnd()*3)],1])}
  for(let x=-PER/2+30;x<PER/2;x+=60)po.push([x,4,-4.6]);
  // track seen from above: stones and sleepers
  const tk=cv(256,512,(c,w,h)=>{c.fillStyle='#6d675f';c.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const g=60+Math.random()*110;c.fillStyle=`rgb(${g|0},${g*.95|0},${g*.88|0})`;c.fillRect(Math.random()*w,Math.random()*h,3+Math.random()*5,3+Math.random()*5)}for(let i=0;i<4;i++){c.fillStyle='#8f8a82';c.fillRect(i*64+14,116,30,280);c.fillStyle='#5e5953';c.fillRect(i*64+44,116,4,280)}});tk.repeat.set(PER/2.6,1);const tkm=new T.MeshStandardMaterial({map:tk,roughness:.95});
  const gM=thin(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9}));
  for(const o of[-1,0,1]){const L=mk();L.add(g,gm);L.inst(tree,leafM,tr,{c:o===0&&!small});L.inst(new T.CylinderGeometry(.12,.22,5,6),M.deck,tr.map(a=>[a[0],a[1]+2,a[2],0,a[4]]));if(o>=0||!small)L.inst(grass,gM,gr);
   L.inst(new T.BoxGeometry(.16,8.4,.16),M.dark,po);L.inst(new T.BoxGeometry(.09,.09,5),M.dark,po.map(a=>[a[0],7.4,-2.4]));
   for(const z of[0,-9]){L.add(new T.PlaneGeometry(PER,4.4).rotateX(-Math.PI/2),tkm,0,.1,z===0?0:z+4.9);if(z===0)for(const s of[-.72,.72])L.box(PER,.16,.07,M.steel,0,.2,s)}
   L.box(PER,.018,.018,M.dark,0,7.0,0,{s:0});L.box(PER,.018,.018,M.dark,0,8.0,0,{s:0});L.g.userData.o=o;Rr.g.add(L.g);land.push(L.g)}
  // the train
  const wag=[],cn=[],bog=[];for(let i=-15;i<=5;i++){const x=i*14.2;for(const s of[-1,1]){wag.push([x,.96,s*1.0]);for(const d of[-.9,.9])bog.push([x+s*4.6+d,.62,0])}if(i&&i!==0){const c=plan.colors[Math.floor(rnd()*plan.colors.length)];cn.push([x,1.15,0,c])}}
  Rr.inst(new T.BoxGeometry(13.6,.34,.22),M.yl,wag,{c:1});Rr.inst(new T.BoxGeometry(13.4,.12,2.1),M.dark,wag.filter((a,i)=>i%2).map(a=>[a[0],.95,0]),{c:1});Rr.inst(new T.BoxGeometry(2.9,.34,1.7),M.dark,bog.filter((a,i)=>i%2).map(a=>[a[0]-.9,.72,0]),{c:1});
  const wh=new T.CylinderGeometry(.44,.44,.13,20).rotateX(Math.PI/2);for(const s of[-.72,.72])Rr.inst(wh,M.steel,bog.map(a=>[a[0],a[1]+.06,s]));Rr.g.add(stack(cn));
  // engine: our own plain design
  const ex=6*14.2+3,E=new T.Group;E.position.x=ex;Rr.g.add(E);const o={p:E,c:1};const body=(()=>{const s=new T.Shape;[[-9,1],[-9,3.9],[-8.6,4.15],[7.4,4.15],[8.6,3.5],[9.6,2.2],[9.7,1]].forEach((q,i)=>i?s.lineTo(...q):s.moveTo(...q));const g=new T.ExtrudeGeometry(s,{depth:2.6,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:3});g.translate(0,0,-1.3);return g})();
  Rr.add(body,M.cabpaint,0,0,0,o);Rr.box(17.4,.5,2.92,orange,-.4,1.7,0,o);Rr.box(17.8,.5,2.6,M.dark,0,.85,0,o);const gl=Rr.box(1.5,.05,2.1,M.gls,8.02,3.86,0,{p:E,r:[0,0,-.49]});for(const s of[-1,1]){Rr.box(1.2,.8,.05,M.gls,6.4,3.2,s*1.43,{p:E});for(let i=0;i<7;i++)Rr.box(1.1,.8,.05,M.dark,-7+i*1.75,3.1,s*1.43,{p:E});Rr.add(new T.SphereGeometry(.16,12,8),M.lamp,9.75,1.6,s*.9,{p:E,s:0})}
  for(const x of[-6,6])for(const d of[-1.4,0,1.4])for(const s of[-.72,.72])Rr.add(new T.CylinderGeometry(.55,.55,.13,22).rotateX(Math.PI/2),M.steel,x+d,.75,s,{p:E})}
 // tunnel
 const tun=mk();Rr.g.add(tun.g);{const sh=new T.Shape;sh.moveTo(-26,-2);sh.lineTo(-24,6);sh.bezierCurveTo(-14,20,14,22,26,5);sh.lineTo(28,-2);const h=new T.Path;h.moveTo(-4,-.3);h.lineTo(-4,4.2);h.absarc(0,4.2,4,Math.PI,0,true);h.lineTo(4,-.3);sh.holes.push(h);const st=grime(std('#8d867a',.9),.16,.8);
  const f=new T.ExtrudeGeometry(sh,{depth:130,bevelEnabled:false,curveSegments:20}).rotateY(Math.PI/2);const moss=grime(std('#5d7436',.95),.2,.6);tun.add(f,[st,moss],0,0,0);
  {const a=new T.Shape;a.moveTo(4,0);a.lineTo(4.8,0);a.lineTo(4.8,4.2);a.absarc(0,4.2,4.8,0,Math.PI,false);a.lineTo(-4.8,0);a.lineTo(-4,0);a.lineTo(-4,4.2);a.absarc(0,4.2,4,Math.PI,0,true);a.lineTo(4,0);tun.add(new T.ExtrudeGeometry(a,{depth:.7,bevelEnabled:false,curveSegments:24}).rotateY(Math.PI/2),grime(std('#b5ab9a',.85),.3,.6),-.5,0,0)}
  const inn=[];for(let i=0;i<70;i++){const z=(rnd()-.5)*46,x=4+rnd()*110;inn.push([x,(1-Math.pow(Math.abs(z)/27,2))*14+1,z,rnd()*6,.6+rnd()*.5,'#e2efb8',.8])}tun.inst(tree,leafM,inn);
  const dk=new T.Mesh(new T.CylinderGeometry(3.96,3.96,128,28,1,true).rotateZ(Math.PI/2),new T.MeshBasicMaterial({color:'#020304',side:T.BackSide,fog:false}));dk.position.set(64.05,4.2,0);tun.g.add(dk);const end=new T.Mesh(new T.CircleGeometry(4.6,24),dk.material);end.position.set(60,4.2,0);end.rotation.y=-Math.PI/2;end.material=new T.MeshBasicMaterial({color:'#020304',fog:false});tun.g.add(end)}
 let run=0;const F=t=>Math.max(0,t-11.8)*260;
 const rail={g:Rr.g,a:11.8,b:13.4,sh:[60,260],snd:[.24,340,.06],rot:1,
  E:[[11.8,62,20,'#3d7cbc','#e6cfa4','#ffbe78','#fff2dc',.42,0,.0011,'#5a6a3c',.1,0,'#ffd9a4',6.8,.95,1.2],[13.4,62,16,'#3d7cbc','#efc892','#ffb066','#ffedd0',.42,0,.0011,'#5a6a3c',.1,0,'#ffcf92',6.6,.95,1.2]],
  K:[[11.8,1,1.2,.02,3.0, 1,1.2,0,0, 38,1,0],[12.05,1,1,2.2,17, 1,3,.2,0, 42,1.2,.8],[12.4,1,-24,8.5,22, 1,18,.5,-3, 44,1.1,1],[12.75,1,-20,7.2,9, 1,20,0,-1, 46,1.05,.9],[13.05,1,-7.5,3.3,1.6, 1,20,.9,0, 50,1,.6],[13.4,1,-6.4,2.9,.5, 1,24,1.2,0, 54,1,.5]],
  act(t,time,dt){run+=(dt||0)*26*(1-ss(12.75,12.9,t))*(X.calm?.15:1);const d=run+F(t);const jolt=Math.sin(d*.44)*.012+Math.sin(d*.21)*.01;hero.position.set(0,1.17+LY/2+jolt,0);hero.quaternion.identity();X.B.copy(hero.position);boxAt();
   const o=-(d%PER);for(const l of land)l.position.x=o+l.userData.o*PER+(o<-PER/2?PER:0);tun.g.position.x=F(13.27)-F(t)-6;tun.g.visible=t>12.45;X.lamp(0,0,0,0);
   X.dark=ss(13.24,13.36,t)}};

 // ================= 4. warehouse
 const D=hall(1),beltD=conveyor(D,-17,-.62),mD=marks(D,beltD,-16.5,-1);const bot=new T.Group;D.g.add(bot);
 {const {box,add}=D;for(const s of[-1,1])box(.5,1.5,.16,M.white,-12,.95,BZ+s*.62,{c:1});box(.5,.22,1.4,M.white,-12,1.78,BZ,{c:1});D.ray=dy(add(new T.PlaneGeometry(1.1,1.1),new T.MeshBasicMaterial({color:C('#ff2418').multiplyScalar(1.4),transparent:true,opacity:.4,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),-12,1.12,BZ,{r:[0,Math.PI/2,0],s:0}));D.ok=dy(box(.03,.12,.5,glow('#2cff7a',1),-11.74,1.78,BZ,{s:0}));
  const o={p:bot,c:1};box(1.05,.26,.78,M.cabpaint,0,.25,0,o);box(1.09,.07,.82,orange,0,.36,0,o);box(.86,.05,.66,M.dark,0,.50,0,o);box(.5,.12,.5,M.dark,0,.43,0,o);for(const s of[-1,1]){box(.02,.05,.5,glow('#7fd8ff',4),s*.53,.24,0,{p:bot,s:0});add(new T.CylinderGeometry(.1,.1,.06,16).rotateX(Math.PI/2),M.rub,0,.1,s*.36,o)}
  man(D.g,-9.5,1.35,-2.6,0);man(D.g,-22,-2.6,.5,0);
  D.more=[];for(let i=0;i<3;i++){const b=bot.clone();D.g.add(b);const c=add(new T.BoxGeometry(.575,.545,.535),carton,0,.8,0,{p:b,c:1});D.more.push(b)}}
 const wx=t=>t<14.45?mix(-SX,-18.1,Math.pow(ss(13.86,14.62,t)/ss(13.86,14.62,14.45),1.0)):mix(-18.1,-40,ss(14.5,15.25,t));
 const ware={g:D.g,a:13.4,b:15.3,sh:[14,90],snd:[.09,460,.05],rot:1,
  E:[[13.4,48,56,'#c2ccd2','#a5a9aa','#fff3e2','#ffffff',.5,0,.0009,'#7a7a78',.1,0,'#fff6ea',2.6,1.0,1.4],[15.3,48,56,'#c2ccd2','#a5a9aa','#fff3e2','#ffffff',.5,0,.0009,'#7a7a78',.1,0,'#fff6ea',2.6,1.0,1.4]],
  K:[[13.4,1,-.75,.52,.62, 1,-6,.35,.25, 56,1,0],[13.86,1,-.8,.55,.62, 1,-6,.2,.25, 56,1,.3],[14.12,1,2.3,.75,.62, 1,-1.6,.05,.05, 50,1,.7],[14.32,1,2.0,.8,1.35, 1,-.8,.1,0, 44,1.05,.9],[14.62,1,-2.2,.75,1.9, 1,.2,.05,0, 44,1.1,1],[14.95,1,-2.9,.5,1.1, 1,.5,.3,0, 48,1.05,.9],[15.18,1,-.5,.25,1.6, 1,0,.02,0, 40,1,.4],[15.3,1,0,.02,.70, 1,0,0,0, 34,1,0]],
  act(t,time){steady();const x=wx(t),b=ss(14.47,14.52,t);my.position.set(x,BY+.2725-.03*b,BZ);my.rotation.set(0,0,0);X.flaps(0);X.B.copy(my.position);X.doors(ss(13.46,13.86,t));X.seal(t<13.45?1:0);X.straps(t<13.62);
   mD.position.x=-((-SX-x)%.9);bot.position.set(t<14.5?-18.1:x,0,BZ);D.ray.material.opacity=.25+.2*Math.sin(time*13);D.ok.material.color.set('#2cff7a').multiplyScalar(x<-12?7:.1);
   D.more.forEach((m,i)=>{m.position.set(-28-i*8+((time*(i%2?.9:-.8))%5),0,[3-.6,-2.2,2.1][i])});X.lamp(-4.5,2.1,.1,3*ss(13.5,13.9,t));X.dark=1-ss(13.42,13.56,t)*.9-.1*ss(13.56,13.8,t)}};

 // ================= 5. front door
 const H=mk();let door,owner;{const {box,add,inst}=H;
  const brick=cv(512,512,(c,w,h)=>{c.fillStyle='#b8aa97';c.fillRect(0,0,w,h);for(let r=0;r<16;r++)for(let i=-1;i<4;i++){const f=.75+Math.random()*.42,x=i*128+(r%2?64:0),q=[156*f,78*f,54*f];c.fillStyle=`rgb(${q.map(v=>v|0)})`;c.fillRect(x+3,r*32+3,122,26);for(let k=0;k<26;k++){c.fillStyle=`rgba(${Math.random()<.5?'30,14,8':'230,190,160'},.12)`;c.fillRect(x+3+Math.random()*112,r*32+3+Math.random()*20,4+Math.random()*9,2+Math.random()*4)}}});
  const bump=cv(256,256,(c)=>{c.fillStyle='#000';c.fillRect(0,0,256,256);c.fillStyle='#fff';for(let r=0;r<16;r++)for(let i=-1;i<4;i++)c.fillRect(i*64+(r%2?32:0)+2,r*16+2,60,12)},{lin:1});
  const bm=new T.MeshStandardMaterial({map:brick,bumpMap:bump,bumpScale:3,roughness:.9});const wallP=(w,h,x,y,z)=>{const g=new T.PlaneGeometry(w,h),u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<4;i++)u.setXY(i,(p.getX(i)+x)/.92,(p.getY(i)+y)/1.2);const q=add(g,bm,x,y,z);return q};
  const trim=std('#ece7dc',.6),slate=std('#39414a',.7),glass=(()=>{const t=cv(128,192,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ffd48a');g.addColorStop(1,'#e08a3c');c.fillStyle=g;c.fillRect(0,0,w,h);for(const s of[0,1])for(let i=0;i<9;i++){c.fillStyle=`rgba(${i%2?'120,60,30':'190,110,60'},.55)`;c.fillRect(s?w-4-i*4:i*4,0,4,h)}});return new T.MeshBasicMaterial({map:t,color:C('#ffffff').multiplyScalar(1.5)})})(),dim=std('#1a2733',.08);
  const win=(x,y,w,h,m)=>{add(new T.PlaneGeometry(w,h),m,x,y,.03,{s:0});for(const s of[-1,1]){box(.08,h+.1,.14,trim,x+s*w/2,y,.06,{c:1});box(w+.1,.08,.14,trim,x,y+s*h/2,.06,{c:1})}box(.05,h,.08,trim,x,y,.05);box(w,.05,.09,trim,x,y+.06,.055);box(w+.4,.13,.3,trim,x,y-h/2-.1,.12,{c:1});box(w+.3,.24,.1,trim,x,y+h/2+.18,.04)};
  const P=6.2;for(let k=-3;k<=3;k++){const X0=k*P,me=k===0,dx=X0+(me?0:0),wx0=X0-3; // door at X0, bay window to the left
   wallP(P/2-.62,6.4,X0-.62-(P/2-.62)/2,3.2,0);wallP(P/2-.62,6.4,X0+.62+(P/2-.62)/2,3.2,0);wallP(1.24,3.55,X0,4.625,0);
   win(X0-2.0,1.55,1.5,1.7,k===1||k===-2?dim:glass);win(X0-2.0,4.7,1.2,1.5,k%2?glass:dim);win(X0+.9,4.7,1.0,1.5,me?glass:dim);
   for(const s of[-1,1])box(.13,2.62,.24,trim,X0+s*.60,1.46,.08,{c:1});box(1.5,.22,.34,trim,X0,2.88,.12,{c:1});box(1.02,.36,.05,me?glass.clone():dim,X0,2.55,.04,{s:0});box(1.06,.07,.14,trim,X0,2.33,.06);
   if(!me)box(1.04,2.12,.07,std(['#23415a','#3d5a45','#6a2430','#2a2f33'][(k+4)%4],.35),X0,1.22,.0);
   box(1.9,.15,1.5,grime(std('#a8a196',.85),.3,.5),X0,.075,.75,{c:1});box(1.5,.02,7.6,std('#77736b',.9),X0,.011,5.2);box(P-1.6,.55,.16,bm,X0+P/2,.27,8.6,{c:1});box(P-1.6,.09,.24,trim,X0+P/2,.58,8.6);
   box(.7,1.5,.7,bm,X0+P/2,9.6,-2.6)}
  const ro=add(new T.PlaneGeometry(P*7,4.6),slate,0,7.9,-1.7,{r:[-.86,0,0]});box(P*7,.16,.34,trim,0,6.44,.12,{c:1});
  add(new T.PlaneGeometry(90,60).rotateX(-Math.PI/2),grime(std('#48602f',.95),.3,.6),0,0,29.9);add(new T.PlaneGeometry(90,8).rotateX(-Math.PI/2),std('#4a4c4f',.75),0,.02,14);
  // our door, hinged, with a warm hall behind it
  door=new T.Group;door.position.set(-.52,.16,-.02);H.g.add(door);const dm=std('#1f5a50',.28);const o={p:door,c:1};box(1.04,2.12,.06,dm,.52,1.06,0,o);for(const x of[.28,.76])for(const[y,h]of[[.52,.66],[1.45,.86]]){box(.34,h,.02,dm,x,y,.035,o);box(.26,h-.08,.02,std('#1a4c44',.3),x,y,.044,o)}box(.26,.07,.03,X.brass,.52,.98,.05,o);add(new T.SphereGeometry(.035,16,12),X.brass,.94,1.02,.08,o);
  const hallM=new T.MeshStandardMaterial({color:'#f0cf9e',roughness:.9,side:T.BackSide});add(new T.BoxGeometry(1.5,2.5,4.4),hallM,0,1.42,-2.24);box(.7,1.0,.03,std('#7b4a2a',.6),.2,1.7,-4.4,{s:0});add(new T.SphereGeometry(.13,20,14),glow('#ffd9a0',6),0,2.35,-1.7,{s:0});box(.95,.02,.6,std('#6d4a30',.95),0,.165,.62);
  {// a person against the hall light: one smooth outline
   const half=[[0,1.70],[.055,1.695],[.095,1.655],[.108,1.60],[.10,1.54],[.112,1.47],[.10,1.42],[.075,1.405],[.12,1.375],[.19,1.35],[.225,1.29],[.245,1.18],[.262,1.05],[.275,.92],[.282,.80],[.272,.735],[.245,.74],[.232,.82],[.218,.93],[.196,1.03],[.178,1.08],[.168,1.0],[.178,.9],[.20,.78],[.215,.62],[.222,.47],[.16,.455],[.142,.3],[.128,.12],[.145,.03],[.14,0],[.04,0],[.035,.12],[.03,.3],[.012,.45]];
   const pts=[...half,...half.slice(1).reverse().map(p=>[-p[0]*(p[1]>1.4?1.04:1),p[1]])].map(p=>new T.Vector2(...p)),sh=new T.Shape(new T.SplineCurve([...pts,pts[0]]).getPoints(220));owner=add(new T.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:true,bevelSize:.012,bevelThickness:.04,bevelSegments:3}),new T.MeshStandardMaterial({color:'#24130c',roughness:.95,envMapIntensity:.25}),.04,.17,-1.05);dy(owner)}
  // plants, lamp, number
  const pl=[];for(let i=0;i<34;i++){const s=i%3?-1:1;pl.push([s*(1.35+rnd()*1.7),-.6+rnd()*.12,s<0?.5+rnd()*5:.35+rnd()*.5,rnd()*6,.13+rnd()*.11,['#b9d68c','#e2efb8','#ffffff'][i%3],.75])}H.inst(tree,leafM,pl,{c:1});for(const s of[-1,1]){add(new T.CylinderGeometry(.2,.15,.36,20),std('#a4552f',.8),s*1.02,.33,.34,{c:1})}H.inst(tree,leafM,[-1,1].map(s=>[s*1.02,.22,.34,s,.062,'#c9dda8',1]),{c:1});
  const nu=cv(128,128,(c)=>{c.fillStyle='#1d2a30';c.fillRect(0,0,128,128);c.fillStyle='#fff';c.font='800 96px Shoulders,Impact,sans-serif';c.textAlign='center';c.fillText('32',64,98)});add(new T.PlaneGeometry(.26,.26),new T.MeshStandardMaterial({map:nu,roughness:.4}),.92,1.75,.012);
  box(.12,.3,.14,M.dark,-.92,2.1,.08);H.bulb=add(new T.SphereGeometry(.075,16,12),glow('#ffd08a',7),-.92,2.0,.2,{s:0})}
 const home={g:H.g,a:15.3,b:17.3,sh:[9,60],snd:[.03,520,0],
  E:[[15.3,150,9,'#3d5f94','#e2a07c','#ff9a58','#f2b89c',.42,0,.0025,'#3a4030',.1,0,'#ffb27c',4.2,1.2,1.5],[16.2,140,2,'#30548c','#b48a88','#ff7a40','#b08098',.45,.12,.003,'#2c3230',.1,0,'#e0a48c',2.4,1.5,1.7],[17.3,132,-2,'#284674','#7f7f98','#c05a40','#7a6a90',.45,.4,.003,'#232a30',.1,0,'#9fa4c8',1.3,1.5,1.75]],
  K:[[15.3,1,0,.02,.70, 1,0,0,0, 34,1,0],[15.6,1,.75,.42,2.0, 1,.02,.18,-.2, 40,1.05,.8],[16.0,1,1.9,.75,5.2, 1,-.1,1.0,-.6, 42,1.12,1],[16.6,1,1.7,.62,5.0, 1,-.05,.85,-.7, 40,1.1,1],[17.3,1,.9,.5,4.1, 1,-.04,.72,-.7, 38,1.12,1]],
  act(t,time){my.position.set(.18,.15+.02+.2725,.78);my.rotation.set(0,.0+.28*ss(15.33,15.6,t),0);X.flaps(0);X.B.copy(my.position);const o=ss(16.15,16.7,t);door.rotation.y=o*1.75;owner.visible=t>16.1;owner.position.z=mix(-2.6,-1.05,ss(16.4,16.95,t));X.lamp(-.1,2.1,-2.0,.4+15*o)}};
 for(const g of[A.g,D.g,H.g,Rr.g,bot,...D.more,door])fuse(g);Rr.g.children.forEach(c=>c.isGroup&&!land.includes(c)&&c!==tun.g&&fuse(c));Bx.children.forEach(c=>c.isGroup&&c!==S2.truck&&fuse(c));
 return{pack,scan,rail,ware,home}}
