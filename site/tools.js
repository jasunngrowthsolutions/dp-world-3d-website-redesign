// Container packer, route globe, services and the shipment brief.
import {cargo,services,needs} from './data.js';
const $=s=>document.querySelector(s),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const el=(t,o={},...k)=>{const e=Object.assign(document.createElement(t),o);e.append(...k);return e};
const store={get(k){try{return JSON.parse(localStorage[k])}catch{}},set(k,v){try{localStorage[k]=JSON.stringify(v)}catch{}}};

// ---------- header
const hd=$('#top'),nav=$('#nav'),mb=$('#menu'),jr=$('#journey');const shut=()=>{nav.classList.remove('open');mb.setAttribute('aria-expanded',false)};
mb.onclick=()=>mb.setAttribute('aria-expanded',nav.classList.toggle('open'));nav.onclick=e=>e.target.closest('a')&&shut();addEventListener('keydown',e=>e.key==='Escape'&&shut());
const solid=()=>hd.classList.toggle('solid',jr.getBoundingClientRect().bottom<90);addEventListener('scroll',solid,{passive:true});solid();

// ---------- brief
$('#p-need').append(...needs.map((n,i)=>el('label',{},el('input',{type:'checkbox',id:'n'+i,value:n}),el('span',{textContent:n}))));
const pf=$('#planform'),ids=['p-what','p-from','p-to','p-date','p-load'],lab=['Cargo','From','To','Ready','Load'];
let text='';
function brief(){const v=ids.map(i=>$('#'+i)),rows=v.map((x,i)=>[lab[i],x.value.trim()||x.placeholder&&x.placeholder+' (example)'||'Choose a date']);
 const need=[...document.querySelectorAll('#p-need input:checked')].map(x=>x.value);rows.push(['Also',need.join(', ')||'Nothing extra']);
 $('#brief').replaceChildren(...rows.map(([a,b])=>el('div',{},el('dt',{textContent:a}),el('dd',{textContent:b}))));text='Shipment brief\n'+rows.map(r=>r.join(': ')).join('\n');
 store.set('brief',{v:v.map(x=>x.value),need})}
const b0=store.get('brief');if(b0){ids.forEach((i,k)=>$('#'+i).value=b0.v?.[k]||'');document.querySelectorAll('#p-need input').forEach(x=>x.checked=b0.need?.includes(x.value))}
pf.oninput=brief;pf.onsubmit=e=>e.preventDefault();brief();
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(text);$('#copied').textContent='Copied. Paste it into an email or chat.'}catch{const r=document.createRange();r.selectNodeContents($('#brief'));getSelection().removeAllRanges();getSelection().addRange(r);$('#copied').textContent='Copying is blocked here. The brief is selected, so press Ctrl+C or Cmd+C.'}};

// ---------- packing sums. inside sizes in cm, payload in kg
const BOX={20:{n:'20 ft',l:590,w:235,h:239,kg:28200},40:{n:'40 ft',l:1203,w:235,h:239,kg:26700},hc:{n:'40 ft high cube',l:1203,w:235,h:269,kg:28500}};
let door=0,doorTo=0;const ps=$('#packform');
const p0=store.get('pack');if(p0){['cl','cw','ch','ck','cn'].forEach((i,k)=>{if(p0.v?.[k])$('#'+i).value=p0.v[k]});const r=document.querySelector(`[name=size][value="${p0.s}"]`);if(r)r.checked=true}
export function packing(box,l,w,h,kg,n){ // best of two ways round, cartons upright
 const a=[[l,w],[w,l]].map(([x,y])=>({x,y,nx:Math.floor(box.l/x),ny:Math.floor(box.w/y),nz:Math.floor(box.h/h)})).map(o=>({...o,t:o.nx*o.ny*o.nz})).sort((p,q)=>q.t-p.t)[0];
 const byW=Math.floor(box.kg/kg+1e-9),max=Math.min(a.t,byW);return{...a,byW,max,put:Math.min(n,max)}}
let P=null,onPack=()=>{};
function calc(){const s=document.querySelector('[name=size]:checked').value,box=BOX[s],q=['cl','cw','ch','ck','cn'].map(i=>+$('#'+i).value);
 store.set('pack',{s,v:q});if(q.some(x=>!(x>0))){$('#fit').textContent='Fill in every size to see the load.';return}
 const[l,w,h,kg]=q,n=Math.floor(q[4]),r=packing(box,l,w,h,kg,n);P={box,l,w,h,...r};
 const cv=l*w*h/1e6,sp=r.put*cv/(box.l*box.w*box.h/1e6),wt=r.put*kg/box.kg;
 $('#fit').textContent=!r.t?'This carton is too big for the container.':!r.byW?'One carton is over the weight limit.':r.put===n?`All ${n.toLocaleString('en')} fit. Room for ${(r.max-n).toLocaleString('en')} more.`:`${r.put.toLocaleString('en')} fit. You need ${Math.ceil(n/r.max)} containers.`;
 for(const[b,t,v,o]of[['bv','tv',sp,wt],['bw','tw',wt,sp]]){$('#'+b).style.width=v*100+'%';$('#'+b).className=v>=o?'max':'';$('#'+t).textContent=Math.round(v*100)+'%'}
 $('#useit').onclick=()=>{$('#p-load').value=`${n} cartons, ${(n*cv).toFixed(1)} m³, ${(n*kg/1000).toFixed(1)} t, ${Math.ceil(n/Math.max(1,r.max))} × ${box.n}`;brief()};onPack()}
ps.oninput=calc;ps.onsubmit=e=>e.preventDefault();calc();
$('#door').onclick=()=>{doorTo=doorTo?0:1;$('#door').textContent=doorTo?'Open the doors':'Close the doors';onPack()};

// ---------- cargo routes
let cur=0,onRoute=()=>{};
const nm=(a,b)=>{const r=Math.PI/180,h=Math.sin((b[1]-a[1])*r/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin((b[0]-a[0])*r/2)**2;return 2*6371*Math.asin(Math.sqrt(h))};
$('#cargo').append(...cargo.map((c,i)=>el('button',{type:'button',textContent:c.n,onclick(){cur=i;route()}})));
function route(){const c=cargo[cur],km=c.line.slice(1).reduce((s,p,i)=>s+nm(c.line[i],p),0);[...$('#cargo').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===cur));
 const f=(a,b)=>el('div',{},el('dt',{textContent:a}),el('dd',{textContent:b}));
 $('#route').replaceChildren(el('h3',{textContent:`${c.a} to ${c.b}`}),el('p',{textContent:c.care}),el('ol',{},...c.steps.map(s=>el('li',{textContent:s}))),
  el('dl',{},f('Ports',c.ports.join(' to ')),f('Travels in',c.box),f('Distance',`about ${(Math.round(km/100)*100).toLocaleString('en')} km`)),
  el('a',{className:'btn',href:'#plan',textContent:'Plan this route',onclick(){$('#p-what').value=c.n;$('#p-from').value=c.a;$('#p-to').value=c.b;brief()}}));onRoute()}
route();

// ---------- live 3D, loaded only when it is close
const near=(e,f)=>{const o=new IntersectionObserver(x=>{if(x[0].isIntersecting){o.disconnect();f().catch(r=>console.warn('3D off:',r.message))}},{rootMargin:'900px'});o.observe(e)};
let T;const three=()=>T??=import('./lib/three.js');
function stage3(host,THREE,fov){const r=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min(devicePixelRatio,2));r.outputColorSpace=THREE.SRGBColorSpace;host.append(r.domElement);
 const s=new THREE.Scene,c=new THREE.PerspectiveCamera(fov,1,.1,200);let vis=false,dirty=true;const o={r,s,c,draw:()=>dirty=true,tick:()=>false,size(){}};
 const fit=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;r.setSize(w,h,false);c.aspect=w/h;o.size(w,h);c.updateProjectionMatrix();dirty=true};new ResizeObserver(fit).observe(host);
 new IntersectionObserver(x=>{vis=x[0].isIntersecting;dirty=true}).observe(host);let t0=0;
 r.setAnimationLoop(t=>{const dt=Math.min(.05,(t-t0)/1000);t0=t;if(!vis)return;if(o.tick(dt,t/1000)||dirty){dirty=false;r.render(s,c)}});o.fit=fit;return o}

near($('#box3d'),async()=>{
 const THREE=await three(),host=$('#box3d'),S=stage3(host,THREE,30),{s,c,r}=S;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
 // soft studio light made from a few glowing panels
 const env=new THREE.Scene;env.background=new THREE.Color('#aab9bf');const pan=(x,y,z,w,h,v)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(v,v,v),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m)};
 pan(0,9,0,9,6,7);pan(-9,3,5,5,6,3);pan(9,3,-3,3,8,2.2);const fl=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshBasicMaterial({color:'#6f7f86'}));fl.rotation.x=-Math.PI/2;fl.position.y=-4;env.add(fl);
 const pm=new THREE.PMREMGenerator(r);s.environment=pm.fromScene(env,.03).texture;s.environmentIntensity=.75;
 const sun=new THREE.DirectionalLight('#fff1dd',2.3);sun.position.set(-7,11,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-9,right:9,top:8,bottom:-8,near:1,far:40});sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;s.add(sun);
 // worn paint, drawn once
 const tex=(rough)=>{const q=document.createElement('canvas');q.width=q.height=1024;const g=q.getContext('2d');let sd=5;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;g.fillStyle=rough?'#8a8a8a':'#fff';g.fillRect(0,0,1024,1024);
  for(let i=0;i<260;i++){const x=R()*1024,y=R()*1024,h=30+R()*260,l=g.createLinearGradient(0,y,0,y+h),k=.04+R()*.13;l.addColorStop(0,rough?`rgba(255,255,255,${k*2})`:`rgba(92,44,20,${k*1.7})`);l.addColorStop(1,'rgba(90,50,30,0)');g.fillStyle=l;g.fillRect(x,y,1+R()*7,h)}
  for(let i=0;i<420;i++){g.fillStyle=rough?`rgba(255,255,255,${R()*.5})`:`rgba(80,34,14,${.12+R()*.45})`;g.beginPath();g.ellipse(R()*1024,R()*1024,.6+R()*2.6,.6+R()*2,0,0,7);g.fill()}
  const t=new THREE.CanvasTexture(q);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(!rough)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
 const A=tex(0),B=tex(1),paint=new THREE.MeshStandardMaterial({color:'#e5430c',map:A,roughnessMap:B,roughness:.85,metalness:.05,side:THREE.DoubleSide}),steel=new THREE.MeshStandardMaterial({color:'#c4cbce',roughness:.4,metalness:.85}),wood=new THREE.MeshStandardMaterial({color:'#8a6239',roughness:.8});
 const ground=new THREE.Mesh(new THREE.CircleGeometry(30,48),new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float l;varying vec3 p;void main(){vec2 q=max(abs(p.xy)-vec2(l,1.1),0.);float d=length(q);gl_FragColor=vec4(.06,.13,.16,.62*exp(-d*1.5));}',uniforms:{l:{value:6}}}));ground.rotation.x=-Math.PI/2;ground.position.y=-.01;s.add(ground);
 const G=new THREE.Group;s.add(G);let doors=[],cart=null,tape=null,near1=null,near2=null,grow=1,yaw=.72,vy=0,pitch=.2,idle=true,dist=20;
 const bx=(w,h,d,m,x,y,z,p=G)=>{const e=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);e.position.set(x,y,z);e.castShadow=e.receiveShadow=true;p.add(e);return e};
 function corr(len,h){const v=[],u=[],ix=[];let x=0,i=0;const pts=[];while(x<len-.02){for(const[a,b]of[[0,0],[.07,-.036],[.14,-.036],[.21,0]])pts.push([Math.min(len,x+a),b]);x+=.28}pts.push([len,0]);
  for(let k=0;k<pts.length-1;k++){const a=pts[k],b=pts[k+1];for(const[p,y]of[[a,0],[b,0],[b,h],[a,h]]){v.push(p[0]-len/2,y,p[1]);u.push(p[0]/4,y/4)}ix.push(i,i+1,i+2,i,i+2,i+3);i+=4}
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g}
 const sign=(t,sub,w,h)=>{const q=document.createElement('canvas');q.width=1024;q.height=256;const g=q.getContext('2d');g.fillStyle='#fff';g.font='700 118px Public,sans-serif';g.textAlign='right';g.fillText(t,1010,110);g.font='600 84px Public,sans-serif';g.fillText(sub,1010,220);const x=new THREE.CanvasTexture(q);x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:x,transparent:true,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2}))};
 let shell='';
 function build(){const b=P.box,L=b.l/100+.16,W=b.w/100+.09,H=b.h/100+.2;if(shell===b.n)return;shell=b.n;G.clear();doors=[];ground.material.uniforms.l.value=L/2;
  bx(L-.1,.05,W-.1,wood,0,.15,0);for(const z of[-1,1]){bx(L,.16,.08,paint,0,.08,z*(W/2-.04));bx(L,.1,.07,paint,0,H-.05,z*(W/2-.035));for(const x of[-1,1]){bx(.15,H,.15,paint,x*(L/2-.075),H/2,z*(W/2-.075));for(const y of[.06,H-.06])bx(.19,.125,.19,steel,x*(L/2-.08),y,z*(W/2-.08))}}
  const wall=(z,rot)=>{const m=new THREE.Mesh(corr(L-.28,H-.24),paint.clone());m.position.set(0,.14,z);m.rotation.y=rot;m.castShadow=m.receiveShadow=true;G.add(m);return m};near1=wall(W/2-.02,0);near2=wall(-W/2+.02,Math.PI);
  for(const w of[near1,near2]){const t=sign('JGSU 202701',b.h>240&&b.l>600?'45G1':b.l>600?'42G1':'22G1',2,.5);t.position.set((L-.28)/2-1.25,H-.72,.012);w.add(t);w.userData.t=t}
  const roof=new THREE.Mesh(new THREE.PlaneGeometry(L-.12,W-.1),paint);roof.rotation.x=-Math.PI/2;roof.position.y=H-.04;roof.castShadow=true;G.add(roof);G.userData.roof=roof;bx(.05,H-.2,W-.2,paint,-L/2+.06,H/2,0);
  for(const z of[-1,1]){const h=new THREE.Group;h.position.set(L/2,0,z*(W/2-.05));G.add(h);const w=W/2-.07;bx(.05,H-.3,w,paint,0,H/2,-z*w/2,h);for(const y of[.28,.5,.72])bx(.035,.16,w-.14,paint,.03,H*y,-z*w/2,h);
   for(const k of[.27,.73]){const e=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,H-.24,10),steel);e.position.set(.07,H/2,-z*w*k);e.castShadow=true;h.add(e);bx(.04,.035,.3,steel,.1,H*.42,-z*(w*k-.12),h);for(const y of[.12,.35,.68,.9])bx(.06,.07,.1,steel,.05,H*y,-z*w*k,h)}doors.push([h,z])}
  dist=0;S.fit()}
 const kraft=new THREE.MeshStandardMaterial({color:'#c1935c',roughness:.86}),tp=new THREE.MeshStandardMaterial({color:'#dcc08f',roughness:.45});
 function fill(){build();for(const m of[cart,tape])if(m){G.remove(m);m.geometry.dispose();m.dispose()}cart=tape=null;const{x,y,h,nx,ny,nz,box}=P;if(!P.put){S.draw();return}const N=Math.min(P.put,6000),g=.985;
  cart=new THREE.InstancedMesh(new THREE.BoxGeometry(x/100*g,h/100*g,y/100*g),kraft,N);tape=new THREE.InstancedMesh(new THREE.BoxGeometry(x/100*g+.004,h/100*g+.004,Math.min(.06,y/900)),tp,N);
  const o=new THREE.Object3D,col=new THREE.Color;let i=0;for(let a=0;a<nx&&i<N;a++)for(let k=0;k<nz&&i<N;k++)for(let b=0;b<ny&&i<N;b++,i++){o.position.set(-box.l/200+(a+.5)*x/100,.185+(k+.5)*h/100,(b-(ny-1)/2)*y/100);o.updateMatrix();cart.setMatrixAt(i,o.matrix);tape.setMatrixAt(i,o.matrix);const v=.86+((i*7919)%100)/360;cart.setColorAt(i,i===N-1?col.set('#ff7a3d'):col.setRGB(v,v,v))}
  cart.castShadow=cart.receiveShadow=true;G.add(cart,tape);grow=calm?1:0;S.draw()}
 onPack=()=>{fill()};S.size=(w,h)=>{const L=P.box.l/100;const need=(L*.5+2.3)/Math.tan(c.fov*Math.PI/360)/Math.max(.62,c.aspect);dist=Math.max(need,8.5)};
 host.classList.add('live');fill();S.fit();
 let drag=null;host.onpointerdown=e=>{drag=[e.clientX,e.clientY];idle=false;host.setPointerCapture(e.pointerId)};host.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag[0];vy=dx*.006;yaw-=vy;if(e.pointerType==='mouse')pitch=Math.min(.75,Math.max(.04,pitch+(e.clientY-drag[1])*.004));drag=[e.clientX,e.clientY];S.draw()};host.onpointerup=host.onpointercancel=()=>drag=null;
 host.onkeydown=e=>{const k={ArrowLeft:-.15,ArrowRight:.15}[e.key];if(k){yaw+=k;idle=false;S.draw();e.preventDefault()}};
 S.tick=(dt,t)=>{let on=false;if(!drag&&Math.abs(vy)>.0004){vy*=.94;yaw-=vy;on=true}if(idle&&!calm){yaw=.78+Math.sin(t*.22)*.3;on=true}
  if(Math.abs(doorTo-door)>.002){door=calm?doorTo:door+(doorTo-door)*Math.min(1,dt*3.2);on=true}for(const[h,z]of doors)h.rotation.y=z*(1-door)*-2.25*-1*-1;
  if(grow<1){grow=Math.min(1,grow+dt/1.5);on=true}if(cart){cart.count=tape.count=Math.max(1,Math.floor(cart.instanceMatrix.count*(1-(1-grow)**2)))}
  // the wall and roof facing you turn to glass while the doors are open
  const zf=Math.cos(yaw),op=door;for(const[w,sg]of[[near1,1],[near2,-1]]){const face=zf*sg>0,to=face?.12+.88*op:1;w.material.transparent=to<.99;w.material.opacity=to;w.material.depthWrite=to>.9;w.castShadow=!face||op>.5;w.userData.t.visible=!face||op>.5}G.userData.roof.visible=op>.5;
  const y0=1.25;c.position.set(Math.sin(yaw)*Math.cos(pitch)*dist,y0+Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist);c.lookAt(0,y0-.05,0);return on||!!drag}
});

near($('#globe'),async()=>{
 const THREE=await three(),host=$('#globe'),S=stage3(host,THREE,32),{s,c,r}=S,land=await(await fetch('data/land.json')).json();
 const at=(lo,la,R=1)=>{const a=lo*Math.PI/180,b=la*Math.PI/180;return new THREE.Vector3(Math.cos(b)*Math.sin(a)*R,Math.sin(b)*R,Math.cos(b)*Math.cos(a)*R)};
 const E=new THREE.Group;s.add(E);
 const glow=new THREE.ShaderMaterial({vertexShader:'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n;varying vec3 v;void main(){float f=pow(1.-max(dot(n,v),0.),2.6);float l=max(dot(n,normalize(vec3(-.5,.7,.6))),0.);vec3 c=mix(vec3(.012,.05,.068),vec3(.03,.16,.19),l)+vec3(.12,.42,.48)*f*.75;gl_FragColor=vec4(c,1.);}'});
 E.add(new THREE.Mesh(new THREE.SphereGeometry(1,96,64),glow));
 const halo=new THREE.Mesh(new THREE.SphereGeometry(1.13,64,48),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n;varying vec3 v;void main(){float f=pow(max(-dot(n,v),0.),3.2);gl_FragColor=vec4(.1,.42,.48,1.)*f*2.2;}'}));s.add(halo);
 const n=land.length/2,dots=new THREE.InstancedMesh(new THREE.CircleGeometry(.0072,6),new THREE.MeshBasicMaterial({color:'#9fc3cb'}),n),o=new THREE.Object3D;
 for(let i=0;i<n;i++){const p=at(land[2*i],land[2*i+1],1.002);o.position.copy(p);o.lookAt(p.clone().multiplyScalar(2));o.updateMatrix();dots.setMatrixAt(i,o.matrix)}E.add(dots);
 const orange=new THREE.MeshBasicMaterial({color:'#ff5a20'}),dim=new THREE.MeshBasicMaterial({color:'#ffb494'}),box=new THREE.Mesh(new THREE.BoxGeometry(.075,.022,.026),orange);E.add(box);let line,ends=[],curve,q0=new THREE.Quaternion,to=new THREE.Quaternion,u=0,spin=0;
 const tx=new THREE.Vector3(1,0,0);
 function set(){if(line){E.remove(line,...ends);line.geometry.dispose()}const L=cargo[cur].line,pts=[];for(let i=0;i<L.length-1;i++){const a=at(...L[i]),b=at(...L[i+1]),k=Math.max(2,Math.ceil(a.angleTo(b)*24));for(let j=0;j<k;j++)pts.push(a.clone().lerp(b,j/k).normalize().multiplyScalar(1.008))}pts.push(at(...L.at(-1),1.008));
  curve=new THREE.CatmullRomCurve3(pts,false,'centripetal');line=new THREE.Mesh(new THREE.TubeGeometry(curve,420,.0052,6),orange);line.geometry.setDrawRange(0,calm?Infinity:0);E.add(line);
  ends=[L[0],L.at(-1)].map(p=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.017,20,14),dim);m.position.copy(at(...p,1.006));E.add(m);return m});
  const la=L.map(p=>p[0]),lb=L.map(p=>p[1]),mx=(Math.min(...la)+Math.max(...la))/2,my=(Math.min(...lb)+Math.max(...lb))/2;q0.copy(E.quaternion);const yy=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-mx*Math.PI/180),xx=new THREE.Quaternion().setFromAxisAngle(tx,my*Math.PI/180);to.copy(xx.multiply(yy));u=calm?1:0;S.draw()}
 onRoute=set;S.size=(w,h)=>{c.position.set(0,0,w<h?4.6:4)};E.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),-2);S.fit();set();if(calm)E.quaternion.copy(to);
 S.tick=dt=>{if(!calm)u+=dt/7;const k=Math.min(1,u*4.5);if(!calm)E.quaternion.slerpQuaternions(q0,to,k*k*(3-2*k));const a=calm?1:Math.min(1,u);line.geometry.setDrawRange(0,Math.floor(420*a)*36);
  const t=calm?1:a,p=curve.getPointAt(t),d=curve.getTangentAt(t),up=p.clone().normalize();box.position.copy(up.multiplyScalar(1.022));const m=new THREE.Matrix4,z=new THREE.Vector3().crossVectors(d,p).normalize();m.makeBasis(d,new THREE.Vector3().crossVectors(z,d),z);box.quaternion.setFromRotationMatrix(m);return u<1.02&&!calm};
});
