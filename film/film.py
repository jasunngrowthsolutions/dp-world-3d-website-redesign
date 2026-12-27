# Film renderer. python film.py <shot> --frames 24 --w 1280 --h 720 --samples 24 --out frames [--gpu]
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from film_args import A
from film_lib import *
import film_lib, bmesh, time
exp=0; haze=None; anim=None; bloom=.25
def lerp(a,b,t): return a+(b-a)*t
def ss(a,b,t): t=min(1,max(0,(t-a)/(b-a))); return t*t*(3-2*t)
def keys(ks,t):
    # Catmull-Rom through (time, tuple) keys
    if t<=ks[0][0]: return ks[0][1]
    if t>=ks[-1][0]: return ks[-1][1]
    i=next(i for i in range(len(ks)-1) if ks[i][0]<=t<=ks[i+1][0]); p1,p2=ks[i][1],ks[i+1][1]; p0=ks[i-1][1] if i else p1; p3=ks[i+2][1] if i+2<len(ks) else p2
    u=(t-ks[i][0])/(ks[i+1][0]-ks[i][0])
    return tuple(.5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3) for a,b,c,d in zip(p0,p1,p2,p3))
def camrig(ks,lens=30,f=None,roll=0):
    cam((0,0,0),(0,1,0),lens,f); o=sc.camera
    def go(t):
        k=keys(ks,t); p,q=Vector(k[:3]),Vector(k[3:6]); o.location=p; o.rotation_euler=(q-p).to_track_quat('-Z','Y').to_euler()
        if len(k)>6: o.data.lens=k[6]
        if f: o.data.dof.focus_distance=(q-p).length
    return go
def empty(loc=(0,0,0),rz=0): e=bpy.data.objects.new('e',None); col.objects.link(e); e.location=loc; e.rotation_euler=(0,0,rz); return e
def under(e,fn,*a,**k):
    before=set(col.objects); r=fn(*a,**k)
    for o in set(col.objects)-before:
        if o.parent is None and o is not e: o.parent=e
    return r
def lift_by(z,fn,*a,**k):
    before=set(col.objects); r=fn(*a,**k)
    for o in set(col.objects)-before:
        if o.parent is None: o.location.z+=z
    return r
def spot(loc,tgt,e,c='#ffd9a0',size=1.6,soft=.4):
    d=bpy.data.lights.new('s','SPOT'); d.energy=e; d.spot_size=size; d.spot_blend=.8; d.color=srgb(c)[:3]; d.shadow_soft_size=soft; o=bpy.data.objects.new('s',d); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); col.objects.link(o); return o
def wet(m,lo=.47,hi=.56,sc_=.33):
    n=m.node_tree.nodes; l=m.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    g=n.new('ShaderNodeNewGeometry'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc_; t.inputs['Detail'].default_value=5; l.new(g.outputs['Position'],t.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=lo; r.color_ramp.elements[0].color=(.03,.03,.03,1); r.color_ramp.elements[1].position=hi; r.color_ramp.elements[1].color=(.75,.75,.75,1); l.new(t.outputs['Fac'],r.inputs['Fac']); l.new(r.outputs[0],b.inputs['Roughness'])
    bp=next(x for x in n if x.type=='BUMP'); f=n.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value=28; f.inputs['Detail'].default_value=6; l.new(g.outputs['Position'],f.inputs['Vector']); l.new(f.outputs['Fac'],bp.inputs['Height']); bp.inputs['Distance'].default_value=.03; l.new(r.outputs[0],bp.inputs['Strength'])
def flat(m,z=0,s=400): return ob('gd',[(-s,-s,z),(s,-s,z),(s,s,z),(-s,s,z)],[(0,1,2,3)],m)
def txt(t,size,loc,rot,al='LEFT',m='white',e=None):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.size=size; c.align_x=al; c.extrude=.001; c.offset=size*.012; c.materials.append(M[m]); o=bpy.data.objects.new('t',c); o.location=loc; o.rotation_euler=rot; col.objects.link(o)
    if e: o.parent=e
    return o
def tree_meshes(n=3,leaf='#4a5a2c'):
    lm=mat('leaf',leaf,.8,dirt=.4,scale=.6); out=[]
    for k in range(n):
        v=[];f=[]; H0=random.uniform(6,9)
        blobs=[(random.gauss(0,1.5),random.gauss(0,1.5),H0*random.uniform(.55,1),random.uniform(1.3,2.4)) for _ in range(9)]
        for i in range(5200):
            bx,by,bz,r=random.choice(blobs); d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*r*random.uniform(.6,1)**.5; p=Vector((bx,by,bz))+d
            a=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*.2; b=a.cross(Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1)))).normalized()*.13; j=len(v); v+=[p-a,p+b,p+a,p-b]; f.append((j,j+1,j+2,j+3))
        me=bpy.data.meshes.new('tree'); nleaf=len(f)
        for i in range(8):
            an=i*math.pi/4; v+=[(.22*math.cos(an),.22*math.sin(an),-1),(.1*math.cos(an),.1*math.sin(an),H0*.75)]
        j=len(v)-16
        for i in range(8): f.append((j+2*i,j+2*((i+1)%8),j+2*((i+1)%8)+1,j+2*i+1))
        me.from_pydata([tuple(q) for q in v],[],f); me.materials.append(lm); me.materials.append(M['wood'])
        for p in me.polygons:
            if p.index>=nleaf: p.material_index=1
        out.append(me)
    return out
def put(me,loc,s=1,rz=None):
    o=bpy.data.objects.new('i',me); o.location=loc; o.scale=(s,s,s*random.uniform(.85,1.15)); o.rotation_euler=(0,0,random.uniform(0,6.28) if rz is None else rz); col.objects.link(o); return o
def tuft_mesh(c='#8a7d42',size=2.4,n=520,h=(.18,.55)):
    m=mat('tuft',c,.9,dirt=.35,scale=.4); v=[];f=[]
    for i in range(n):
        x,y=random.uniform(-size/2,size/2),random.uniform(-size/2,size/2); a=random.uniform(0,6.28); hh=random.uniform(*h); w=.012; lx,ly=random.gauss(0,.12),random.gauss(0,.12); j=len(v)
        v+=[(x-w*math.cos(a),y-w*math.sin(a),0),(x+w*math.cos(a),y+w*math.sin(a),0),(x+lx*.5+w*.6,y+ly*.5,hh*.6),(x+lx,y+ly,hh)]; f+=[(j,j+1,j+2),(j,j+2,j+3)]
    me=bpy.data.meshes.new('tuft'); me.from_pydata(v,[],f); me.materials.append(m); return me
def drift(m,vec):
    # slides every world-space noise in a material, so water moves past the ship
    n=m.node_tree.nodes; l=m.node_tree.links; add=n.new('ShaderNodeVectorMath'); g=next(x for x in n if x.type=='NEW_GEOMETRY'); tg=[k.to_socket for k in list(l) if k.from_node==g and k.from_socket.name=='Position']
    l.new(g.outputs['Position'],add.inputs[0])
    for s_ in tg: l.new(add.outputs[0],s_)
    return lambda t: setattr(add.inputs[1],'default_value',tuple(c*t for c in vec))
DCM=cont_mesh(False)
def hero_box(e,open_=False,color='#a83400'):
    """hero container under empty e; doors at -X. returns (left,right) door hinges when open_"""
    o=bpy.data.objects.new('hero',DCM if open_ else CM); o.color=srgb(color); o.rotation_euler=(0,0,math.pi); o.parent=e; col.objects.link(o)
    x=-L/2-.03
    def rod(p,*a,**k): q=box(*a,**k); q.parent=p; return q
    D=[]
    if open_:
        fl=box(L-.3,Bw-.2,.05,'wood',(0,0,.18)); fl.parent=e
    for s in(-1,1):
        h=empty((x,s*1.17,0)) if open_ else empty((0,0,0)); h.parent=e; D.append(h); ox=-x if open_ else 0; oy=-s*1.17 if open_ else 0
        if open_:
            q=bpy.data.objects.new('leaf',box(.05,1.15,Hh-.3,M['box'],(0,-s*.58,Hh/2)).data); 
            lf=[z for z in col.objects if z.data is q.data and z is not q][0]; lf.color=srgb(color); lf.parent=h
            for z in(.55,1.05,1.55,2.05): 
                r=box(.03,1.0,.16,M['box'],(-.03,-s*.58,z)); r.color=srgb(color); r.parent=h
        for y in((.3,.85)):
            c=cyl(.02,2.35,'steel',(x-.045+ox,s*y+oy,1.35)); c.parent=h; rod(h,.05,.32,.035,'steel',(x-.075+ox,s*y-s*.12+oy,1.15))
            for z in(.35,.95,1.75,2.4): rod(h,.06,.1,.07,'steel',(x-.035+ox,s*y+oy,z))
        for z in(.4,1.0,1.7,2.3): rod(e,.05,.14,.12,'steel',(x,s*1.16,z))
        if s==-1:
            en=(math.pi/2,0,-math.pi/2)
            for t_,sz,z in(('JGSU 202701',.15,2.2),('MAX GROSS  30 480 KG',.07,1.98),('TARE  3 750 KG',.07,1.87)): txt(t_,sz,(x-.055+ox,-.14+oy,z),en,e=h)
    sd=(math.pi/2,0,0); txt('JGSU 202701',.27,(3.55,-Bw/2-.012,2.12),sd,e=e); txt('45G1',.2,(5.0,-Bw/2-.012,1.8),sd,e=e)
    sd=(math.pi/2,0,math.pi); txt('JGSU 202701',.27,(-3.55,Bw/2+.012,2.12),sd,e=e)
    return D
def lathe(prof,m,loc,n=40):
    v=[];f=[];k=len(prof)
    for i in range(n):
        a=2*math.pi*i/n
        for r,y in prof: v.append((r*math.cos(a),y,r*math.sin(a)))
    for i in range(n):
        for j in range(k-1): f.append((i*k+j,i*k+j+1,((i+1)%n)*k+j+1,((i+1)%n)*k+j))
    o=ob('lathe',v,f,m,loc)
    for p in o.data.polygons: p.use_smooth=True
    return o
def wheel(x,y,s,r=.52,w=.3):
    h=w/2; lathe([(r*.62,-h),(r*.9,-h),(r*.98,-h*.8),(r,-h*.45),(r,h*.45),(r*.98,h*.8),(r*.9,h),(r*.62,h)],'rubber',(x,y,r))
    for q in(-.5,0,.5): lathe([(r*1.002,q*h-.008),(r*.985,q*h),(r*1.002,q*h+.008)],'dark',(x,y,r))
    lathe([(r*.63,s*h),(r*.6,s*h*.75),(r*.52,s*h*.1),(r*.3,s*h*.05),(r*.26,s*h*.7),(.001,s*h*.75)],'steel',(x,y,r))
    for k in range(10): a=k*math.pi/5; cyl(.016,.05,'dark',(x+r*.42*math.cos(a),y+s*h*.12,r+r*.42*math.sin(a)),(math.pi/2,0,0),8)
def prism(prof,w,m,y=0,bev=0):
    n=len(prof); v=[(x,y+s*w/2,z) for s in(-1,1) for x,z in prof]; f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    o=ob('prism',v,f,m,bev=bev)
    if bev: o.modifiers['b'].segments=4
    for p in o.data.polygons: p.use_smooth=False
    return o
def rig_hd(cab='#e9ebea'):
    """tractor and skeletal trailer, front at +X, fifth wheel load area centred on x=-.2"""
    pm=mat('cabpaint',cab,.22,dirt=.06,scale=2); bl=M['dark']
    # cab: raked screen, rounded roof
    prism([(7.35,.95),(9.5,.95),(9.62,1.25),(9.62,2.02),(9.36,3.22),(9.05,3.62),(8.3,3.86),(7.35,3.9)],2.46,pm,bev=.09)
    def quad(p,m,off=.012): return ob('q',p,[(0,1,2,3)],m)
    quad([(9.635,-1.08,2.1),(9.635,1.08,2.1),(9.405,1.0,3.1),(9.405,-1.0,3.1)],'glass'); beam((9.66,-1.12,2.07),(9.66,1.12,2.07),.05,bl)
    box(.34,2.3,.05,bl,(9.5,0,3.3),(0,.35,0)); 
    for s in(-1,1):
        beam((9.66,s*.15,2.1),(9.56,s*.85,2.55),.022,bl); y=s*1.238
        ob('sw',[(8.25,y,2.15),(9.38,y,2.15),(9.2,y,3.05),(8.25,y,3.05)],[(0,1,2,3)],'glass')
        for a,b in(((8.18,2.0),(8.18,3.3)),((8.18,1.1),(8.18,2.0)),((9.45,1.15),(9.45,2.1)),((8.18,1.1),(9.45,1.1)),((8.18,3.15),(9.2,3.15))): beam((a[0],y,a[1]),(b[0],y,b[1]),.016,bl)
        box(.16,.03,.045,bl,(8.38,s*1.25,1.98))
        box(.12,.06,.62,bl,(9.52,s*1.52,2.75),bev=.02); beam((9.3,s*1.23,3.05),(9.52,s*1.5,3.0),.035,bl); beam((9.3,s*1.23,2.5),(9.52,s*1.5,2.52),.035,bl)
        box(.09,.46,.2,'glass',(9.62,s*.93,1.18),bev=.03); cyl(.075,.05,'lamp',(9.665,s*.98,1.18),(0,math.pi/2,0),20); cyl(.06,.05,'lamp',(9.665,s*.8,1.18),(0,math.pi/2,0),20); box(.04,.36,.025,'lamp',(9.67,s*.9,1.3))
        # arches, steps, tank, skirts
        for k in range(9): a=math.radians(12+k*19.5); box(.24,.42,.03,bl,(8.55+.62*math.cos(a),s*1.03,.52+.62*math.sin(a)),(0,-a+math.pi/2,0))
        box(.4,.3,.04,'steel',(9.32,s*1.1,.55)); box(1.35,.5,.55,'steel',(7.1-.1,s*.98,.82),bev=.09); box(.05,.52,.57,bl,(6.8,s*.98,.82)); box(.05,.52,.57,bl,(7.3,s*.98,.82))
        box(3.2,.03,.55,'steel',(1.6,s*1.12,.78)); 
        for x in(8.55,6.05): wheel(x,s*1.05,s)
        wheel(6.05,s*.74,s)
        for x in(-4.9,-3.6,-2.3): wheel(x,s*1.03,s); box(1.15,.36,.03,bl,(x,s*1.03,1.12))
        box(.05,.4,.16,'tail',(-6.22,s*.85,1.05))
        for x in(-5.4,-3.4,-1.4,.6,2.6): box(.08,.02,.05,'lamp' if False else 'yellow',(x,s*1.19,1.18))
    for k in range(6): box(.05,1.5,.055,bl,(9.63,0,1.38+k*.1))
    box(.16,2.44,.42,bl,(9.56,0,.72),bev=.05); box(.03,.52,.12,'white',(9.655,0,.74)); box(.05,.5,.09,'steel',(9.65,0,1.98))
    box(.9,2.0,.5,pm,(7.9,0,4.02),bev=.2)
    for s in(-.7,-.35,0,.35,.7): box(.06,.1,.05,'yellow',(9.0,s,3.72))
    # chassis and skeletal trailer beams
    for s in(-1,1): box(5.0,.1,.28,bl,(6.9,s*.42,.95)); box(11.9,.14,.34,bl,(-.2,s*.48,1.18))
    for x in(-6.05,-3.0,0,3.0,5.65): box(.2,2.42,.16,bl,(x,0,1.31))
    box(.14,2.44,.3,bl,(-6.15,0,1.05)); box(.7,.9,.12,'dark',(5.9,0,1.05)); box(.08,.9,.6,bl,(7.2,0,2.2)); cyl(.09,2.2,'steel',(7.2,-1.05,2.7)); 
    for s in(-1,1): box(.12,.12,.9,bl,(3.4,s*.7,.75)); box(.35,.35,.05,bl,(3.4,s*.7,.3))
    beam((7.2,.3,1.9),(6.3,.2,1.45),.035,'red'); beam((7.2,.15,1.9),(6.3,.1,1.45),.035,'rack')
def yard_set(front=True):
    wet(M['asph']); flat('asph')
    for i in range(7):
        for j in range(3):
            for z in range(random.choice((3,4,4,5))): cont(-34+i*12.9+random.uniform(-.05,.05),15+j*2.8,z*2.62)
    for j in range(5):
        for z in range(random.choice((2,3,4))): cont(20,-3+j*2.75,z*2.62)
    beam((-19,12,0),(-19,12,17),.3,'steel'); box(1.6,.5,.25,'lamp',(-19,11.7,17))
    for k in range(3): box(.14,120,.006,'line',(-9.2-k*4,-20,.004),(0,0,math.radians(-24)))
def carton(e,s=(.56,.53,.5),m='carton',loc=(0,0,0),rz=0):
    c=empty(loc,rz); c.parent=e; 
    a=box(*s,m,(0,0,s[2]/2),bev=.012); a.parent=c; b=box(s[0]+.004,.07,s[2]+.004,'tape' if m=='carton' else 'white',(0,0,s[2]/2)); b.parent=c
    q=box(.004,.16,.1,'white',(-s[0]/2-.002,.13,s[2]*.6)); q.parent=c; return c

if shot=='hero':
    sky(7,-128,.2); yard_set(); e=empty((0,0,.03),math.radians(-24)); hero_box(e)
    area((-16,-16,9),(-2,0,1),8,350,'#cfe0f2'); exp=-.75; haze=(60,900,.10)
    go=camrig([(0,(-13.4,-9.2,1.55,-.6,.4,1.75,30)),(.5,(-14.6,-5.6,1.5,-1.2,1.2,1.6,31)),(1,(-14.2,-1.2,1.55,-5.6,1.9,1.45,34))],30,5.6); anim=go
elif shot=='pack':
    sky(7,-128,.2); yard_set(); rz=math.radians(-24); e=empty((0,0,.03),rz); D=hero_box(e,True); area((-16,-16,9),(-2,0,1),8,420,'#cfe0f2'); 
    in_=area((-7.6,2.8,2.0),(-5,2,1),.6,40,'#ffe7c4')
    for i in range(1,4):
        for j in range(4):
            for z in range(4): carton(e,loc=(-L/2+.75+i*.6,-.86+j*.57,.21+z*.51),rz=random.uniform(-.02,.02))
    for j in range(4):
        for z in range(4):
            if (j,z)!=(1,3): carton(e,loc=(-L/2+.75,-.86+j*.57,.21+z*.51),rz=random.uniform(-.03,.03))
    hc=carton(e,m='orange'); c2=carton(e); c3=carton(e)
    tb=empty(); tb.parent=e; BY=-.29; X1,Z1,X0,Z0=-L/2+.42,1.735,-L/2-4.3,.72; an=math.atan2(Z1-Z0,X1-X0)
    def belt():
        ln=math.hypot(X1-X0,Z1-Z0); mx_,mz=(X0+X1)/2,(Z0+Z1)/2
        box(ln,.6,.05,'rubber',(mx_,BY,mz-.03),(0,-an,0))
        for s in(-1,1):
            box(ln+.05,.07,.2,'steel',(mx_,BY+s*.36,mz-.1),(0,-an,0)); box(ln*.62,.05,.09,'yellow',(mx_-.5,BY+s*.4,mz-.17),(0,-an,0))
            for q in range(14): u=(q+.5)/14; cyl(.022,.03,'dark',(lerp(X0,X1,u),BY+s*.405,lerp(Z0,Z1,u)-.06),(math.pi/2,0,0),12)
            for u,k in((.12,0),(.62,1)):
                x,z=lerp(X0,X1,u),lerp(Z0,Z1,u); beam((x,BY+s*.36,z-.12),(x+.1,BY+s*.36,.2),.07,'yellow'); cyl(.11,.07,'rubber',(x+.1,BY+s*.36,.11),(math.pi/2,0,0),24)
        beam((lerp(X0,X1,.12)+.1,BY+.36,.32),(lerp(X0,X1,.62),BY+.36,lerp(Z0,Z1,.62)-.35),.05,'yellow'); beam((lerp(X0,X1,.12)+.1,BY-.36,.32),(lerp(X0,X1,.62),BY-.36,lerp(Z0,Z1,.62)-.35),.05,'yellow')
        for x,z in((X0,Z0),(X1,Z1)): cyl(.06,.62,'steel',(x,BY,z-.06),(math.pi/2,0,0),24)
        box(.55,.3,.3,'dark',(X0+.9,BY,Z0-.12),(0,-an,0),bev=.03); box(.16,.1,.26,'yellow',(X0+.35,BY-.47,Z0+.05),bev=.02); cyl(.03,.03,'tail',(X0+.35,BY-.53,Z0+.1),(math.pi/2,0,0),20)
    under(tb,belt)
    for p,q in((3.4,4.6),(2.0,7.4)):
        pe=empty((-L/2-p-1.2,q,0),.2); pe.parent=e
        for i in range(-2,3): o=box(1.2,.12,.03,'wood',(0,i*.24,.14)); o.parent=pe
        for i in(-1,0,1): o=box(.1,1.2,.11,'wood',(i*.5,0,.06)); o.parent=pe
        for i in range(2):
            for j in range(2):
                for z in range(2+(p>2)): carton(pe,(.56,.56,.48),loc=(-.29+i*.58,-.29+j*.58,.16+z*.49))
    exp=-.6; haze=(60,900,.10)
    go=camrig([(0,(-13.2,-1.6,2.3,-6.2,2.2,1.35,30)),(.55,(-10.6,1.6,1.9,-5.5,2.75,1.45,31)),(1,(-14.2,-1.2,1.55,-5.6,1.9,1.45,34))],30,4)
    def anim(t):
        go(t)
        def ride(o,t0,xend):
            # rides up the belt at a steady speed, then is pushed level into its slot
            x=min(xend,X0+.4+(t-t0)*15.5); u=(x-X0)/(X1-X0)
            if u<.93: o.location=(x,BY,lerp(Z0,Z1,u)); o.rotation_euler=(0,-an,0)
            else: k=min(1,(u-.93)/.09); o.location=(x,BY,lerp(lerp(Z0,Z1,.93),1.742,k)); o.rotation_euler=(0,-an*(1-k),0)
        ride(c2,-.17,-L/2+1.36); ride(hc,.06,-L/2+.75)
        k=ss(.5,.72,t); tb.location=(-5.5*k,0,0); c3.location=(-L/2+1.96,BY,-9)
        for h,s,a in((D[1],1,.6),(D[0],-1,.68)): h.rotation_euler=(0,0,-s*lerp(2.05,0,ss(a,a+.28,t)))
elif shot=='rail':
    sky(9,-62,.2); 
    ob('g',[(-6000,-6000,-.6),(6000,-6000,-.6),(6000,6000,-.6),(-6000,6000,-.6)],[(0,1,2,3)],mat('soil','#6d5f38',1,dirt=.45,bump=.5,scale=.05))
    ob('bal',[(-900,-3.4,-.55),(900,-3.4,-.55),(900,-2,.0),(-900,-2,.0),(900,2,.0),(-900,2,.0),(900,3.4,-.55),(-900,3.4,-.55)],[(0,1,2,3),(3,2,4,5),(5,4,6,7)],'gravel')
    # loose ballast stones near the camera
    st=bpy.data.meshes.new('st'); bm=bmesh.new()
    for i in range(260):
        g=bmesh.ops.create_icosphere(bm,subdivisions=1,radius=random.uniform(.03,.055)); o_=Vector((random.uniform(-1.5,1.5),random.uniform(-.75,.75),random.uniform(-.01,.03)))
        for v in g['verts']: v.co=v.co*random.uniform(.8,1.3)+o_
    bm.to_mesh(st); bm.free(); st.materials.append(M['gravel'])
    for i in range(70):
        for y,z,r in((-1.3,.02,0),(-2.7,-.27,.38),(0,.02,0)): o=put(st,(-70+i*2.6,y,z),1,random.choice((0,math.pi))); o.rotation_euler=(r,0,0)
    TM=[tuft_mesh(c) for c in('#8a7d42','#75733a','#9a8a52')]
    for i in range(5200):
        x=random.uniform(-150,90); y=-3.6-abs(random.gauss(0,16)); 
        put(random.choice(TM),(x,y,-.6),random.uniform(.6,1.25))
    for i in range(900): put(random.choice(TM),(random.uniform(-150,60),3.8+abs(random.gauss(0,9)),-.6),random.uniform(.6,1.2))
    for i in range(420): box(.26,2.6,.16,'conc',(-160+i*.62,0,.04))
    for s in(-1,1): box(1400,.07,.16,'steel',(0,s*.838,.2))
    TR=empty(); wheels=[]
    def bogie(x):
        for a in(-.9,.9):
            for s in(-1,1): cyl(.46,.14,'steel',(x+a,s*.8,.74),(math.pi/2,0,0),24)
        for s in(-1,1):
            box(2.7,.18,.32,'dark',(x,s*1.02,.86))
            for a in(-.9,.9): box(.36,.22,.36,'rubber',(x+a,s*1.05,.76))
    def train():
        for i in range(17):
            x=20-i*14.2; box(13.4,2.3,.3,'dark',(x,0,1.35)); box(13.4,.12,.45,'dark',(x,-1.1,1.2)); box(13.4,.12,.45,'dark',(x,1.1,1.2)); bogie(x-4.7); bogie(x+4.7); box(.9,.3,.25,'dark',(x+7.1,0,1.05))
            if i!=2: 
                cont(x,0,1.52,None)
                if i%5!=1: cont(x,0,1.52+2.62,None)
        lm=mat('loco','#7a1f1a',.35,dirt=.15)
        box(19,2.9,3.1,lm,(38,0,2.85),bev=.25); box(19.05,2.94,.35,'line',(38,0,2.3)); box(3,2.95,3.6,'line',(46.4,0,3.0),bev=.35); box(.1,2.3,1.0,'glass',(47.92,0,3.7)); box(19,2.5,.6,'dark',(38,0,1.2))
        for x in(31,44.5): bogie(x)
        for s in(-1,1): box(.1,.35,.3,'lamp',(47.95,s*.9,1.9))
    under(TR,train); hx=20-2*14.2; he=empty((hx,0,1.52)); he.parent=TR; hero_box(he,color=HERO)
    for i in range(24):
        x=-520+i*45; beam((x,4.4,-.5),(x,4.4,8.2),.28,'steel'); beam((x,4.4,7.4),(x,-.3,7.4),.12,'steel')
    beam((-900,0,6.3),(900,0,6.3),.03,'dark'); beam((-900,0,7.4),(900,0,7.4),.03,'dark')
    TT=tree_meshes(4)
    for i in range(330):
        x=random.uniform(-900,500); y=random.choice((random.uniform(38,420),random.uniform(60,160))); put(random.choice(TT),(x,y,-.6),random.uniform(.8,1.7))
    for i in range(14): put(random.choice(TT),(random.uniform(-200,60),random.uniform(-90,-45),-.6),random.uniform(.8,1.4))
    # far hills
    v=[];f=[]; N=160
    for i in range(N+1):
        x=-5000+i*62.5; hh=90+70*math.sin(i*.13)+45*math.sin(i*.37+1)+18*math.sin(i*1.1); v+=[(x,2600,-5),(x,3000,max(12,hh))]
        if i: f.append((2*i-2,2*i,2*i+1,2*i-1))
    ob('hills',v,f,'grass')
    exp=.05; haze=(80,3200,.62)
    go=camrig([(0,(14,-13,1.2,-18,1.5,3.0,30)),(.5,(0,-11,2.2,-10,1,2.9,30)),(1,(-4,-19,6.5,5,1,2.6,30))],30)
    def anim(t): TR.location.x=lerp(-14,14,t); go(t)
elif shot in('lift','arrive'):
    night=shot=='arrive'; exp=-.85
    if night: sky(0,0,1.5,True,'#1d3350')
    else: sky(17,float(os.environ.get('ROT','20')),.2)
    smat=sea(0,3000,'#0c3a45' if not night else '#04141c',.35,.12); flow=drift(smat,(.6,.3,.0))
    box(1600,500,4,'conc',(0,275,1.0)); box(1600,.5,.35,'yellow',(0,25.4,3.15))
    for i in range(60): cyl(1.0,1.6,'rubber',(-400+i*14,24.4,1.6),(math.pi/2,0,0),16)
    for i in range(40): cyl(.28,.7,'dark',(-400+i*20,26.6,3.3))
    CX=-28.1
    if not night:
        SLOT.update({(7,None):5,(7,12):4,(6,None):5,(8,None):4}); ship(0,0,hero=(99,0,0),LEN=330,BM=46,bays=19); poses=[]
    else:
        SLOT.update({(7,None):4,(7,12):5}); ship(0,0,hero=(7,12,4),LEN=330,BM=46,bays=19); poses=[]
        for h_ in HEROES: h_.hide_render=True
    for i,x in enumerate((-105,CX,48,112)): poses.append(lift_by(0 if i==1 else 0,sts,x,29,62,(18,20,22,40)[i],(None,HERO,None,None)[i],(14,20,17,20)[i]))
    # raise static crane parts to quay level
    for o in col.objects:
        if o.name.startswith('b') and False: pass
    up=lambda fn,*a,**k: lift_by(3.0,fn,*a,**k)
    tk=empty((CX+.2,45,3)); 
    def chassis():
        box(13,2.3,.35,'dark',(0,0,1.25)); box(2.3,2.45,2.7,'white',(8.6,0,2.2),bev=.18); box(.1,2.1,1.0,'glass',(9.76,0,2.75)); box(1.2,2.5,.75,'glass',(8.9,0,2.8)); box(3.4,1,.4,'dark',(7.6,0,.95)); box(.12,2.2,.5,'dark',(9.78,0,1.3))
        for xx in(-5,-3.7,-2.4,6.4,8.9):
            for s in(-1,1): cyl(.52,.55,'rubber',(xx,s*1,.52),(math.pi/2,0,0),20); cyl(.26,.57,'steel',(xx,s*1,.52),(math.pi/2,0,0),16)
    under(tk,rig_hd)
    for i in range(14):
        x=-130+i*21
        if abs(x-CX)<18 and i%2==0: continue
        up(truck,x,38+(i%2)*14,0 if i%2 else math.pi,None,'white' if i%3 else 'line',i%4!=0)
    for b in range(5):
        for r in range(3): up(block,-190+b*82,92+r*38,6,8,5)
    for r in range(3): up(rmg,-120+r*95,102+(r%2)*38,30,None,0,17)
    for i in range(5): box(1500,.25,.02,'line',(0,34+i*4.5,3.02))
    if night:
        for x in range(-250,260,62):
            for y in(84,164): beam((x,y,3),(x,y,38),.5,'steel'); box(4,1.2,.6,'lamp',(x,y,38)); spot((x,y,37),(x,y-10,0),420000,'#ffcf92',2.2,.6)
        for x in(-105,CX,48,112):
            for y in(-28,-6,14,40): box(1.6,.6,.3,'lamp',(x+3.9,y,49.8)); spot((x+3.9,y,49),(x+2,y,0),330000,'#fff0d8',1.7)
            for sy in (31,57): spot((x-7,sy,16),(x+3,sy-3,3),60000,'#ffe2b8',2.2)
        area((-150,-160,120),(0,0,20),90,260000,'#86a9d8'); exp=.75; bloom=.6; haze=(60,1500,.30)
        go=camrig([(0,(-150,-105,26,-20,10,26,34)),(.45,(-88,-62,42,-24,10,34,32)),(1,(-64,-16,44,-26,20,32,28))],32)
        def anim(t):
            go(t); flow(t*3); u=ss(.12,.55,t); v=ss(.5,.85,t); w=ss(.85,1,t)
            poses[1](lerp(8.8,45,v),lerp(33.0,42.5,u)-lerp(0,16,w)); tk.location=(CX+.2,45,3)
    else:
        haze=(80,2600,.34); exp=-.8
        go=camrig([(0,(-54,54,5.4,-28,44,7.5,28)),(.2,(-60,44,24,-28,45,18,28)),(.42,(-59,38,43,-28,42,40,28)),(.68,(-58,6,47,-27,20,38,28)),(1,(-50,-12,45,-26,9,31,30))],27)
        def anim(t):
            go(t); flow(t*3); u=ss(.04,.45,t); v=ss(.38,.74,t); w=ss(.74,.97,t)
            z=lerp(3+1.43+2.62,42.4,u); z=lerp(z,17.2+4*2.62+2.64,w); poses[1](lerp(45,8.82,v),z)
elif shot=='ocean':
    sky(11,-60,.2); sm=sea(0,9000,'#07313f',1,.07); ship(0,0,hero=(16,1,-1),LEN=360,BM=54,bays=21,fill=(6,8))
    src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'foam.py')).read(); exec(src)
    hp=HEROES[0].location; exp=-.05; haze=(150,7000,.55); d1=drift(sm,(150,0,0)); d2=drift(fm,(150,0,0))
    go=camrig([(0,(hp.x+34,hp.y-20,hp.z+9,hp.x-4,hp.y+1,hp.z+.5,34)),(.4,(hp.x+88,hp.y-72,72,hp.x-30,0,22,32)),(1,(285,-215,125,18,4,10,36))],34)
    def anim(t): go(t); d1(t); d2(t)
elif shot=='yard':
    sky(24,130,.17); flat('asph',0,900)
    for b in range(6):
        for r in range(7): block(-210+b*74,-130+r*39,5,8,5)
    for r in range(7):
        if r!=3: rmg(-120+((r*67)%240),-120.5+r*39,30,None,-4,15)
    for b in range(7):
        for k in(-1.9,1.9): box(.22,800,.02,'line',(-218+b*74-5+k,0,.02))
    for i in range(12): truck(-218+(i%6)*74-5.6,-120+((i*83)%250),math.pi/2)
    x0=-120+((3*67)%240); G=empty((x0,-3.5,0)); T=empty(); T.parent=G; K=empty(); K.parent=T
    def frame():
        for s in(-1,1):
            for a in(-7,7): beam((a,s*15,0),(a*.8,s*15,21),1.0,'crane'); box(3.5,1,1.2,'dark',(a,s*15,.7)); cyl(.5,.7,'rubber',(a-1,s*15,.5),(math.pi/2,0,0),16); cyl(.5,.7,'rubber',(a+1,s*15,.5),(math.pi/2,0,0),16)
            beam((-7,s*15,3),(7,s*15,3),.9,'crane'); beam((-6.4,s*15,12),(6.4,s*15,12),.4,'crane')
        for a in(-5.6,5.6): beam((a,-19,21),(a,19,21),1.1,'crane',1.8); beam((a*1.1,-19,22.9),(a*1.1,19,22.9),.08,'yellow')
        for s in(-1,1): beam((-5.6,s*19,21),(5.6,s*19,21),1,'crane',1.6)
    under(G,frame)
    for o in(box(12.5,5,1.4,'dark',(0,0,22.2)),box(5,3.5,2.2,'crane',(0,0,24),bev=.2),box(2,2,2.3,'glass',(6.2,0,19.4),bev=.1)): o.parent=T
    for o in(box(12.2,2.3,.45,'yellow',(0,0,.2)),box(4,1.8,.7,'yellow',(0,0,.7))): o.parent=K
    CB=[(box(.07,.07,1,'dark',(0,0,0)),a,b) for a in(-3,3) for b in(-1,1)]
    for o,a,b in CB: o.parent=T
    he=empty((0,0,-2.64)); he.parent=K; hero_box(he,color=HERO)
    exp=-.1; haze=(80,1100,.34)
    go=camrig([(0,(x0-70,-86,74,x0+4,0,4,32)),(.5,(x0-46,-46,40,x0+2,-1,8,32)),(1,(x0-24,-22,37,x0+1,3,8,30))],32)
    def anim(t):
        go(t); T.location.y=lerp(-9,4.5,ss(.15,.7,t)); z=lerp(18.4,2.62*3+2.7,ss(.62,1,t)); K.location.z=z
        for o,a,b in CB: o.location=(a,b,(21.5+z+.8)/2); o.scale=(1,1,21.5-z-.8)
elif shot=='clear':
    # inspection portal at dawn: truck drives through, light turns from amber to green
    sky(5,-150,.16); wet(M['asph'],.44,.54,.25); flat('asph')
    for s in(-1,1):
        box(1.2,1.0,6.6,'white',(0,s*3.6,3.3),bev=.08); box(1.24,1.04,.5,'yellow',(0,s*3.6,1.0)); box(3.2,2.4,3.0,'white',(1.5,s*6.2,1.5),bev=.1); box(3.24,2.0,1.0,'glass',(1.5,s*6.2,2.0)); box(3.6,2.8,.18,'dark',(1.5,s*6.2,3.1))
        for k in range(5): cyl(.09,1.0,'yellow',(-6+k*2.2 if k<2 else 1.6+k*2.2,s*2.7,.5))
        for x in (-30,30): beam((x,s*9,0),(x,s*9,11),.2,'steel'); box(1.4,.4,.2,'lamp',(x,s*8.6,11)); spot((x,s*8.6,10.8),(x,s*2,0),9000,'#ffd9a4',2.2)
    box(1.2,8.2,1.0,'white',(0,0,6.6),bev=.08)
    lt=mat('sig','#ffffff',emit='#ffb020',es=14); lb=next(x for x in lt.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
    for x in(-.63,.63): box(.03,5.6,.12,lt,(x,0,6.25)); box(.03,.12,4.6,lt,(x,-3.08,3.6)); box(.03,.12,4.6,lt,(x,3.08,3.6))
    gl=bpy.data.lights.new('g','AREA'); gl.shape='RECTANGLE'; gl.size=.3; gl.size_y=5.6; go_=bpy.data.objects.new('g',gl); go_.location=(0,0,6.0); go_.rotation_euler=(0,0,0); col.objects.link(go_)
    for j in range(2):
        for i in range(9):
            for z in range(random.choice((2,3,3,4))): cont(-52+i*12.9,17+j*2.8,z*2.62)
    for i in range(8):
        for z in range(random.choice((1,2,3))): cont(-10+i*12.9,-19-2.8,z*2.62)
    for y,k in((95,'steel'),(-110,'white')):
        for i in range(5): box(70,30,13,k,(-190+i*82,y,6.5)); box(70.4,30.4,.8,'dark',(-190+i*82,y,13.2))
    for i in range(5): box(30,60,12,'steel',(-230,-160+i*75,6)); cont(-120+i*3,-34+i*14,0,None,1.57); cont(-120+i*3,-34+i*14,2.62,None,1.57)
    for y in(-1.75,1.75): box(200,.14,.006,'line',(0,y,.006))
    tk=empty(); 
    def rig():
        box(13,2.3,.35,'dark',(0,0,1.25)); box(2.3,2.45,2.9,'white',(8.6,0,2.3),bev=.2); box(.1,2.1,1.05,'glass',(9.76,0,2.85)); box(1.2,2.5,.8,'glass',(8.9,0,2.9)); box(3.4,1,.4,'dark',(7.6,0,.95)); box(.12,2.2,.55,'dark',(9.78,0,1.3)); box(1.6,2.0,.7,'white',(8.3,0,4.05),bev=.25)
        for s in(-1,1): box(.06,.4,.22,'lamp',(9.82,s*.9,1.25)); box(.1,.1,.6,'dark',(9.5,s*1.42,2.8))
        for xx in(-5,-3.7,-2.4,6.4,8.9):
            for s in(-1,1): cyl(.52,.55,'rubber',(xx,s*1,.52),(math.pi/2,0,0),24); cyl(.27,.57,'steel',(xx,s*1,.52),(math.pi/2,0,0),16)
    under(tk,rig_hd); he=empty((-.2,0,1.43)); he.parent=tk; hero_box(he,color='#cf4300')
    for s in(-1,1): h=spot((9.9,s*.9,1.25),(30,s*.9,.2),2600,'#fff2d8',.9,.05); h.parent=tk
    exp=-.1; bloom=.5; haze=(40,700,.3)
    go=camrig([(0,(15,-8.5,1.5,-3,.3,2.7,28)),(.5,(13.5,-6.6,1.7,-1,.2,2.7,28)),(1,(9.5,-10.5,2.6,.5,.4,2.8,26))],28)
    A0,A1=srgb('#ffb020'),srgb('#38e07b')
    def anim(t):
        go(t); tk.location.x=lerp(-17,5.2,ss(-.2,1,t)); k=ss(.5,.62,t); c=[lerp(a,b,k) for a,b in zip(A0,A1)]; lb.inputs['Emission Color'].default_value=c; gl.color=c[:3]; gl.energy=420
elif shot=='ware':
    sky(40,0,.02); box(160,60,.2,mat('fl','#9ea4a6',.22,dirt=.12,scale=.5),(0,0,-.1)); box(160,60,.3,'dark',(0,0,13.5)); box(.4,60,14,'steel',(64,0,7))
    for y in(-12.5,12.5): box(160,.3,14,'steel',(0,y,7))
    for i in range(26): box(.4,60,.6,'steel',(-24+i*3.5,0,13)) if i%2 else None
    for r,y in enumerate((-9.6,-4.9,4.9,9.6)):
        for i in range(27):
            x=-24+i*2.9
            for dy in(-.55,.55): beam((x,y+dy,0),(x,y+dy,11),.11,'rack')
            for q in range(5): beam((x,y-.55,q*2.2+.3),(x,y+.55,q*2.2+1.9),.05,'rack')
            for z in(.12,2.3,4.5,6.7,8.9):
                for dy in(-.55,.55): beam((x,y+dy,z),(x+2.9,y+dy,z),.11,'yellow')
                for q in(.78,2.12):
                    if random.random()<.12: continue
                    for p in(-.42,0,.42): box(1.15,.12,.03,'wood',(x+q,y+p,z+.19)); box(1.1,.1,.1,'wood',(x+q,y+p,z+.12))
                    n=random.choice((1,1,2,3)); hh=random.choice((.95,1.2,1.45)); mm='carton' if random.random()<.78 else 'white'
                    if n==1: box(1.1,1,hh,mm,(x+q,y,z+.2+hh/2),bev=.02); box(1.105,.09,hh+.005,'tape',(x+q,y,z+.2+hh/2))
                    else:
                        for a in(-1,1):
                            for b in(-1,1):
                                for w in range(n): box(.53,.48,.44,mm,(x+q+a*.275,y+b*.25,z+.43+w*.45),(0,0,random.uniform(-.02,.02)),bev=.01); box(.534,.06,.443,'tape',(x+q+a*.275,y+b*.25,z+.43+w*.45))
    for x in range(-20,60,6): box(.35,5,.1,'win',(x,0,12.8)); area((x,0,12.6),(x,0,0),.5,420,'#f3f7ff',5)
    def bot(e,h=True):
        for o in (box(1.6,1.0,.26,'dark',(0,0,.28),bev=.08),box(1.5,.9,.1,'rubber',(0,0,.12)),box(1.62,.5,.05,'lamp',(0,0,.3)),box(.9,.7,.06,'steel',(0,0,.44))): o.parent=e
        for p in(-.42,0,.42): o=box(1.15,.12,.03,'wood',(0,p,.6)); o.parent=e; o=box(1.1,.1,.1,'wood',(0,p,.53)); o.parent=e
    RB=empty((-13,.9,0)); bot(RB)
    for i,(a,b) in enumerate(((-.28,-.25),(-.28,.25),(.28,-.25),(.28,.25))): carton(RB,(.53,.48,.44),loc=(a,b,.62),rz=.02*i)
    carton(RB,(.5,.45,.42),'orange',(-.1,-.05,1.06),.3)
    O=[]
    for i in range(3): e=empty((4+i*12,-3.1,0)); bot(e); carton(e,(1.1,1,1.2),loc=(0,0,.62)); O.append(e)
    for y in(-2.6,2.6): box(140,.1,.01,'yellow',(0,y,.01))
    exp=.05; haze=(10,120,.12)
    go=camrig([(0,(-18.6,-1.35,1.75,-8,.75,1.75,26)),(.55,(-8.4,-1.7,1.35,1,.9,1.35,26)),(1,(4.4,-1.6,1.9,11.2,.9,1.05,34))],26,4)
    def anim(t):
        go(t); RB.location.x=lerp(-13.5,9,ss(-.15,1.02,t))
        for i,e in enumerate(O): e.location.x=4+i*12-lerp(0,20,t)
elif shot=='deliver':
    # a front step in England at dusk
    sky(0,0,.55,True,'#5a6d86')
    br=bpy.data.materials.new('brick'); br.use_nodes=True; n=br.node_tree.nodes; l=br.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); g=n.new('ShaderNodeNewGeometry'); sp=n.new('ShaderNodeSeparateXYZ'); cb=n.new('ShaderNodeCombineXYZ'); l.new(g.outputs['Position'],sp.inputs[0]); l.new(sp.outputs[0],cb.inputs[0]); l.new(sp.outputs[2],cb.inputs[1])
    t=n.new('ShaderNodeTexBrick'); l.new(cb.outputs[0],t.inputs['Vector']); t.inputs['Scale'].default_value=1; t.inputs['Brick Width'].default_value=.225; t.inputs['Row Height'].default_value=.075; t.inputs['Mortar Size'].default_value=.006; t.inputs['Mortar Smooth'].default_value=.3; t.inputs['Color1'].default_value=srgb('#8a4a35'); t.inputs['Color2'].default_value=srgb('#6b3528'); t.inputs['Mortar'].default_value=srgb('#a79f92')
    nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=14; nz.inputs['Detail'].default_value=10; l.new(g.outputs['Position'],nz.inputs['Vector']); mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=.7; l.new(t.outputs['Color'],mx.inputs[6]); l.new(nz.outputs['Color'],mx.inputs[7]); hs=n.new('ShaderNodeHueSaturation'); hs.inputs['Value'].default_value=1.9; l.new(mx.outputs[2],hs.inputs['Color']); l.new(hs.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.9
    sb=n.new('ShaderNodeMath'); sb.operation='MULTIPLY_ADD'; l.new(t.outputs['Fac'],sb.inputs[0]); sb.inputs[1].default_value=-1; l.new(nz.outputs['Fac'],sb.inputs[2]); bp=n.new('ShaderNodeBump'); bp.inputs['Distance'].default_value=.008; l.new(sb.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    for x,w in((-5.6,10),(5.6,10)): box(w,.35,6,br,(x,0,3))
    box(1.3,.35,3.6,br,(0,0,4.2)); box(1.5,.45,.22,'conc',(0,-.05,2.45),bev=.01)
    door=mat('door','#123a40',.25); D=empty((-.52,-.02,.3))
    for o in(box(1.0,.05,2.1,door,(.5,0,1.05)),*[box(.34,.03,h,door,(x,-.03,z),bev=.012) for x in(.27,.73) for h,z in((.62,.45),(.5,1.2))],box(.3,.03,.05,'yellow',(.5,-.045,.88),bev=.01),cyl(.035,.06,'yellow',(.92,-.06,1.0),(math.pi/2,0,0)),box(.34,.02,.32,'win',(.27,-.03,1.75)),box(.34,.02,.32,'win',(.73,-.03,1.75))): o.parent=D
    for x in(-.58,.58): box(.1,.2,2.2,'white',(x,-.05,1.4),bev=.01)
    box(1.26,.2,.1,'white',(0,-.05,2.45))
    # hall behind the door
    box(1.6,3,.05,'wood',(0,1.6,.28)); box(1.8,.05,3,mat('hall','#e8d9bf',.8),(0,3.0,1.5)); 
    for x in(-.85,.85): box(.05,3,3,mat('hall2','#e8d9bf',.8),(x,1.6,1.5))
    hl=area((0,1.4,2.3),(0,.2,.3),.6,30,'#ffc27a')
    box(1.7,.9,.15,'conc',(0,-.6,.225),bev=.015); box(2.3,1.5,.15,'conc',(0,-.8,.075),bev=.015); wet(M['conc'],.40,.55,.9); flat('conc',0,30); box(.75,.45,.02,'rubber',(0,-.5,.31))
    for x in(-2.6,2.7):
        box(1.5,.1,1.4,'white',(x,-.14,1.75)); 
        for a in(-.36,.36):
            for z in(-.32,.32): box(.62,.03,.56,'win' if x<0 else 'glass',(x+a,-.2,1.75+z))
        box(1.75,.3,.1,'conc',(x,-.2,1.0),bev=.01)
    for x in(-1.35,1.35):
        cyl(.24,.42,'dark',(x,-.65,.36),n=32); 
        lf=tuft_mesh('#3f5a2a',.42,420,(.3,.75)); put(lf,(x,-.65,.55),1); put(lf,(x,-.65,.55),.9)
    beam((.95,-.25,2.05),(.95,-.25,2.05001),.01,'dark'); box(.14,.14,.24,'lamp',(.95,-.28,1.95),bev=.02); box(.18,.18,.03,'dark',(.95,-.28,2.09)); pl=bpy.data.lights.new('p','POINT'); pl.energy=28; pl.color=srgb('#ffbe78')[:3]; pl.shadow_soft_size=.08; o=bpy.data.objects.new('p',pl); o.location=(.95,-.5,1.95); col.objects.link(o)
    wl=area((-2.6,-.4,1.8),(-2.6,-3,.6),1.1,14,'#ffc27a')
    P=empty((-.12,-.72,.3)); P2=carton(P,(.5,.45,.42),'orange',(0,0,0),1.9)
    exp=.35; bloom=.4; haze=None
    go=camrig([(0,(2.6,-5.6,1.7,0,0,1.25,34)),(.55,(1.2,-3.5,1.15,0,-.3,.85,36)),(1,(.55,-2.35,.8,-.08,-.6,.62,42))],35,2.8)
    def anim(t): go(t); D.rotation_euler=(0,0,lerp(0,1.25,ss(.45,.95,t))); hl_=0
else: raise SystemExit('unknown shot '+shot)

sc.render.engine='CYCLES'; c=sc.cycles; c.samples=A.samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.max_bounces=5; c.sample_clamp_indirect=4; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
if A.gpu:
    pr=bpy.context.preferences.addons['cycles'].preferences
    for ty in('OPTIX','CUDA'):
        try: pr.compute_device_type=ty; pr.get_devices(); break
        except Exception as e: print(ty,e)
    for d in pr.devices: d.use=d.type==pr.compute_device_type
    c.device='GPU'; print('GPU:',[d.name for d in pr.devices if d.use]); c.max_bounces=8
    try: c.denoising_use_gpu=True
    except Exception: pass
else: c.device='CPU'
R=sc.render; R.use_persistent_data=True; R.resolution_x=A.w; R.resolution_y=A.h; R.image_settings.file_format='PNG'
R.use_motion_blur=False
V=sc.view_settings; V.view_transform='AgX'; V.exposure=exp
try: V.look='AgX - Medium High Contrast'
except Exception: pass
# haze by distance + a little lens bloom
vl=sc.view_layers[0]; w=sc.world
if haze: vl.use_pass_mist=True; w.mist_settings.start=haze[0]; w.mist_settings.depth=haze[1]; w.mist_settings.falloff='QUADRATIC' if False else 'LINEAR'
ct=bpy.data.node_groups.new('comp','CompositorNodeTree'); sc.compositing_node_group=ct; ct.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor'); N=ct.nodes; Lk=ct.links
rl=N.new('CompositorNodeRLayers'); img=rl.outputs['Image']
if haze:
    HC={'hero':(.62,.66,.72),'pack':(.62,.66,.72),'rail':(1.9,1.6,1.25),'lift':(.95,1.05,1.2),'arrive':(.035,.06,.095),'ocean':(1.7,1.75,1.75),'yard':(.75,.85,.95),'clear':(.55,.5,.5),'ware':(.5,.52,.55)}[shot]
    mm=N.new('ShaderNodeMath'); mm.operation='MULTIPLY'; mm.inputs[1].default_value=haze[2]; Lk.new(rl.outputs['Mist'],mm.inputs[0]); 
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; Lk.new(mm.outputs[0],mx.inputs[0]); Lk.new(img,mx.inputs[6]); mx.inputs[7].default_value=(*HC,1); 
    img=mx.outputs[2]
try:
    gl_=N.new('CompositorNodeGlare'); 
    gl_.inputs['Type'].default_value='Bloom'; gl_.inputs['Strength'].default_value=bloom*.5; gl_.inputs['Threshold'].default_value=2.0; gl_.inputs['Size'].default_value=.6
    Lk.new(img,gl_.inputs['Image']); img=gl_.outputs['Image']
except Exception as e: print('glare',e)
R.compositor_device='CPU'
go_=N.new('NodeGroupOutput'); Lk.new(img,go_.inputs[0])
os.makedirs(f'{A.out}/{shot}',exist_ok=True); idx=[int(x) for x in A.only.split(',')] if A.only else range(A.frames)
for i in idx:
    fp=os.path.abspath(f'{A.out}/{shot}/{i:03d}.png')
    if os.path.exists(fp): continue
    anim(i/max(1,A.frames-1)); R.filepath=fp; t0=time.time(); bpy.ops.render.render(write_still=True); print('DONE',shot,i,round(time.time()-t0,1),flush=True)
