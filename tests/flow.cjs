const {chromium}=require('playwright'),fs=require('fs');const axe=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
fs.mkdirSync('tests/out',{recursive:true});(async()=>{setTimeout(()=>{console.log('TIMEOUT');process.exit(1)},110000);const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});const U='http://127.0.0.1:4180/';let ok=0,bad=0;const T=(n,c,x='')=>{c?ok++:bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
const p=await b.newPage({viewport:{width:1280,height:800}});p.on('pageerror',e=>T('no page error',false,e.message));await p.goto(U);await p.waitForTimeout(2500);
const set=async o=>{for(const k in o)await p.fill('#'+k,String(o[k]))};
await p.evaluate(()=>document.querySelector('#packform').scrollIntoView());await p.waitForTimeout(1500);
// 40HC 1203x235x269; 60x50x50: 60 along: 20*4*5=400, 50 along: 24*3*5=360
T('pack 400 max',/All 320 fit. Room for 80/.test(await p.textContent('#fit')),await p.textContent('#fit'));
await set({cn:1000});T('needs 3',/400 fit. You need 3/.test(await p.textContent('#fit')),await p.textContent('#fit'));
await set({ck:200});T('weight limit 142',/142 fit. You need 8/.test(await p.textContent('#fit')),await p.textContent('#fit'));
await set({cl:300,cw:300});T('too big',/too big/.test(await p.textContent('#fit')));await set({cl:''});T('blank',/Fill in/.test(await p.textContent('#fit')));
await set({cl:60,cw:50,ch:50,ck:14,cn:320});await p.click('label:has(#s20)');T('20ft',/fit/.test(await p.textContent('#fit')));console.log('   ',await p.textContent('#fit'));
await p.click('#door');T('door label',(await p.textContent('#door'))==='Open the doors');await p.waitForTimeout(1500);await p.screenshot({path:'tests/out/f_closed.jpg',type:'jpeg'});await p.click('#useit');T('load to brief',/320 cartons, 48.0 m³, 4.5 t, 3 × 20 ft/.test(await p.inputValue('#p-load')),await p.inputValue('#p-load'));
await p.click('#cargo button:nth-child(3)');T('route',/Chennai to Yokohama/.test(await p.textContent('#route')));console.log('   ',await p.textContent('#route dl'));await p.waitForTimeout(3000);await p.screenshot({path:'tests/out/f_route.jpg',type:'jpeg'});await p.click('#route .btn');T('brief from',/Chennai/.test(await p.textContent('#brief')));
await p.fill('#p-what','<img src=x onerror=alert(1)>');T('escaped',await p.$eval('#brief',e=>!e.querySelector('img')));
await p.reload();await p.waitForTimeout(800);T('brief kept',/Chennai/.test(await p.inputValue('#p-from')));
await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(500);await p.click('#ticks button:nth-child(5)');await p.waitForTimeout(2500);T('tick to Sail',(await p.textContent('#wb-place'))==='Arabian Sea',await p.textContent('#wb-place'));T('one caption',await p.$$eval('.say',e=>e.filter(x=>+getComputedStyle(x).opacity>.1).length)===1);
await p.click('#ocean summary');await p.waitForTimeout(300);T('details open',await p.$eval('#ocean details',d=>d.open));
await p.click('#svc details:first-child summary',{force:true}).catch(()=>{});await p.evaluate(()=>document.querySelector('#svc details').open=true);await p.click('#svc .btn');await p.waitForTimeout(1500);T('service to film',(await p.textContent('#wb-place'))==='Nhava Sheva, India',await p.textContent('#wb-place'));
await p.evaluate(axe);for(const s of['#pack','#plan','#routes']){await p.evaluate(s=>document.querySelector(s).scrollIntoView(),s);await p.waitForTimeout(500);const r=await p.evaluate(s=>axe.run(s==='#pack'?document:s),s);T('axe '+s,!r.violations.length,JSON.stringify(r.violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary.slice(0,160)])))}
for(const[w,h]of[[360,640],[820,1180],[844,390],[1920,1080]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(500);T('no sideways '+w,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.evaluate(()=>scrollTo(0,innerHeight*7.6));await p.waitForTimeout(1500);await p.screenshot({path:`tests/out/f_${w}.jpg`,type:'jpeg'})}
const r=await b.newContext({reducedMotion:'reduce',viewport:{width:390,height:844}}),q=await r.newPage();await q.goto(U);await q.waitForTimeout(800);T('reduced motion list',await q.$$eval('#stages li .say',e=>e.length===10&&e.every(x=>getComputedStyle(x).visibility==='visible')));
await b.close();console.log(ok,'passed',bad,'failed')})();process.exit(bad?1:0);
