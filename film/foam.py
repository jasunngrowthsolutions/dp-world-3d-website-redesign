# wake foam strips
fm=bpy.data.materials.new('foam'); fm.use_nodes=True; n=fm.node_tree.nodes; l=fm.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(.85,.9,.9,1); b.inputs['Roughness'].default_value=.9
g=n.new('ShaderNodeNewGeometry'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=.11; t.inputs['Detail'].default_value=3; t.inputs['Roughness'].default_value=.75; t.inputs['Distortion'].default_value=1.2; l.new(g.outputs['Position'],t.inputs['Vector'])
at=n.new('ShaderNodeVertexColor'); at.layer_name='a'; ma=n.new('ShaderNodeMath'); ma.operation='MULTIPLY_ADD'; l.new(at.outputs[0],ma.inputs[0]); ma.inputs[1].default_value=.75; ma.inputs[2].default_value=-.62; ad=n.new('ShaderNodeMath'); l.new(ma.outputs[0],ad.inputs[0]); l.new(t.outputs['Fac'],ad.inputs[1])
mp=n.new('ShaderNodeMath'); mp.operation='MULTIPLY'; mp.inputs[1].default_value=1.7; mp.use_clamp=True; l.new(ad.outputs[0],mp.inputs[0]); l.new(mp.outputs[0],b.inputs['Alpha'])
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
