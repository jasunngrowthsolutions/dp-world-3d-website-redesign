// Scrolls like a thumb on a phone and looks at every drawn frame: no empty frames, no steps backwards.
// node tests/scroll.cjs http://127.0.0.1:4180/
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:390,height:700},deviceScaleFactor:1,hasTouch:true,isMobile:true});await p.goto(process.argv[2]||'http://127.0.0.1:4180/');await p.waitForFunction(()=>document.documentElement.classList.contains('ready'),null,{timeout:80000});await p.waitForTimeout(500);
const r=await p.evaluate(()=>new Promise(done=>{const c=document.querySelector('#world'),k=document.createElement('canvas');k.width=k.height=24;const x=k.getContext('2d',{willReadFrequently:true}),e=document.querySelector('#journey');let n=0,black=0,sizes=0,W=c.width,back=0,last=-9,prev=null,jump=0;const y0=scrollY,H=(e.offsetHeight-innerHeight)*.1/1;
 const T0=performance.now();const f=()=>{const s=performance.now()-T0;scrollTo({top:y0+H*Math.min(1,s/14000)*2.2,behavior:'instant'});
 requestAnimationFrame(()=>{x.drawImage(c,0,0,24,24);const d=x.getImageData(0,0,24,24).data;let m=0;for(let i=0;i<d.length;i+=4)m+=d[i]+d[i+1]+d[i+2];m/=24*24*3;if(m<3)black++;if(prev!==null&&Math.abs(m-prev)>25)jump++;prev=m;if(c.width!==W){sizes++;W=c.width}const t=window.__live.info().t;if(t!==undefined){if(t<last-1e-6)back++;last=t}n++;s<20000?f():done({frames:n,empty:black,brightnessJumps:jump,pictureSizeChanges:sizes,stepsBack:back})})};f()}));
console.log(JSON.stringify(r));await b.close();process.exit(r.empty||r.stepsBack?1:0)})()
