// Shared shader code: sky, sea, rain, final picture.
export const SKY=/*glsl*/`
uniform vec3 uSun,cZen,cHor,cSun,cCloud;uniform float uCloud,uStar,uFlash,uT;uniform vec3 uFlashDir;uniform sampler2D tN;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
vec3 skyBase(vec3 d){float h=max(d.y,0.);vec3 c=mix(cHor,cZen,1.-exp(-h*3.6));float s=max(dot(d,uSun),0.);
 c+=cSun*(pow(s,5.)*.22*exp(-h*2.)+pow(s,48.)*.55+pow(s,400.)*1.2);
 float f=max(dot(d,uFlashDir),0.);c+=vec3(.55,.68,1.)*uFlash*(.25+1.6*pow(f,6.));return c;}
vec4 clouds(vec3 d){if(d.y<.005)return vec4(0.);vec2 u=d.xz/(d.y+.16)*.075+vec2(uT*.0016,uT*.0006);
 float a=texture2D(tN,u).r*.6+texture2D(tN,u*2.7+.3).g*.28+texture2D(tN,u*7.1).g*.12;
 float b=texture2D(tN,u+uSun.xz*.03).r*.6+texture2D(tN,(u+uSun.xz*.03)*2.7+.3).g*.28+.06;
 float lo=mix(.72,.30,uCloud),cov=smoothstep(lo,lo+.22,a)*smoothstep(.0,.14,d.y);
 float lit=clamp(.5+(a-b)*3.2,0.,1.),s=max(dot(d,uSun),0.);
 vec3 c=mix(cCloud*.42,cCloud,lit)+cSun*(pow(s,8.)*.5*lit+pow(s,40.)*.6*(1.-cov));
 float f=max(dot(d,uFlashDir),0.);c+=vec3(.6,.72,1.)*uFlash*(.12+2.4*pow(f,8.))*(.35+a);return vec4(c,cov);}
vec3 skyFull(vec3 d){vec3 c=skyBase(d);float s=max(dot(d,uSun),0.);
 if(uStar>.01){vec3 q=floor(d*190.);float r=h31(q);c+=vec3(.8,.9,1.)*step(.9965,r)*uStar*smoothstep(.02,.3,d.y)*(.4+.6*sin(uT*2.+r*900.));}
 c+=cSun*smoothstep(.99955,.9998,s)*22.;vec4 k=clouds(d);return mix(c,k.rgb,k.a);}`;
export const domeV=`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`;
export const domeF=`varying vec3 vD;uniform vec3 cLow;uniform float uEnv;${SKY}
void main(){vec3 d=normalize(vD);vec3 c=skyFull(vec3(d.x,max(d.y,.0),d.z));if(uEnv>.5){c=min(c,vec3(9.));c=mix(c,cLow,smoothstep(.02,-.12,d.y));}gl_FragColor=vec4(c,1.);}`;
// waves: direction xy, length, share of height
export const WAVES=[[-1,.12,170,.34],[-.86,-.42,104,.27],[-.72,.62,63,.17],[-.98,.3,38,.105],[-.5,-.8,23,.06],[-.8,.7,14,.035],[-.3,.95,8.5,.02]];
const WG=`vec4 W[7];void setW(){${WAVES.map((w,i)=>{const l=Math.hypot(w[0],w[1]);return `W[${i}]=vec4(${(w[0]/l).toFixed(4)},${(w[1]/l).toFixed(4)},${(6.28318/w[2]).toFixed(6)},${w[3].toFixed(3)});`}).join('')}}`;
export const seaV=`uniform float uAmp,uT,uFlow;varying vec2 vP;varying vec3 vW;varying float vH;${WG}
void main(){setW();vec3 p=position;p.xz+=cameraPosition.xz;p.x=p.x;vec2 q=p.xz+vec2(uFlow,0.);vP=q;float r=length(position.xz);vec3 o=vec3(0.);
 for(int i=0;i<7;i++){float L=6.28318/W[i].z,f=1.-smoothstep(L*9.,L*26.,r);float a=uAmp*W[i].w*f,ph=dot(W[i].xy,q)*W[i].z-sqrt(9.81*W[i].z)*uT;o.y+=a*sin(ph);o.xz+=W[i].xy*a*cos(ph)*1.0;}
 vH=o.y;p+=o;p.y+=-4.;vec4 w=vec4(p,1.);vW=p;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const seaF=`uniform float uAmp,uFlow,uWake,uStorm,uFog;uniform vec3 cDeep,cFog,uLamp;uniform vec2 uShip;varying vec2 vP;varying vec3 vW;varying float vH;${SKY}${WG}
float half_(float x){float t=(x+150.)/300.;float w=t<.62?1.:max(0.,1.-pow((t-.62)/.36,1.7));if(t<.1)w*=.55+4.5*t;return (t<0.||t>.98)?0.:w*22.;}
void main(){setW();vec3 V=cameraPosition-vW;float D=length(V);V/=D;vec2 g=vec2(0.);float J=1.;
 for(int i=0;i<7;i++){float L=6.28318/W[i].z,f=1.-smoothstep(L*9.,L*30.,D);float ph=dot(W[i].xy,vP)*W[i].z-sqrt(9.81*W[i].z)*uT,a=uAmp*W[i].w*W[i].z*f;g+=W[i].xy*a*cos(ph);J-=a*sin(ph)*1.15;}
 float far=smoothstep(60.,1500.,D),rip=mix(.10,.24,uStorm);vec2 u=vP*.021;
 vec2 n=(texture2D(tN,u+uT*vec2(.011,.004)).ba-.5)*1.3+(texture2D(tN,u*3.7+uT*vec2(-.02,.027)).ba-.5)*1.1*(1.-far*.7)+(texture2D(tN,u*13.+uT*vec2(.05,.03)).ba-.5)*.9*(1.-smoothstep(15.,260.,D));
 n*=mix(1.,.55,far);vec3 N=normalize(vec3(-g.x-n.x*rip*2.,1.,-g.y-n.y*rip*2.));
 float nv=max(dot(N,V),0.02),F=.02+.98*pow(1.-nv,5.);F=mix(F,min(F,.55),far*.5);
 vec3 R=reflect(-V,N);R.y=abs(R.y)+.015;R=normalize(R);vec3 sk=skyBase(R);vec4 k=clouds(normalize(vec3(R.x,max(R.y,.09),R.z)));sk=mix(sk,k.rgb,k.a*.85);
 float sp=max(dot(R,uSun),0.);sk+=cSun*(pow(sp,900.)*26.+pow(sp,130.)*1.9)*step(.0,uSun.y);
 float sss=smoothstep(-.2,1.,vH/max(uAmp,.6))*(.35+.65*pow(max(dot(-V,uSun),0.),2.));
 vec3 body=cDeep*(.7+.5*nv)+cDeep*vec3(.6,1.7,1.5)*sss*1.8+vec3(.5,.7,.9)*uFlash*.05;
 vec3 c=mix(body,sk,F);
 // foam: breaking crests, hull line, stern wake
 float fn=texture2D(tN,vP*.045).g*.55+texture2D(tN,vP*.19+uT*.01).g*.45,fine=texture2D(tN,vP*.7).g;
 float fo=smoothstep(.52,.05,J+ (fn-.5)*1.3)*uStorm;fo+=smoothstep(.60,.74,fn*.8+fine*.25)*uStorm*.35*smoothstep(.95,.5,J);
 vec2 s=vW.xz-uShip;float hb=half_(s.x),d=abs(s.y)-hb;
 float hull=(hb>0.)?smoothstep(7.+10.*uStorm*fn,0.,d):0.;fo+=hull*smoothstep(.28,.62,fn+hull*.25)*uWake;
 float back=-150.-s.x;if(back>0.){float w=17.+back*.07;fo+=smoothstep(w,w*.45,abs(s.y))*smoothstep(.33,.66,fn+.18*exp(-back*.004))*exp(-back*.0028)*uWake*.95;}
 float arm=abs(abs(s.y)-(3.+(148.-s.x)*.30));fo+=smoothstep(9.,0.,arm)*step(s.x,146.)*smoothstep(.42,.7,fn)*exp(-(148.-s.x)*.007)*uWake*.8;
 fo=clamp(fo,0.,1.)*(.55+.45*fine*1.6);
 vec3 fc=(cHor*.55+cZen*.5+cSun*max(uSun.y,0.)*.8+vec3(.5,.6,.8)*uFlash*.7);c=mix(c,fc,clamp(fo,0.,.92));
 float fg=1.-exp(-pow(D*uFog,1.35));vec3 fgc=skyBase(normalize(vec3(-V.x,.012,-V.z)));gl_FragColor=vec4(mix(c,mix(cFog,fgc,.75),fg),1.);}`;
export const rainV=`attribute vec4 aS;uniform float uT,uRain;uniform vec3 uWind;varying float vA;
void main(){vec3 B=vec3(46.,34.,46.);vec3 v=vec3(uWind.x,-26.-6.*aS.w,uWind.z);vec3 p=aS.xyz*B+v*uT;p=mod(p-cameraPosition+B*.5,B)-B*.5+cameraPosition;
 p+=normalize(v)*position.y*(.55+.5*aS.w);vec4 m=viewMatrix*vec4(p,1.);m.x+=position.x*.011*(1.+.02*-m.z);vA=uRain*smoothstep(.6,3.,-m.z)*smoothstep(26.,8.,-m.z)*step(aS.w,uRain);gl_Position=projectionMatrix*m;}`;
export const rainF=`uniform vec3 cRain;varying float vA;void main(){gl_FragColor=vec4(cRain,vA*.34);}`;
export const sprayV=`attribute vec4 aS;uniform float uT,uOn,uPx;uniform vec3 uBow;varying float vA;varying float vR;
void main(){float per=3.4,t=fract(uT/per+floor(aS.w*3.)/3.+aS.x*.10),s=t*per;float side=aS.y>.5?1.:-1.;vec3 v=vec3(-4.-14.*aS.z,9.+13.*fract(aS.w*7.),side*(5.+15.*aS.x));
 vec3 p=uBow+vec3(-aS.z*26.,0.,side*(2.+aS.z*13.))+v*s+vec3(-9.*s,-5.2*s*s,0.);vec4 m=viewMatrix*vec4(p,1.);vR=aS.w;vA=uOn*smoothstep(0.,.05,t)*smoothstep(.95,.35,t)*step(-4.,p.y);gl_PointSize=min(uPx*(.5+7.5*t)*(.35+aS.z)/max(-m.z,1.),260.);gl_Position=projectionMatrix*m;}`;
export const sprayF=`uniform sampler2D tN;uniform vec3 cSpray;varying float vA,vR;void main(){vec2 q=gl_PointCoord-.5;float r=length(q);float a=smoothstep(.5,.0,r)*smoothstep(.38,.72,texture2D(tN,gl_PointCoord*.22+vR*7.).g+.30*(1.-r*2.));gl_FragColor=vec4(cSpray,a*vA*.17);}`;
export const fsV=`varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const downF=`varying vec2 vU;uniform sampler2D tA;uniform vec2 uTx;uniform float uFirst;void main(){vec3 c=vec3(0.);float ws=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w0=1.;vec3 s=texture2D(tA,vU+vec2(x,y)*uTx*1.2).rgb;if(uFirst>.5){float l=max(max(s.r,s.g),s.b);s=min(s,vec3(12.))*smoothstep(1.5,3.2,l);w0=4./(3.+l);}float w=(x==0?2.:1.)*(y==0?2.:1.)*w0;c+=s*w;ws+=w;}gl_FragColor=vec4(c/ws,1.);}`;
export const upF=`varying vec2 vU;uniform sampler2D tA,tB;uniform vec2 uTx;void main(){vec3 c=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)c+=texture2D(tA,vU+vec2(x,y)*uTx).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(texture2D(tB,vU).rgb+c/16.,1.);}`;
export const outF=`varying vec2 vU;uniform sampler2D tA,tB,tN;uniform float uT,uDrop,uExp,uFade,uAspect,uBloom,uGrain;
vec3 aces(vec3 v){v*=.62;v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;v=a/b;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 drops(vec2 u,float n,float sp){u*=n;u.y+=uT*sp*0.;vec2 i=floor(u),f=fract(u)-.5;float r=h21(i);float life=fract(r*7.+uT*(.10+.18*r));vec2 c=(vec2(h21(i+3.1),h21(i+7.7))-.5)*.55;c.y-=life*life*sp;vec2 q=f-c;q.y*=.82;float R=.08+.20*r;float m=smoothstep(R,R*.35,length(q))*step(.78,r)*smoothstep(0.,.05,life)*smoothstep(1.,.7,life);return q*m*3.2;}
void main(){vec2 u=vU;if(uDrop>.01){vec2 a=vec2(u.x*uAspect,u.y);vec2 o=drops(a,7.,.35)+drops(a+4.3,15.,.12)*.6;u-=o*uDrop*.03;}
 vec3 c=texture2D(tA,u).rgb+texture2D(tB,u).rgb*uBloom;vec2 q=vU-.5;c*=1.-dot(q,q)*.62;c=aces(c*uExp);c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(.41666))-.055,step(.0031308,c));
 c+=(h21(gl_FragCoord.xy+fract(uT)*91.)-.5)*uGrain;gl_FragColor=vec4(c*(1.-uFade),1.);}`;
