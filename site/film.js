// Scroll-driven film. Without this file the journey is a plain, readable list.
import {stages} from './data.js';
const $=s=>document.querySelector(s),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,N=stages.length;
const list=$('#stages'),screen=$('#screen'),root=document.documentElement;
// header
const hd=$('#top'),nav=$('#nav'),mb=$('#menu');
const shut=()=>{nav.classList.remove('open');mb.setAttribute('aria-expanded',false)};
mb.onclick=()=>mb.setAttribute('aria-expanded',nav.classList.toggle('open'));nav.onclick=e=>e.target.closest('a')&&shut();addEventListener('keydown',e=>e.key==='Escape'&&shut());
if(calm){hd.classList.add('solid')}else start();

function start(){
 root.classList.add('js','film');
 const items=[...list.children],says=items.map(l=>l.querySelector('.say'));
 $('#ticks').innerHTML=stages.map((s,i)=>`<button type="button" aria-label="Go to ${s.tick}"><i></i>${s.tick}</button>`).join('');
 const ticks=[...$('#ticks').children];
 ticks.forEach((b,i)=>b.onclick=()=>scrollTo({top:tops[i]+(i?innerHeight*.75:0),behavior:'smooth'}));
 // each shot: a still at once, then the film over it
 const shots=stages.map(s=>{const im=new Image();im.src=`img/${s.id}.jpg`;im.alt='';screen.append(im);return{s,im,el:im,v:null,cur:0}});
 const fmt=document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"')?'mp4':'webm';
 // phones and slow lines get the 1280 px film, and only the next two scenes at a time
 const net=navigator.connection,save=net?.saveData,light=innerWidth<900||innerHeight<500||(net?.effectiveType&&net.effectiveType!=='4g');
 function load(k,tick){const h=shots[k];if(!h||h.p||save)return h?.p||Promise.resolve();
  return h.p=(async()=>{const r=await fetch(`film/${h.s.id}${light&&fmt==='mp4'?'-s':''}.${fmt}`);if(!r.ok)throw 0;const n=+r.headers.get('content-length')||3e6,rd=r.body.getReader(),c=[];let g=0;for(;;){const{done,value}=await rd.read();if(done)break;c.push(value);g+=value.length;tick?.(Math.min(.99,g/n))}
   const v=document.createElement('video');v.muted=v.playsInline=true;v.preload='auto';v.src=URL.createObjectURL(new Blob(c,{type:'video/'+fmt}));
   await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=no;setTimeout(no,15e3);v.load()});
   // iOS shows no frame until a muted video has played once
   try{await v.play();v.pause()}catch{}
   h.v=v;v.className=h.el.className;v.style.cssText=h.im.style.cssText;screen.append(v);h.el=v;h.im.remove();dirty=true})().catch(()=>{})}
 const pct=$('#pct'),cover=$('#load');let opened=false;
 const open=()=>{if(!opened){opened=true;cover.classList.add('open');setTimeout(()=>cover.remove(),1400);light?load(1):(async()=>{for(let i=1;i<N;i++){const near=[at,at+1,...stages.keys()].find(k=>k<N&&!shots[k].p);if(near===undefined)break;await load(near)}})()}};
 let seen;try{seen=sessionStorage.seen;sessionStorage.seen=1}catch{}
 let at=0,dirty=true,tops=[],ends=[];
 if(seen||scrollY>50||location.hash)cover.remove(),open();
 cover.onclick=open;setTimeout(open,9000);load(0,p=>pct.textContent=Math.round(p*100)).then(()=>{pct.textContent=100;setTimeout(open,250)});
 const measure=()=>{tops=items.map(l=>l.offsetTop+list.offsetTop);ends=items.map((l,i)=>tops[i]+l.offsetHeight);dirty=true};
 addEventListener('resize',measure);new ResizeObserver(measure).observe(list);measure();
 const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));let y=scrollY,last='';
 function frame(){
  requestAnimationFrame(frame);
  const ty=scrollY,d=ty-y;if(Math.abs(d)>innerHeight*3)y=ty;else y+=d*.16;if(Math.abs(d)<.4)y=ty;
  hd.classList.toggle('solid',ty>ends[N-1]-80);
  if(y===ty&&!dirty&&last===ty+'')return;last=ty+'';dirty=false;
  if(ty>ends[N-1]+innerHeight)return;
  const vh=innerHeight,mid=y;let i=0;while(i<N-1&&mid>=tops[i+1]-vh*.5)i++;
  if(i!==at){at=i;load(i);load(i+1);if(light)load(i+2);const s=stages[i];$('#wb-place').textContent=s.place;$('#wb-state').textContent=s.state;$('#wb-day').textContent=s.day;sound(i)}
  stages.forEach((s,k)=>{
   const a=tops[k]-(k?vh*.5:0),b=k<N-1?tops[k+1]-vh*.5:ends[k]-vh,p=cl((y-a)/(b-a)),h=shots[k];
   ticks[k].firstChild.style.setProperty('--p',p);k===i?ticks[k].setAttribute('aria-current','step'):ticks[k].removeAttribute('aria-current');
   // incoming shot fades over the outgoing one
   const inn=k?cl((y-a)/(vh*.22)):1,on=k===i||(k===i-1&&cl((y-(tops[i]-vh*.5))/(vh*.22))<1);
   h.el.style.opacity=on?(k===i?inn:1):0;h.el.style.zIndex=k===i?1:0;h.el.style.visibility=on?'visible':'hidden';
   if(on){const f=s.focus;h.el.style.objectPosition=innerWidth<innerHeight?`${f[0]+(f[1]-f[0])*p}% 50%`:'50% 50%';
    h.want=p;if(h.v&&!h.v.seeking){const t=p*(h.v.duration-.045);if(Math.abs(t-h.v.currentTime)>.012)h.v.currentTime=t}}
   const say=says[k],o=(k?cl((p-.1)/.12):1)*(k<N-1?cl((.9-p)/.1):1);say.style.setProperty('--o',o);say.style.setProperty('--y',k&&p<.5?1-o:-(1-o));say.style.setProperty('--v',o>.01?'visible':'hidden');
  });
  const h=shots[i];if(h.v&&(h.v.seeking||Math.abs(h.want*(h.v.duration-.045)-h.v.currentTime)>.02))dirty=true;
 }
 frame();
 // sound: made in the browser from filtered noise, off until asked
 let ac,gain,lp,osc,og,onn=false;const snd=$('#snd');
 const mood={hero:[420,.05,0],pack:[700,.05,0],rail:[260,.16,48],lift:[520,.08,62],ocean:[620,.15,0],arrive:[340,.09,55],yard:[480,.07,58],clear:[300,.09,44],ware:[240,.06,92],deliver:[520,.03,0]};
 function sound(i){if(!onn)return;const m=mood[stages[i].id],t=ac.currentTime;lp.frequency.setTargetAtTime(m[0],t,.6);gain.gain.setTargetAtTime(m[1],t,.6);og.gain.setTargetAtTime(m[2]?.035:0,t,.6);if(m[2])osc.frequency.setTargetAtTime(m[2],t,.4)}
 snd.onclick=()=>{onn=!onn;snd.textContent=onn?'Sound on':'Sound off';snd.setAttribute('aria-pressed',onn);
  if(!ac){ac=new AudioContext;const b=ac.createBuffer(1,ac.sampleRate*6,ac.sampleRate),c=b.getChannelData(0);let q=0;for(let k=0;k<c.length;k++){q=q*.97+(Math.random()*2-1)*.1;c[k]=q*2.2*(.7+.3*Math.sin(k/c.length*Math.PI*4))}const n=ac.createBufferSource();n.buffer=b;n.loop=true;lp=ac.createBiquadFilter();gain=ac.createGain();gain.gain.value=0;n.connect(lp).connect(gain).connect(ac.destination);n.start();osc=ac.createOscillator();osc.type='triangle';og=ac.createGain();og.gain.value=0;osc.connect(og).connect(ac.destination);osc.start()}
  onn?(ac.resume(),sound(at)):ac.suspend()};
}
