// Flicker score at phone size: plays short runs of tiny scroll steps and measures light that jumps up and down between frames.
// node tests/flicker.cjs http://127.0.0.1:4180/   [scroll step]  (lower is steadier)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});await p.goto((process.argv[2]||'http://127.0.0.1:4180/')+'?hold');await p.waitForFunction(()=>window.__live,null,{timeout:60000});
const step=+(process.argv[3]||.006);let sum=0;const T=[-1.6,.6,2.3,4.2,5.5,11,12.4,14.2,16.2];
for(const t0 of T){const r=await p.evaluate(([t0,step])=>{const c=document.querySelector('#world'),w=390,h=844,k=document.createElement('canvas');k.width=w;k.height=h;const x=k.getContext('2d',{willReadFrequently:true}),F=[];
 for(let i=0;i<8;i++){window.__live.set(t0+i*step,8+i/60);x.drawImage(c,0,0,w,h);const d=x.getImageData(0,0,w,h).data,g=new Float32Array(w*h);for(let j=0;j<g.length;j++)g[j]=.3*d[j*4]+.59*d[j*4+1]+.11*d[j*4+2];F.push(g)}
 let s=0,big=0,n=0;for(let i=1;i<7;i++)for(let j=0;j<w*h;j++){const a=F[i][j]-F[i-1][j],b=F[i+1][j]-F[i][j];if(a*b<0){const m=Math.min(Math.abs(a),Math.abs(b));s+=m;if(m>12)big++}n++}const hm=x.createImageData(w,h);for(let j=0;j<w*h;j++){let m=0;for(let i=1;i<7;i++){const a=F[i][j]-F[i-1][j],b=F[i+1][j]-F[i][j];if(a*b<0)m+=Math.min(Math.abs(a),Math.abs(b))}hm.data[j*4]=m*5;hm.data[j*4+1]=F[3][j]*.4;hm.data[j*4+2]=F[3][j]*.4;hm.data[j*4+3]=255}x.putImageData(hm,0,0);return[s/n,big/n*100,k.toDataURL('image/png')]},[t0,step]);sum+=r[0];if(process.env.MAP)require('fs').writeFileSync(process.env.MAP+'_'+t0+'.png',Buffer.from(r[2].split(',')[1],'base64'));console.log(String(t0).padStart(5),'flicker',r[0].toFixed(3),'strong spots',r[1].toFixed(2)+'%')}
console.log('average',(sum/T.length).toFixed(3));await b.close()})()
