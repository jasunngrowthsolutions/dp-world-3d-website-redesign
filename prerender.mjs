// Writes the journey and services from site/data.js into site/index.html, so both read without scripts.
import fs from 'fs';import {stages,services} from './site/data.js';
const A=stages.map((s,i)=>`<li id="${i?s.id==='pack'?'stage-pack':s.id:'start'}"><img src="img/${s.id}.jpg" alt="${s.alt}" width="1280" height="720" ${i?'loading="lazy"':''}><div class="say"><h${i?2:1}>${s.h}</h${i?2:1}><p>${s.p}</p>${s.more?`<details><summary>How it works</summary><ul>${s.more.map(m=>`<li>${m}</li>`).join('')}</ul></details>`:''}</div></li>`).join('');
const B=services.map(s=>`<article><img src="img/${s.img}.jpg" alt="" loading="lazy" width="1280" height="720"><details name="svc"><summary><h3>${s.n}</h3><p>${s.s}</p><span class="pm"></span></summary><div class="in"><ul>${s.d.map(x=>`<li>${x}</li>`).join('')}</ul><a class="btn" href="#${s.go}">See it in the film</a></div></details></article>`).join('');
const f=new URL('./site/index.html',import.meta.url);let h=fs.readFileSync(f,'utf8');
h=h.replace(/(<ol id="stages">)[\s\S]*?(<\/ol>\s*<div id="waybill")/,(_,a,b)=>a+A+b).replace(/(<div id="svc">)[\s\S]*?(<\/div>\s*<\/section>\s*<section id="plan")/,(_,a,b)=>a+B+b);fs.writeFileSync(f,h);
