// Plays the MP4 film while scrolling. Needs a browser with H.264: CHROME=/path/to/chrome node tests/film.cjs [width height]
const {chromium}=require('playwright');const [w=1440,h=810]=process.argv.slice(2).map(Number);
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const p=await b.newPage({viewport:{width:w,height:h}});const got=[];p.on('pageerror',e=>{console.log('ERR',e.message);process.exitCode=1});p.on('request',r=>/film\//.test(r.url())&&got.push(r.url().split('/').pop()));
await p.goto('http://127.0.0.1:4180/');await p.waitForTimeout(2500);console.log('after opening:',got.join(' '));let bad=0;
const tops=await p.evaluate(()=>[...document.querySelector('#stages').children].map(l=>l.getBoundingClientRect().top+scrollY));
for(let i=0;i<tops.length;i++){for(const f of [.6,1.1]){await p.evaluate(y=>scrollTo(0,y),tops[i]+h*f*(i?1:.5));await p.waitForTimeout(700)}
 let r;for(let t=0;t<20;t++){r=await p.evaluate(()=>{const v=[...document.querySelectorAll('#screen video')].find(v=>v.style.zIndex==='1');return v&&{w:v.videoWidth,t:+v.currentTime.toFixed(2),ready:v.readyState}});if(r&&r.t>0&&r.ready>1)break;await p.waitForTimeout(300)}
 const ok=r&&r.t>0&&r.ready>1;bad+=!ok;console.log(ok?'ok  ':'FAIL','scene',i+1,JSON.stringify(r));if(process.env.SHOTS&&[3,8,9].includes(i))await p.screenshot({path:`${process.env.SHOTS}_${i}.jpg`,type:'jpeg'})}
const ms=await p.evaluate(async()=>{const v=[...document.querySelectorAll('#screen video')].pop(),a=[];for(let k=1;k<25;k++){const s=performance.now();v.currentTime=k*.19;await new Promise(r=>v.onseeked=r);a.push(performance.now()-s)}a.sort((x,y)=>x-y);return a[12]});
console.log('files:',got.join(' '));console.log('middle seek time',Math.round(ms),'ms');console.log(bad?bad+' failed':'all scenes play');await b.close();process.exit(bad||process.exitCode?1:0)})()
