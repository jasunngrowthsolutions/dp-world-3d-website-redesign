# Shared parts for the film scenes. Original geometry, no logos.
import bpy, sys, math, random
from mathutils import Vector
from film_args import A
shot=A.shot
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
def cont_mesh(doors=True):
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
    for s in((-1,1) if doors else ()):
        bx(L/2-.06,s*.58,Hh/2,.05,1.1,Hh-.3)
        for r in(.3,.85): bx(L/2-.01,s*r,Hh/2,.05,.045,Hh-.35)
    me=bpy.data.meshes.new('cont'); me.from_pydata(vs,[],fs); me.materials.append(M['box']); return me
CM=cont_mesh()
MUT=['#4d2a28','#2a3f52','#2f4f63','#3b6275','#7f888b','#4b5459','#24483f','#949b9b','#39393b','#1f3447','#27465a','#aeb4b3','#2d5862']
HERO='#e04308'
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
SLOT={}
HEROES=[]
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
            hh=SLOT.get((k,r),SLOT.get((k,None),hh))
            for z in range(hh):
                hr=(k,r,z)==(hero[0],hero[1] if hero[1]>=0 else rows+hero[1],hero[2] if hero[2]>=0 else hh+hero[2])
                o=cont(x+L/2,y0+(r-(rows-1)/2)*2.52,hz+z*2.62,HERO if hr else None)
                if hr: heropos=tuple(o.location); HEROES.append(o)
        beam((x-.7,y0-BM*bw/2+1,17),(x-.7,y0+BM*bw/2-1,17),.8,'steel'); 
        for s in(-1,1): beam((x-.7,y0+s*(BM*bw/2-1.4),16),(x-.7,y0+s*(BM*bw/2-1.4),25),.5,'steel')
        x+=L+1.5; k+=1
    return heropos
def rail(a,b,h=1.05,step=2.2):
    a,b=Vector(a),Vector(b); n=max(1,int((b-a).length/step))
    for z in(h,h*.55): beam(a+Vector((0,0,z)),b+Vector((0,0,z)),.05,'yellow')
    for i in range(n+1): p=a.lerp(b,i/n); box(.05,.05,h,'yellow',(p.x,p.y,p.z+h/2))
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
    box(9,14,6,mt,(x,y+36,H+6.4),bev=.12); box(9.6,14.6,.3,'steel',(x,y+36,H+9.5)); box(9.6,14.6,.3,'dark',(x,y+36,H+3.3))
    for q in range(6):
        for sd in(-1,1):
            box(.12,1.5,1.1,'dark',(x+sd*4.52,y+30.6+q*2.15,H+7.2)); box(.16,.06,5.6,'steel',(x+sd*4.5,y+29.5+q*2.15,H+6.4))
            for k in range(4): box(.18,1.5,.06,'steel',(x+sd*4.54,y+30.6+q*2.15,H+6.8+k*.27))
    for sd in(-1,1):
        rail((x+sd*4.7,y+29,H+9.6),(x+sd*4.7,y+43,H+9.6)); rail((x+sd*4.1,y-boomout,H+3),(x+sd*4.1,y+28,H+3)); box(.9,boomout+28,.08,'steel',(x+sd*4.2,y+(28-boomout)/2,H+2.95))
    for k in range(int((H-14)/.45)): box(.6,.05,.05,'dark',(x-10.1,y+30,14+k*.45))
    for sd in(-.3,.3): beam((x-10.1+sd,y+30,13),(x-10.1+sd,y+30,H),.06,'dark')
    for yy in(y,y+30):
        for xx in(x-9,x+9):
            box(1.9,1.9,.35,'dark',(xx,yy,12.0)); box(1.86,1.86,1.2,'yellow',(xx,yy,3.4)); box(.5,1.95,1.0,'dark',(xx,yy,7.5))
    T=bpy.data.objects.new('trolley',None); K=bpy.data.objects.new('spreader',None); col.objects.link(T); col.objects.link(K)
    for o in (box(6,7,1.4,'dark',(0,0,H+.6)),box(2.6,2.6,2.8,'glass',(4.4,2,H-1.6),bev=.1),box(3,3.4,.25,mt,(4.4,2,H-.1))): o.parent=T
    for o in (box(12.2,2.3,.5,'yellow',(0,0,.25)),box(4,2,.9,'yellow',(0,0,.8)),box(1.2,1.6,.5,'dark',(0,0,1.45))): o.parent=K
    for sx in(-6,6):
        for sy in(-1.12,1.12): box(.3,.3,.5,'dark',(sx,sy,.1)).parent=K
    C=[(box(.06,.06,1,'dark',(0,0,0)),a,b) for a in(-2.4,2.4) for b in(-1,1)]
    ld=cont(0,0,-2.62,load) if load else None
    if ld: ld.parent=K
    def pose(ty,zs,base=0):
        T.location=(x,ty,base); K.location=(x,ty,base+zs)
        for o,a,b in C: o.location=(x+a,ty+b,base+(H+zs+.8)/2); o.scale=(1,1,H-zs-.8)
    pose(y-trolley,H-drop); return pose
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
