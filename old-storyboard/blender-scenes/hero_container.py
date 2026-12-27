# Storyboard renders: original geometry, no logos. usage: scene.py <shot> <w> <h> <samples> <out>
import bpy, sys, math, random
from mathutils import Vector
shot,W,H,S,out=sys.argv[-5],int(sys.argv[-4]),int(sys.argv[-3]),int(sys.argv[-2]),sys.argv[-1]
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection
def srgb(h):
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return tuple([(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in v]+[1])
def mat(name,color=None,rough=.5,metal=0,emit=None,es=0,objcol=False,dirt=.0,bump=0,scale=3):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if color: b.inputs['Base Color'].default_value=srgb(color)
    if emit: b.inputs['Emission Color'].default_value=srgb(emit); b.inputs['Emission Strength'].default_value=es
    src=None
    if objcol: o=n.new('ShaderNodeObjectInfo'); src=o.outputs['Color']
    if dirt or bump:
        t=n.new('ShaderNodeTexCoord'); g=n.new('ShaderNodeNewGeometry'); nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=scale; nz.inputs['Detail'].default_value=8; nz.inputs['Roughness'].default_value=.65
        l.new(g.outputs['Position'],nz.inputs['Vector'])
        if dirt:
            r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.42; r.color_ramp.elements[1].position=.75
            r.color_ramp.elements[1].color=(dirt,dirt,dirt,1); l.new(nz.outputs['Fac'],r.inputs['Fac'])
            mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; l.new(r.outputs['Color'],mx.inputs[0])
            if src: l.new(src,mx.inputs[6])
            else: mx.inputs[6].default_value=srgb(color)
            mx.inputs[7].default_value=srgb('#3a2c22'); src=mx.outputs[2]
        if bump:
            bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; l.new(nz.outputs['Fac'],bp.inputs['Height']); l.new(bp.outputs['Normal'],b.inputs['Normal'])
    if src: l.new(src,b.inputs['Base Color'])
    return m
M=dict(box=mat('box',rough=.42,objcol=True,dirt=.35,scale=1.2), steel=mat('steel','#c9ced0',.45,dirt=.25,scale=.6), crane=mat('crane','#dfe4e6',.4,dirt=.2,scale=.4),
 dark=mat('dark','#20262a',.5), rubber=mat('rub','#101112',.8), conc=mat('conc','#8d9092',.85,dirt=.25,bump=.15,scale=.25), asph=mat('asph','#3b3f42',.9,dirt=.2,bump=.1,scale=.3),
 hull=mat('hull','#17323d',.4,dirt=.3,scale=.15), red=mat('red','#5a211d',.5,dirt=.3,scale=.2), white=mat('white','#eceeec',.4), deck=mat('deck','#6b3a2c',.7,dirt=.3,scale=.3),
 yellow=mat('yl','#f0b51e',.5), line=mat('line','#e8e6da',.7), carton=mat('cart','#b98d5b',.85,dirt=.1,scale=2), tape=mat('tape','#d9b98a',.35),
 grass=mat('gr','#5d6b3c',1,dirt=.5,bump=.5,scale=.08), gravel=mat('grv','#7d766c',1,dirt=.4,bump=.9,scale=6), glass=mat('gls','#0d1a20',.05), rack=mat('rack','#1f5c78',.45), orange=mat('or','#f2541b',.42), wood=mat('wood','#a07c50',.8),
 lamp=mat('lamp','#ffffff',emit='#ffd9a0',es=60), win=mat('win','#ffffff',emit='#ffe2b0',es=6), tail=mat('tail','#ff2010',emit='#ff2a10',es=20))
def ob(name,verts,faces,m,loc=(0,0,0),rot=(0,0,0),bev=0):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update(); me.materials.append(M[m] if isinstance(m,str) else m)
    o=bpy.data.objects.new(name,me); o.location=loc; o.rotation_euler=rot; col.objects.link(o)
    if bev: d=o.modifiers.new('b','BEVEL'); d.width=bev; d.segments=2
    return o
def box(sx,sy,sz,m,loc,rot=(0,0,0),bev=0):
    x,y,z=sx/2,sy/2,sz/2
    return ob('b',[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,loc,rot,bev)
def cyl(r,h,m,loc,rot=(0,0,0),n=24):
    v=[(r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),s*h/2) for s in(-1,1) for i in range(n)]
    f=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    return ob('c',v,f,m,loc,rot)
def beam(a,b,t,m,t2=None):
    a,b=Vector(a),Vector(b); d=b-a; o=box(d.length,t,t2 or t,m,(a+b)/2); o.rotation_euler=d.to_track_quat('X','Z').to_euler(); return o
# corrugated 40ft container, length X, origin bottom centre
L,Bw,Hh=12.19,2.44,2.6
def cont_mesh():
    vs=[];fs=[]
    def add(v,f): k=len(vs); vs.extend(v); fs.extend([tuple(i+k for i in q) for q in f])
    def bx(cx,cy,cz,sx,sy,sz):
        x,y,z=sx/2,sy/2,sz/2
        add([(cx+a*x,cy+b*y,cz+c*z) for c in(-1,1) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    pr=[];x=-L/2+.15;p=.28
    while x<L/2-.2:
        pr+=[(x,0),(x+.07,.036),(x+.14,.036),(x+.21,0)]; x+=p
    pr.append((L/2-.15,0))
    for s in(-1,1):
        k=len(vs); y0=Bw/2-.045
        for a,d in pr: vs.extend([(a,s*(y0-.0+ -d),.15),(a,s*(y0-d),Hh-.1)])
        for i in range(len(pr)-1):
            q=(k+2*i,k+2*i+2,k+2*i+3,k+2*i+1); fs.append(q if s<0 else q[::-1])
        for z,h in((.08,.16),(Hh-.06,.12)): bx(0,s*(Bw/2-.04),z,L,.08,h)
        for e in(-1,1): bx(e*(L/2-.08),s*(Bw/2-.08),Hh/2,.16,.16,Hh)
        for z in(.06,Hh-.06):
            for e in(-1,1): bx(e*(L/2-.085),s*(Bw/2-.085),z,.18,.18,.125)
    bx(0,0,Hh-.05,L-.2,Bw-.1,.05); bx(0,0,.12,L-.2,Bw-.1,.06)
    bx(-L/2+.08,0,Hh/2,.05,Bw-.2,Hh-.2); 
    for s in(-1,1):
        bx(L/2-.06,s*.58,Hh/2,.05,1.1,Hh-.3)
        for r in(.3,.85): bx(L/2-.01,s*r,Hh/2,.05,.045,Hh-.35)
    me=bpy.data.meshes.new('cont'); me.from_pydata(vs,[],fs); me.materials.append(M['box']); return me
CM=cont_mesh()
MUT=['#4d2a28','#2a3f52','#2f4f63','#3b6275','#7f888b','#4b5459','#24483f','#949b9b','#39393b','#1f3447','#27465a','#aeb4b3','#2d5862']
HERO='#ff5a1c'
def cont(x,y,z,c=None,rz=0,loc=None):
    o=bpy.data.objects.new('k',CM); o.location=(x,y,z); o.rotation_euler=(0,0,rz); o.color=srgb(c or random.choice(MUT)); col.objects.link(o); return o
def sky(elev,rot,strength=.25,night=False,color='#0a1420'):
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; n=w.node_tree.nodes; bg=next(x for x in n if x.type=='BACKGROUND')
    if night: bg.inputs[0].default_value=srgb(color); bg.inputs[1].default_value=strength; return
    t=n.new('ShaderNodeTexSky')
    for k in('MULTIPLE_SCATTERING','NISHITA'):
        try: t.sky_type=k;break
        except Exception: pass
    t.sun_elevation=math.radians(elev); t.sun_rotation=math.radians(rot); t.sun_size=math.radians(1.2); t.sun_intensity=.6
    for k,v in(('dust_density',2.2),('aerosol_density',2.2)):
        if hasattr(t,k): setattr(t,k,v)
    w.node_tree.links.new(t.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=strength
def cam(p,t,lens=35,f=None):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.clip_end=20000; o=bpy.data.objects.new('c',c); o.location=p; o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler(); col.objects.link(o); sc.camera=o
    if f: c.dof.use_dof=True; c.dof.focus_distance=(Vector(t)-Vector(p)).length; c.dof.aperture_fstop=f
def area(loc,tgt,size,e,c='#ffffff',sy=None):
    d=bpy.data.lights.new('a','AREA'); d.energy=e; d.size=size; d.color=srgb(c)[:3]
    if sy: d.shape='RECTANGLE'; d.size_y=sy
    o=bpy.data.objects.new('a',d); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); col.objects.link(o)
def sea(z=0,size=2400,deep='#0b3440',wave=1.0,rough=.09,sx=0,sy=0):
    N=2; o=ob('sea',[(-size+sx,-size+sy,z),(size+sx,-size+sy,z),(size+sx,size+sy,z),(-size+sx,size+sy,z)],[(0,1,2,3)],'white')
    m=bpy.data.materials.new('sea'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=srgb(deep); b.inputs['Roughness'].default_value=rough; b.inputs['IOR'].default_value=1.33
    g=n.new('ShaderNodeNewGeometry'); prev=None
    for sc_,st,dist in((.018,.55*wave,9),(.075,.5*wave,2.2),(.42,.42*wave,.5),(1.8,.3*wave,.12)):
        mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,.45,1); mp.inputs['Rotation'].default_value=(0,0,.5+sc_); l.new(g.outputs['Position'],mp.inputs['Vector'])
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc_; t.inputs['Detail'].default_value=4; t.inputs['Distortion'].default_value=.6; l.new(mp.outputs[0],t.inputs['Vector'])
        bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=min(1,st); bp.inputs['Distance'].default_value=dist; l.new(t.outputs['Fac'],bp.inputs['Height'])
        if prev: l.new(prev.outputs[0],bp.inputs['Normal'])
        prev=bp
    l.new(prev.outputs[0],b.inputs['Normal']); o.data.materials[0]=m; return m
night_flag=shot=='arrive'
def ship(x0=0,y0=0,hero=(6,0,0),LEN=300,BM=44,bays=18,fill=(4,7)):
    # hull along X, bow +X
    N=60; prof=[]
    for i in range(N+1):
        t=i/N; xx=-LEN/2+LEN*t
        bw=1.0 if t<.72 else max(.0,1-((t-.72)/.28)**2.1); wl=1.0 if t<.62 else max(.0,1-((t-.62)/.36)**1.7) if t<.98 else 0
        if t<.1: wl*=.55+4.5*t; bw*=.9+t
        prof.append((xx,bw*BM/2,wl*BM/2,16+(5*((t-.8)/.2)**1.5 if t>.8 else 0)))
    v=[];f=[]
    for xx,bw,wl,top in prof: v+=[(xx,-bw,top),(xx,-(bw*.55+wl*.45),7),(xx,-wl,2.2),(xx,-wl*.9,-3),(xx,wl*.9,-3),(xx,wl,2.2),(xx,(bw*.55+wl*.45),7),(xx,bw,top)]
    for i in range(N):
        for j in range(7): f.append((8*i+j,8*i+j+1,8*i+8+j+1,8*i+8+j))
    f.append(tuple(range(7,-1,-1)))
    h=ob('hull',v,f,'hull',(x0,y0,0)); h.data.materials.append(M['red'])
    for i,p in enumerate(h.data.polygons):
        if i<N*7 and i%7 in(2,3,4): p.material_index=1
        p.use_smooth=True
    ob('dk',[(a,s*bw,top-.8) for a,bw,_,top in prof for s in(-1,1)],[(2*i,2*i+2,2*i+3,2*i+1) for i in range(N)],'deck',(x0,y0,0))
    # bays
    x=x0-LEN/2+22; k=0; hz=17.2
    bridge_at=11; heropos=None
    while k<bays:
        if k in(3,bridge_at):
            bz=30 if k==bridge_at else 20
            box(9,BM*.62 if k==bridge_at else 14,bz,'white',(x+4,y0,16+bz/2),bev=.3)
            if k==bridge_at:
                box(7,BM+2,3,'white',(x+4,y0,16+bz+1.5),bev=.2); box(7.3,BM+1.6,1.3,'glass',(x+4,y0,16+bz+1.7))
                
                for lv in range(9):
                    zz=18.5+lv*3.05
                    if zz>43: break
                    box(9.5,BM*.62+.5,.18,'steel',(x+4,y0,zz-1.2))
                    for q in range(11):
                        for sd in(-1,1): box(.08,1.15,1.0,'win' if (night_flag and random.random()<.5) else 'glass',(x+4+sd*4.52,y0+(q-5)*2.45,zz+.3))
                    for q in(-3,-1,1,3):
                        for sd in(-1,1): box(.9,.08,1.0,'glass',(x+4+q,y0+sd*(BM*.31+.02),zz+.3))
                box(5,5,3,'white',(x+4,y0,51.5),bev=.2); box(1.2,6,.5,'white',(x+4,y0,58)); beam((x+4,y0,49),(x+4,y0,60),.5,'white'); beam((x+4,y0-4,56),(x+4,y0+4,56),.3,'white')
            else: box(6,8,10,'dark',(x+4,y0,41),bev=.4)
            x+=13
        t=(x-x0+LEN/2)/LEN; bw=1.0 if t<.70 else max(.2,1-((t+.04-.72)/.28)**2.1)
        rows=int(BM*bw/2.52); base=random.randint(*fill)
        if t>.8: base=min(base,4)
        for r in range(rows):
            hh=max(1,base-random.choice((0,0,0,1)))
            if (r==0 or r==rows-1): hh=max(1,hh-1)
            for z in range(hh):
                hr=(k,r,z)==(hero[0],hero[1] if hero[1]>=0 else rows+hero[1],hero[2] if hero[2]>=0 else hh+hero[2])
                o=cont(x+L/2,y0+(r-(rows-1)/2)*2.52,hz+z*2.62,HERO if hr else None)
                if hr: heropos=tuple(o.location)
        beam((x-.7,y0-BM*bw/2+1,17),(x-.7,y0+BM*bw/2-1,17),.8,'steel'); 
        for s in(-1,1): beam((x-.7,y0+s*(BM*bw/2-1.4),16),(x-.7,y0+s*(BM*bw/2-1.4),25),.5,'steel')
        x+=L+1.5; k+=1
    return heropos
def sts(x,y,boomout=62,trolley=30,load=None,drop=20,scale=1,mt='crane'):
    # rails along X; sea at -Y. legs at y & y+30
    H=46
    for yy in(y,y+30):
        for xx in(x-9,x+9):
            beam((xx,yy,1.5),(xx,yy,H),1.7,mt)
            box(6,1.6,1.8,'dark',(xx,yy,1.0))
            for q in(-2,-.7,.7,2): cyl(.5,.8,'rubber',(xx+q,yy,.5),(math.pi/2,0,0),14)
        beam((x-9,yy,13),(x+9,yy,13),1.8,mt); beam((x-9,yy,H),(x+9,yy,H),1.6,mt)
    for xx in(x-9,x+9):
        beam((xx,y,13),(xx,y+30,13),1.5,mt); beam((xx,y,H),(xx,y+30,H),1.4,mt); beam((xx,y,14),(xx,y+30,H-1),.9,mt)
        beam((xx,y+2,H),(x+(-3 if xx<x else 3),y+6,H+30),1.1,mt); beam((xx,y+30,H),(x+(-3 if xx<x else 3),y+6,H+30),.7,mt)
    beam((x-3,y+6,H+30),(x+3,y+6,H+30),1,mt)
    for s in(-3.2,3.2):
        beam((x+s,y-boomout,H+2),(x+s,y+48,H+2),1.1,mt,2.0)
        for e in(-boomout+4,-boomout*.5): beam((x+s,y+6,H+30),(x+s,y+e,H+3),.35,mt)
        beam((x+s,y+6,H+30),(x+s,y+44,H+3),.35,mt)
    for i in range(int((boomout+48)/7)):
        a=y-boomout+7*i; beam((x-3.2,a,H+2),(x+3.2,a,H+2),.5,mt); beam((x-3.2,a,H+2),(x+3.2,a+7,H+2),.25,mt)
    box(9,14,6,mt,(x,y+36,H+6.4),bev=.3)
    ty=y-trolley; box(6,7,1.4,'dark',(x,ty,H+.6)); box(2.6,2.6,2.8,'glass',(x+4.4,ty+2,H-1.6),bev=.1)
    zt=H-drop
    for a in(-2.4,2.4):
        for b in(-1,1): beam((x+a,ty+b,H),(x+a*1.0,ty+b,zt+.5),.07,'dark')
    box(12.2,2.3,.5,'yellow',(x,ty,zt+.25)); box(4,2,.9,'yellow',(x,ty,zt+.8))
    if load: cont(x,ty,zt-2.62,load)
    return (x,ty,zt-1.3)
def truck(x,y,rz=0,c=None,cabm='white',box_on=True):
    e=bpy.data.objects.new('t',None); col.objects.link(e); P=[]
    P+=[box(13,2.3,.35,'dark',(0,0,1.25)), box(2.3,2.45,2.7,cabm,(8.6,0,2.2),bev=.18), box(.1,2.1,1.0,'glass',(9.76,0,2.75)), box(1.2,2.5,.75,'glass',(8.9,0,2.8)), box(3.4,1,.4,'dark',(7.6,0,.95)), box(.12,2.2,.5,'dark',(9.78,0,1.3))]
    for xx in(-5,-3.7,-2.4,6.4,8.9):
        for s in(-1,1): P.append(cyl(.52,.55,'rubber',(xx,s*1,.52),(math.pi/2,0,0),20))
    if box_on: P.append(cont(-.2,0,1.43,c))
    for o in P: o.parent=e
    e.location=(x,y,0); e.rotation_euler=(0,0,rz)
def rmg(x,y,span=28,load=None,ty=0,z=16,H=21):
    for s in(-1,1):
        for a in(-7,7): beam((x+a,y+s*span/2,0),(x+a*.8,y+s*span/2,H),1.0,'crane'); box(3.5,1,1.2,'dark',(x+a,y+s*span/2,.7))
        beam((x-7,y+s*span/2,3),(x+7,y+s*span/2,3),.9,'crane')
    for a in(-5.6,5.6): beam((x+a,y-span/2-4,H),(x+a,y+span/2+4,H),1.1,'crane',1.8)
    box(12.5,5,1.4,'dark',(x,y+ty,H+1.2)); box(5,3.5,2.2,'crane',(x,y+ty,H+3),bev=.2)
    for a in(-3,3):
        for b in(-1,1): beam((x+a,y+ty+b,H),(x+a,y+ty+b,z+.4),.07,'dark')
    box(12.2,2.3,.45,'yellow',(x,y+ty,z+.2))
    if load: cont(x,y+ty,z-2.65,load)
def block(x0,y0,nx,ny,mh,heros={},pad=13.0,seedfill=.9):
    for i in range(nx):
        for j in range(ny):
            h=max(0,min(mh,int(random.gauss(mh*.72,1.1)))) 
            for z in range(h): cont(x0+i*pad,y0+j*2.75,z*2.62,None)
exp=0
if shot=='pack':
    sky(30,60,.05); box(60,40,.2,'conc',(0,0,-.1)); box(60,.3,12,'steel',(0,9,6)); box(.3,40,12,'steel',(1.5,0,6)); box(60,40,.3,'dark',(0,0,9)); 
    # dock wall opening with container interior: view from outside end
    k=cont(0,0,1.0,HERO,math.pi)
    # open doors
    for s in(-1,1):
        d=box(1.18,.06,2.4,mat('dr'+str(s),HERO,.42,dirt=.3),(-L/2-.35,s*(1.22+.45),2.3),(0,0,s*1.15)); 
    # cover back plate inside: cartons
    for i in range(3):
        for j in range(4):
            for z in range(4):
                if i==0 and z>1+j%2: continue
                x,y,zz=-L/2-.9+i*.62-0.2,-.84+j*.56,1.28+z*.53
                if i==0 and False: continue
                box(.58,.53,.5,'carton',(x+.35,y,zz+.1),(0,0,random.uniform(-.02,.02)),bev=.012); box(.585,.07,.503,'tape',(x+.35,y,zz+.1))
    box(2.6,3.2,1.0,'conc',(-L/2-2.4,0,.5)); box(9,14,1.0,'conc',(-L/2-8.1,0,.5))
    for q in range(3):
        px,py=-10.6-q*2.2,2.3 if q%2 else -2.6
        for i in range(-2,3): box(1.2,.12,.03,'wood',(px,py+i*.24,1.16))
        for i in(-1,0,1): box(.1,1.2,.12,'wood',(px+i*.5,py,1.07))
        for i in range(2):
            for j in range(2):
                for z in range(2+q%2): box(.56,.56,.48,'carton',(px-.29+i*.58,py-.29+j*.58,1.43+z*.49),bev=.012); box(.565,.07,.483,'tape',(px-.29+i*.58,py-.29+j*.58,1.43+z*.49))
    hc=box(.5,.45,.42,'orange',(-8.75,.15,1.21),(0,0,.35),bev=.012)
    for i in range(5): box(.4,16,.5,'dark',(-16+i*5,0,8))
    area((-11,-5,7),(-7,0,1.5),4,900,'#fff1dc'); area((-8,5,7),(-6.5,0,1),3,500,'#cfe4ff'); area((-15,0,5),(-6,0,2),5,250)
    cam((-13.0,-1.7,2.7),(-6.2,.15,1.95),28,2.8); exp=.1
elif shot=='rail':
    sky(7,-62,.22); ob('g',[(-3000,-3000,-.6),(3000,-3000,-.6),(3000,3000,-.6),(-3000,3000,-.6)],[(0,1,2,3)],'grass')
    ob('bal',[(-900,-3.4,-.55),(900,-3.4,-.55),(900,-2,.0),(-900,-2,.0),(900,2,.0),(-900,2,.0),(900,3.4,-.55),(-900,3.4,-.55)],[(0,1,2,3),(3,2,4,5),(5,4,6,7)],'gravel')
    ob('road',[(-900,14,-.55),(900,14,-.55),(900,22,-.55),(-900,22,-.55)],[(0,1,2,3)],'asph')
    for i in range(420): box(.26,2.6,.16,'conc',(-120+i*.62,0,.04))
    for s in(-1,1): box(1400,.07,.16,'steel',(0,s*.838,.2))
    def bogie(x):
        for a in(-.9,.9):
            for s in(-1,1): cyl(.46,.14,'steel',(x+a,s*.8,.74),(math.pi/2,0,0),24)
        for s in(-1,1): box(2.7,.18,.4,'dark',(x,s*1.02,.8))
    for i in range(16):
        x=20-i*14.2; box(13.4,2.3,.3,'dark',(x,0,1.35)); bogie(x-4.7); bogie(x+4.7); cont(x,0,1.52,HERO if i==1 else None); 
        if i!=1 and i%5!=2: cont(x,0,1.52+2.62,None)
    lm=mat('loco','#25424d',.35,dirt=.15)
    box(19,2.9,3.1,lm,(38,0,2.85),bev=.25); box(3,2.95,3.6,'white',(46.4,0,3.0),bev=.35); box(.1,2.3,1.0,'glass',(47.92,0,3.7)); box(19,2.5,.6,'dark',(38,0,1.2)); 
    for x in(31,44.5): bogie(x)
    for s in(-1,1): box(.1,.35,.3,'lamp',(47.95,s*.9,1.9))
    for i in range(24):
        x=-420+i*45; beam((x,-4.4,-.5),(x,-4.4,8.2),.28,'steel'); beam((x,-4.4,7.4),(x,.3,7.4),.12,'steel')
    beam((-900,0,6.3),(900,0,6.3),.03,'dark'); beam((-900,0,7.4),(900,0,7.4),.03,'dark')
    for i in range(260):
        x=random.uniform(-900,400);y=random.choice((random.uniform(40,700),random.uniform(-700,-60)));s=random.uniform(3,7)
        t=bpy.data.meshes.new('t'); import bmesh; bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=s)
        for v in bm.verts: v.co*=random.uniform(.75,1.15)
        bm.to_mesh(t); bm.free(); t.materials.append(M['grass']); o=bpy.data.objects.new('t',t); o.location=(x,y,s*.8); col.objects.link(o)
    cam((26,-15,4.2),(-4,1.5,3.4),30); exp=.3
elif shot in('load','lift','arrive'):
    night=shot=='arrive'
    exp=-.55
    if night: sky(0,0,1.0,True,'#22384f')
    else: sky(9 if shot=='load' else 16,205 if shot=='load' else 150,.2)
    sea(0,2600,'#0c3a45' if not night else '#04141c',.35,.12)
    box(1600,500,4,'conc',(0,275,1.0)); 
    for i in range(60): cyl(1.0,1.6,'rubber',(-400+i*14,24.4,1.6),(math.pi/2,0,0),16)
    Z=3.0
    def up(fn,*a,**k):
        before=set(col.objects); r=fn(*a,**k)
        for o in set(col.objects)-before:
            if o.parent is None: o.location.z+=Z
        return r
    ship(0 if not night else -40,0,hero=(99,0,0),LEN=330,BM=46,bays=19)
    hp=None
    for i,x in enumerate((-105,-38,38,104)):
        r=up(sts,x,29,62,(18,34,22,40)[i],(None,HERO,None,None)[i],(24,14 if shot=='arrive' else 8,17,20)[i])
        if i==1: hp=(r[0],r[1],r[2]+Z)
    for i in range(14): up(truck,-130+i*21,38+(i%2)*9,0 if i%2 else math.pi,None,'white' if i%3 else 'orange',i%4!=0)
    for b in range(5):
        for r in range(4): up(block,-190+b*82,92+r*38,6,8,5)
    for r in range(3): up(rmg,-120+r*95,102+ (r%2)*38,30,None,0,17)
    for i in range(9):
        y=30+22; box(1500,.25,.02,'line',(0,36+i*4.5,3.02)) if i<5 else None
    if night:
        for x in range(-250,260,62):
            for y in(84,164):
                beam((x,y,3),(x,y,38),.5,'steel'); box(4,1.2,.6,'lamp',(x,y,38)); 
                d=bpy.data.lights.new('s','SPOT'); d.energy=520000; d.spot_size=2.2; d.spot_blend=.8; d.color=srgb('#ffcf92')[:3]; d.shadow_soft_size=.6; o=bpy.data.objects.new('s',d); o.location=(x,y,37); col.objects.link(o)
        for x in(-105,-38,38,104):
            for y in(-28,-6,14,40):
                box(1.6,.6,.3,'lamp',(x+3.9,y,3+46.8)); d=bpy.data.lights.new('s','SPOT'); d.energy=420000; d.spot_size=1.5; d.spot_blend=.7; d.color=srgb('#fff0d8')[:3]; o=bpy.data.objects.new('s',d); o.location=(x+3.9,y,49); col.objects.link(o)
        cam((-190,-128,40),(-22,18,24),34); exp=.5
    elif shot=='load': cam((-108,-92,36),(-12,2,36),28)
    else:
        cam((hp[0]-24,hp[1]-19,hp[2]+4.5),(hp[0]+5,hp[1]+4,hp[2]-1.5),26)
elif shot=='ocean':
    sky(11,-60,.2); sea(0,9000,'#07313f',1,.07)
    ship(0,0,hero=(16,1,-1),LEN=360,BM=54,bays=21,fill=(6,8))
    # wake foam strips
    fm=bpy.data.materials.new('foam'); fm.use_nodes=True; n=fm.node_tree.nodes; l=fm.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(.85,.9,.9,1); b.inputs['Roughness'].default_value=.9
    g=n.new('ShaderNodeNewGeometry'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=.16; t.inputs['Detail'].default_value=12; t.inputs['Roughness'].default_value=.75; t.inputs['Distortion'].default_value=1.2; l.new(g.outputs['Position'],t.inputs['Vector'])
    at=n.new('ShaderNodeVertexColor'); at.layer_name='a'; ma=n.new('ShaderNodeMath'); ma.operation='MULTIPLY_ADD'; l.new(at.outputs[0],ma.inputs[0]); ma.inputs[1].default_value=.75; ma.inputs[2].default_value=-.62; ad=n.new('ShaderNodeMath'); l.new(ma.outputs[0],ad.inputs[0]); l.new(t.outputs['Fac'],ad.inputs[1])
    mp=n.new('ShaderNodeMath'); mp.operation='MULTIPLY'; mp.inputs[1].default_value=3.2; mp.use_clamp=True; l.new(ad.outputs[0],mp.inputs[0]); l.new(mp.outputs[0],b.inputs['Alpha'])
    def strip(pts):
        N=len(pts); v=[];f=[];c=[]
        for (x,yc,w,a) in pts:
            for k in range(7): u=k/6*2-1; v.append((x,yc+u*w,.25)); c.append(a*(1-abs(u)**2))
        for i in range(N-1):
            for k in range(6): f.append((7*i+k,7*i+k+1,7*i+8+k,7*i+7+k))
        o=ob('fm',v,f,fm); ca=o.data.color_attributes.new('a','FLOAT_COLOR','POINT')
        for i,q in enumerate(c): ca.data[i].color=(q,q,q,1)
    strip([(-165-i*22,0,20+i*1.1,1.15*max(0,1-i/42)) for i in range(43)])
    for s in(-1,1): strip([(176-i*14,s*(2+min(i,9)*3.0+i*1.7),4+i*.55,1.1*max(0,1-i/40)) for i in range(41)])
    cam((285,-215,120),(18,4,10),36); exp=.1
elif shot=='yard':
    sky(24,130,.17); box(900,900,2,'asph',(0,0,-1))
    for b in range(6):
        for r in range(7): block(-210+b*74,-130+r*39,5,8,5)
    for r in range(7): rmg(-120+((r*67)%240),-120.5+r*39,30,HERO if r==3 else None,3 if r==3 else -4,17 if r==3 else 15)
    for b in range(7):
        for k in(-1.9,1.9): box(.22,800,.02,'line',(-218+b*74-5+k,0,.02))
    for i in range(12): truck(-218+(i%6)*74-5.6+74*(i//6%1),-120+((i*83)%250),math.pi/2)
    x=-120+((3*67)%240); cam((x-62,-78,66),(x+4,2,8),32)
elif shot=='ware':
    sky(40,0,.02); box(120,60,.2,mat('fl','#9ea4a6',.22,dirt=.12,scale=.5),(0,0,-.1)); box(120,60,.3,'steel',(0,0,13.5))
    for r,y in enumerate((-9.6,-4.9,4.9,9.6)):
        for i in range(18):
            x=-24+i*2.9
            for dy in(-.55,.55): beam((x,y+dy,0),(x,y+dy,11),.11,'rack')
            for z in(.12,2.3,4.5,6.7,8.9):
                for dy in(-.55,.55): beam((x,y+dy,z),(x+2.9,y+dy,z),.11,'orange' if False else 'yellow')
                for q in(.78,2.12):
                    if random.random()<.12: continue
                    box(1.15,1.05,.13,'wood',(x+q,y,z+.13)); h=random.choice((.95,1.2,1.45)); box(1.1,1,h,'carton' if random.random()<.75 else 'white',(x+q,y,z+.2+h/2),bev=.02); box(1.105,.09,h+.005,'tape',(x+q,y,z+.2+h/2))
    for x in range(-20,30,6):
        box(.35,5,.1,'win',(x,0,12.8)); area((x,0,12.6),(x,0,0),.5,420,'#f3f7ff',5)
    box(1.6,1.0,.32,'dark',(-13,.9,.26),bev=.08); box(1.62,.2,.06,'lamp',(-13,.9,.3)) ; box(1.15,1.0,.13,'wood',(-13,.9,.5)); box(1.05,.95,.55,'carton',(-13,.9,.85),bev=.015)
    box(.5,.45,.42,'orange',(-13,.8,1.35),(0,0,.3),bev=.012)
    for i in range(3): box(1.6,1.0,.32,'dark',(-2+i*9,-1.2,.26),bev=.08); box(1.15,1,1.2,'carton',(-2+i*9,-1.2,1.05),bev=.02)
    for y in(-2.6,2.6): box(100,.1,.01,'yellow',(0,y,.01))
    cam((-18.6,-1.35,1.75),(-8,.75,2.15),26,4)
elif shot=='hero':
    sky(18,-35,.0,True,'#dfe6e8'); sc.world.node_tree.nodes['Background'].inputs[1].default_value=.55
    box(400,400,.2,mat('st','#dfe5e7',.35),(0,0,-.1)); cont(0,0,0,HERO,math.radians(-28))
    area((-8,-12,12),(0,0,1),6,2600,'#fff3e4'); area((14,-4,6),(0,0,1),5,800,'#d2e8ff'); cam((-6,-19,3.2),(0,0,1.25),40)
elif shot=='real':
    sky(7,-128,.2)
    # wet yard
    a=M['asph']; n=a.node_tree.nodes; l=a.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    g=n.new('ShaderNodeNewGeometry'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=.33; t.inputs['Detail'].default_value=5; l.new(g.outputs['Position'],t.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.47; r.color_ramp.elements[0].color=(.03,.03,.03,1); r.color_ramp.elements[1].position=.56; r.color_ramp.elements[1].color=(.75,.75,.75,1); l.new(t.outputs['Fac'],r.inputs['Fac']); l.new(r.outputs[0],b.inputs['Roughness'])
    bp=next(x for x in n if x.type=='BUMP'); f=n.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value=28; f.inputs['Detail'].default_value=6; l.new(g.outputs['Position'],f.inputs['Vector']); l.new(f.outputs['Fac'],bp.inputs['Height']); bp.inputs['Distance'].default_value=.03; l.new(r.outputs[0],bp.inputs['Strength'])
    # container paint: vertical rust streaks, worn edges, fine grain
    for mm in (M['box'],):
        n=mm.node_tree.nodes; l=mm.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); old=b.inputs['Base Color'].links[0].from_socket
        g=n.new('ShaderNodeNewGeometry'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(5,5,.35); l.new(g.outputs['Position'],mp.inputs['Vector'])
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1.5; t.inputs['Detail'].default_value=10; t.inputs['Roughness'].default_value=.7; l.new(mp.outputs[0],t.inputs['Vector'])
        r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.58; r.color_ramp.elements[1].position=.72; l.new(t.outputs['Fac'],r.inputs['Fac'])
        pr=n.new('ShaderNodeValToRGB'); pr.color_ramp.elements[0].position=.505; pr.color_ramp.elements[1].position=.56; l.new(g.outputs['Pointiness'],pr.inputs['Fac'])
        f=n.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value=9; f.inputs['Detail'].default_value=12; l.new(g.outputs['Position'],f.inputs['Vector']); fr=n.new('ShaderNodeValToRGB'); fr.color_ramp.elements[0].position=.66; fr.color_ramp.elements[1].position=.74; l.new(f.outputs['Fac'],fr.inputs['Fac'])
        m1=n.new('ShaderNodeMath'); m1.operation='MULTIPLY_ADD'; l.new(r.outputs[0],m1.inputs[0]); m1.inputs[1].default_value=.55; l.new(fr.outputs[0],m1.inputs[2]); m2=n.new('ShaderNodeMath'); m2.operation='MULTIPLY'; m2.inputs[1].default_value=.75; m2.use_clamp=True; l.new(m1.outputs[0],m2.inputs[0])
        mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; l.new(m2.outputs[0],mx.inputs[0]); l.new(old,mx.inputs[6]); mx.inputs[7].default_value=srgb('#4a2413'); l.new(mx.outputs[2],b.inputs['Base Color'])
        bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.25; bp.inputs['Distance'].default_value=.01; l.new(f.outputs['Fac'],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
        rr=n.new('ShaderNodeMath'); rr.operation='MULTIPLY_ADD'; l.new(m2.outputs[0],rr.inputs[0]); rr.inputs[1].default_value=.5; rr.inputs[2].default_value=.36; l.new(rr.outputs[0],b.inputs['Roughness'])
    ob('gd',[(-400,-400,0),(400,-400,0),(400,400,0),(-400,400,0)],[(0,1,2,3)],'asph')
    rz=math.radians(-24)
    cont(0,0,.03,'#d63a08',math.pi+rz)
    e=bpy.data.objects.new('e',None); col.objects.link(e); e.rotation_euler=(0,0,rz)
    def rod(*a,**k): o=box(*a,**k); o.parent=e; return o
    # door furniture at -X end (rotated container): bars, handles, hinges
    x=-L/2-.03
    for y in(-.85,-.3,.3,.85):
        o=cyl(.02,2.35,'steel',(x-.03,y,1.35)); o.parent=e
        rod(.05,.32,.035,'steel',(x-.06,y+.12,1.15))
        for z in(.35,.95,1.75,2.4): rod(.05,.1,.07,'steel',(x-.02,y,z))
    for s in(-1,1):
        for z in(.4,1.0,1.7,2.3): rod(.05,.14,.12,'steel',(x,s*1.13,z))
    rod(.02,.03,2.35,'rubber',(x+.01,0,1.35))
    def txt(t,size,loc,rot,al='LEFT'):
        c=bpy.data.curves.new('t','FONT'); c.body=t; c.size=size; c.align_x=al; c.extrude=.001; c.offset=.004; c.materials.append(M['white']); o=bpy.data.objects.new('t',c); o.location=loc; o.rotation_euler=rot; o.parent=e; col.objects.link(o)
    sd=(math.pi/2,0,0); en=(math.pi/2,0,-math.pi/2)
    txt('JGSU 202701',.27,(3.55,-Bw/2-.012,2.12),sd); txt('45G1',.2,(5.0,-Bw/2-.012,1.8),sd)
    txt('JGSU 202701',.17,(x-.012,-.12,2.2),en); txt('MAX GROSS  30 480 KG',.075,(x-.012,-.12,1.98),en); txt('TARE  3 750 KG',.075,(x-.012,-.12,1.87),en)
    for i in range(7):
        for j in range(3):
            for z in range(random.choice((3,4,4,5))): cont(-34+i*12.9+random.uniform(-.05,.05),15+j*2.8,z*2.62)
    for j in range(5):
        for z in range(random.choice((2,3,4))): cont(20,-3+j*2.75,z*2.62)
    beam((-19,12,0),(-19,12,17),.3,'steel'); box(1.6,.5,.25,'lamp',(-19,11.7,17))
    for k in range(3): box(.14,120,.006,'line',(-9.2-k*4,-20,.004),(0,0,rz))
    area((-16,-16,9),(-2,0,1),8,350,'#cfe0f2')
    cam((-13.4,-9.2,1.55),(-.6,.4,1.75),30,5.6); exp=-.75
sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=S; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.max_bounces=5; c.sample_clamp_indirect=4
c.use_denoising=True
try: c.denoiser='OPENIMAGEDENOISE'
except Exception as e: print('nodn',e)
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='AgX'
try: sc.view_settings.look='AgX - Medium High Contrast'
except Exception: pass
sc.view_settings.exposure=exp; sc.render.image_settings.file_format='PNG'; sc.render.filepath=out; bpy.ops.render.render(write_still=True)
