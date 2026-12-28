# Makes every surface texture for the live journey from noise. python tools/make_textures.py site/live
import numpy as np,sys,os
from PIL import Image,ImageDraw,ImageFont,ImageFilter
O=sys.argv[1]; R=np.random.default_rng(4)
def tile(h,w,beta,seed,ax=1.,ay=1.,lo=0):
    r=np.random.default_rng(seed); fy=np.fft.fftfreq(h)*h*ay; fx=np.fft.fftfreq(w)*w*ax; k=np.hypot(*np.meshgrid(fy,fx,indexing='ij')); k[0,0]=1
    f=np.fft.fft2(r.normal(size=(h,w)))*k**(-beta/2); f[k<lo]=0; f[0,0]=0; n=np.real(np.fft.ifft2(f)); n=(n-n.mean())/n.std(); return n
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def normal(h,s):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; n=np.dstack([-gx,gy,np.ones_like(h)]); return n/np.linalg.norm(n,axis=2,keepdims=True)
def save(a,name,q=88): Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(f'{O}/{name}',quality=q)
# noise: cloud fbm, second fbm, water slope xy
N=512; c1=tile(N,N,3.0,1,lo=2); c2=tile(N,N,2.4,2,lo=3); w=tile(N,N,2.6,3,ax=1,ay=.7,lo=4); wn=normal(w,1.3)
Image.fromarray((np.clip(np.dstack([c1*.17+.5,c2*.17+.5,wn[...,0]*.5+.5,wn[...,1]*.5+.5]),0,1)*255).astype('uint8')).save(f'{O}/noise.png',optimize=True)
# container atlas 2048x1344: side 0-440, roof 448-860, door 0-440 x 872-1340, front wall 448-888
W,H=2048,1344; h=np.zeros((H,W)); alb=np.ones((H,W,3))*.93; rough=np.ones((H,W))*.5
X=np.arange(W)
def corr(x,per): t=(x%per)/per; return np.interp(t,[0,.2,.5,.7,1],[0,1,1,0,0])
px=2048/12.19
h[0:440]+=corr(X,px*.28)[None]*6; h[448:860]+=corr(X,px*.42)[None]*2.5
h[872:1340,448:888]+=corr(np.arange(440),px*.30)[None]*5
fr=[(0,0,2048,26),(0,412,2048,440),(0,0,26,440),(2022,0,2048,440),(0,448,2048,462),(0,846,2048,860),(0,448,26,860),(2022,448,2048,860)]
for x0 in(0,448): fr+=[(x0,872,x0+440,894),(x0,1312,x0+440,1340),(x0,872,x0+24,1340),(x0+416,872,x0+440,1340)]
for a,b,c,d in fr: h[b:d,a:c]=8
# doors: panels, gap, lock rods, handles, hinges
D=np.zeros((468,440)); D[:, 216:224]=-6
for a in(60,120,310,370): D[24:440,a:a+9]=9
for a in(60,120,310,370):
    for y in(40,140,330,425): D[y:y+10,a-9:a+18]=12
for a in(50,300): D[250:262,a:a+90]=11
for y in(60,170,280,400): D[y:y+16,24:36]=9; D[y:y+16,404:416]=9
for y in(130,230,330): D[y:y+3,30:210]-=2; D[y:y+3,230:410]-=2
h[872:1340,0:440]=np.maximum(h[872:1340,0:440],0)+D
big=tile(H,W,2.4,5); fine=tile(H,W,1.6,6); streak=tile(H,W,2.2,7,ax=.07,ay=1.6)
h+=fine*.18+sm(1.6,2.4,big)*-1.2
edge=np.zeros((H,W))
for a,b,c,d in fr: edge[b:d,a:c]=1
edge=np.asarray(Image.fromarray((edge*255).astype('uint8')).filter(ImageFilter.GaussianBlur(9)))/255
rust=sm(1.95,2.7,fine*.7+streak*.75+edge*1.0+big*.3)
rc=np.dstack([.42+.08*fine*.3,.20+.03*big*.3,.10+0*big])
dirt=sm(-.4,2.4,streak+big*.5)*.34
alb*=(1-dirt)[...,None]*np.array([1,.985,.96])
v=np.zeros((H,W)); v[0:440]=sm(300,440,np.arange(440))[:,None]; v[872:1340]=sm(300,468,np.arange(468))[:,None]; alb*=(1-v*.32)[...,None]
occ=1-.30*(1-np.clip(h/6,0,1))*(np.arange(H)<440)[:,None]; alb*=occ[...,None]
# lettering: invented code, no operator
im=Image.new('L',(W,H),0); dr=ImageDraw.Draw(im); f=lambda s:ImageFont.truetype([p for p in('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') if os.path.exists(p)][0],s)
dr.text((1660,52),'JGSU 202701 4',font=f(40),fill=235); dr.text((1880,104),'45G1',font=f(34),fill=235)
dr.text((236,908),'JGSU 202701 4',font=f(20),fill=235); dr.text((340,934),'45G1',font=f(18),fill=235)
for i,t in enumerate(('MAX GROSS 32500 KG','TARE 3900 KG','NET 28600 KG','CU CAP 76.3 CU M')): dr.text((238,970+i*18),t,font=f(12),fill=220)
L=np.asarray(im)/255.*(1-rust*.8)*(1-.35*sm(.6,1.6,fine)); L3=L[...,None]
alb=alb*(1-rust[...,None])+rc*rust[...,None]
# mask channel in alpha-like second map: R=paint mask, G=rough, B=letter
rough=np.clip(.42+.10*big*.4+rust*.45+dirt*.35,.2,1)
save(alb,'box.jpg',86); save(np.dstack([1-rust,rough,L]),'box-m.jpg',86); save(normal(h,.42)*.5+.5,'box-n.jpg',90)
# ground: worn wet concrete, tiling
G=1024; g=tile(G,G,2.2,11); g2=tile(G,G,1.3,12); cr=np.abs(tile(G,G,2.8,13)); crack=sm(.02,.0,cr)*sm(.2,1.2,tile(G,G,3,14))
a=.50+g*.045+g2*.03; a-=crack*.18
J=np.zeros((G,G)); J[:5]=1; J[:,:5]=1; J[512:517]=1; J[:,512:517]=1; a-=J*.16
pud=sm(.25,1.0,tile(G,G,3.0,15)); pud=pud*0
save(np.dstack([a,a*.985,a*.95]),'ground.jpg',82); save(np.dstack([pud,np.clip(.92-pud*.84+g2*.02,.05,1),a*0]),'ground-m.jpg',82); save(normal(g2*.5*(1-pud)-J*2-crack*3,.5)*.5+.5,'ground-n.jpg',82)
# carton
C=512; k=tile(C,C,1.4,21,ay=.3); base=np.array([.70,.52,.33])*(1+k*.035)[...,None]*(1-.18*sm(190,256,np.abs(np.arange(C)-256))[:,None,None])*(1-.14*sm(200,256,np.abs(np.arange(C)-256))[None,:,None])
base[:,232:280]=base[:,232:280]*.4+np.array([.82,.70,.50])*.6
im=Image.fromarray((np.clip(base,0,1)*255).astype('uint8')); d=ImageDraw.Draw(im); d.rectangle((310,300,460,400),fill=(236,234,226))
for i in range(26): x=320+i*5; d.rectangle((x,350,x+R.integers(1,4),390),fill=(30,30,30))
for i in range(3): d.rectangle((320,310+i*12,320+R.integers(60,130),314+i*12),fill=(70,70,70))
im.save(f'{O}/carton.jpg',quality=84)
