import {geoContains} from 'd3-geo';import * as t from 'topojson-client';import fs from 'fs';
const w=JSON.parse(fs.readFileSync('node_modules/world-atlas/land-110m.json')),land=t.feature(w,w.objects.land);const out=[];const N=15000,g=Math.PI*(3-Math.sqrt(5));
for(let i=0;i<N;i++){const y=1-2*(i+.5)/N,lat=Math.asin(y)*180/Math.PI,lon=((i*g*180/Math.PI)%360+540)%360-180;if(lat>-58&&geoContains(land,[lon,lat]))out.push(+lon.toFixed(1),+lat.toFixed(1))}
fs.writeFileSync('site/data/land.json',JSON.stringify(out));console.log(out.length/2)
