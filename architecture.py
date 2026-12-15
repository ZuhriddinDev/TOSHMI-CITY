"""Metric campus asset, reconstructed from supplied elevations and overhead views."""
import bpy, math, json, os, base64
from collections import defaultdict
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.unit_settings.scale_length=1
scene['source']='Photo reconstruction. Estimated dimensions, not surveyed.'
gx,gz=0,64
vertices,faces,uvs=(defaultdict(list) for _ in range(3))
# name, diffuse colour, roughness, metallic, tiled PBR maps and metres per repeat
spec={
'Render':(0xf9f5e8,.77,0,'grey_plaster',3),
'Stone':(0xeee1c8,.4,0,'marble_01',2.8),
'Terrazzo':(0xe9e7de,.3,0,'marble_01',3.2),
'Walk':(0xeee6d5,.82,0,'concrete_pavement',4),
'Street':(0xffffff,.88,0,'asphalt_02',5),
'Meadow':(0xb8dc87,.96,0,'grass_ground',5),
'Bark':(0x997458,.91,0,'bark_brown_01',2),
'Aluminium':(0xc5ccce,.28,.67,None,1),
'Bronze':(0xb39963,.32,.73,None,1),
'Porcelain':(0xf1f4f5,.28,0,None,1),
'Oak':(0x91623e,.5,0,None,1),
'Graphite':(0x253643,.4,.37,None,1),
'Navy':(0x103d60,.36,.25,None,1),
'GlassBlue':(0x165078,.14,.58,None,1),
'LED':(0xfff6df,.29,0,None,1),
'Grout':(0xaba9a0,.7,0,None,1),
'Seat':(0x20485c,.57,0,None,1)}
def solid(key,x,y,z,w,h,d,a=0,n=0):
    # Three.js Y-up to Blender Z-up
    c,s=math.cos(a),math.sin(a)
    if n:
        ring=[(math.cos(i*math.tau/n),math.sin(i*math.tau/n)) for i in range(n)]
    else:
        ring=[(-1,-1),(1,-1),(1,1),(-1,1)]
    sides=len(ring)
    start=len(vertices[key])
    for v in [-1,1]:
        for u,t in ring:
            dx,dz=u*w*.5,t*d*.5
            vertices[key].append((x+c*dx+s*dz,-z+s*dx-c*dz,y+h*.5*v))
    faces[key].append(tuple(start+i for i in range(sides)))
    faces[key].append(tuple(start+sides+i for i in reversed(range(sides))))
    for i in range(sides):
        j=(i+1)%sides
        faces[key].append((start+i,start+sides+i,start+sides+j,start+j))
def desk(x,y,z,lab=False,lecture=False):
    solid('Porcelain' if lab else 'Oak',x,y+.79,z,2,.075,.86)
    solid('Graphite',x,y+.58,z+.32,1.89,.31,.045)
    for s in [-1,1]:
        for t in [-1,1]:
            solid('Aluminium',x+s*.87,y+.38,z+t*.32,.055,.76,.055)
    for offset in ([-.5,.5] if lecture else [0]):
        u=x+offset
        solid('Seat',u,y+.46,z+1,.52,.08,.49)
        solid('Seat',u,y+.83,z+1.21,.52,.36,.067)
        for side in [-1,1]:
            solid('Graphite',u+side*.21,y+.46,z+1.2,.036,.91,.04)
            solid('Graphite',u+side*.21,y+.21,z+.82,.036,.42,.04)
    if lab:
        solid('Graphite',x-.45,y+.865,z,.32,.06,.24)
        solid('Porcelain',x-.52,y+1.05,z,.07,.33,.07)
        solid('Porcelain',x-.43,y+1.23,z,.24,.06,.09)
        solid('Graphite',x-.34,y+1.26,z,.062,.22,.06,n=8)
        solid('Aluminium',x+.45,y+.97,z,.52,.04,.13)
        for i in range(4):solid('GlassBlue',x+.25+i*.13,y+1,z,.055,.29,.055,n=8)
data=json.load(open('model.json',encoding='utf8'))
for x,y,z,w,h,d,col,a in data[0]:
    if h==.09 and w==2 and d==.5 or w==3 and d==.45 and h==.05:continue
    if col==0xeeeae1 and h==.16 and z==-10:
        solid('Terrazzo',x,y,z,w,h,d)
        continue
    if abs(w-2)<.01 and abs(d-.86)<.01 and -18<=z<=-11:
        desk(x,y-h/2,z,7<y<9,10<y<12 and x<0)
        continue
    if w==.74 and -17<=z<=-10:continue
    if h==.49 and w==.8 or w==.14 and h==.67:continue
    if abs(x)==9.9 and z==-9.75:continue
    if x==0 and z==-13.4 or abs(x)==4 and z==-13.4:continue
    if abs(x)==5.7 and z==2:continue
    if col==0x073580:
        solid("Navy",x,y,z,w,h,d);continue
    if abs(x)==3 and z==.3 and h>10:continue
    if w==180:key='Meadow'
    elif col in (0x424c55,0x586068):key='Street'
    elif y<0 and col in (0xd0c7b4,0xbfb8aa,0xe5dbca,0xdad4c9,0xb9b3a9,0xd9d0bc,0xcac5b7,0xccc6b5,0xd1c7b5):key='Walk'
    elif -20<z<0 and w>=4 and h<.2:key='Terrazzo'
    elif z<0 and h<.11 and d<.6 and w>=2 and col==0xffffff:key='LED'
    elif col in (0xeeeae1,0xeae4d7) and -20.1<=z<0 and h>=3 and abs(x)<34:key='Porcelain'
    elif col==0xeeeae1:key='Render' if max(h,w,d)>2 else 'Porcelain'
    elif col in (0x48738c,0x517791,0x106197):key='GlassBlue'
    elif col==0xae6235:key='Oak'
    elif col==0x203847:key='Graphite'
    else:
        key='Finish_%06x'%col
        spec[key]=(col,.62,0,None,1)
    solid(key,x,y,z,w,h,d,a)
for x,y,z,w,h,d,col,a in data[1]:
    if w in (.32,.45):solid('Bark',x,y,z,w,h,d,n=8)
    elif z==32 and x==0:
        if col==0x19bdd4:
            spec['Pool']=(0x2f94a9,.12,.25,None,1)
            solid('Pool',x,y,z,w,h,d,n=96)
        else:solid('Stone',x,y,z,w,h,d,n=96 if w>4 else 48)
    elif w in (.105,.115):solid('Graphite' if w==.105 else 'Aluminium',x,y,z,w,h,d,n=16)
# Curtain wall, reveals, ground floor glazing rebates and entry canopy
for side in [-1,1]:
    for i in range(5):
        y=5.8+3.3*i
        for j in range(21):solid('Aluminium',side*(6.53+j*1.24),y,.327,.041,2.04,.105)
        for j in range(13):solid('Porcelain',side*(7.46+j*1.92),y+1.574,.28,1.91,1.08,.075)
    for x in [1.54,4.46,6.31,31.61,34.5,35.84]:
        solid('Stone',side*x,12.8,.36,.205,17.16,.47)
    for j in range(6):
        solid('Aluminium',side*32.97,5.46+j*2.48,.36,2.53,.06,.12)
    for z in [.57,2.91]:
        solid('Stone',5.7*side,1.81,z,.52,3.62,.52)
        for y in [.16,3.43]:solid('Graphite',5.7*side,y,z,.68,.31,.68)
    solid('Bronze',side*3.49,3.68,3.36,6.93,.052,.06)
    for j in range(6):
        solid('Aluminium',side*(.48+j*.93),3.572,1.57,.06,.054,3.44)
    for j in range(6):
        z=[8,18,25,39,46,56][j]
        for i in range(6):
            solid('Oak',side*(8.17+i*.11),.49,z,.094,.078,3)
        for i in range(4):solid('Oak',side*8.82,.62+i*.135,z,.074,.112,3)
        for dz in [-1.12,1.12]:
            solid('Graphite',side*8.45,.22,z+dz,.58,.44,.105)
            solid('Graphite',side*8.86,.63,z+dz,.062,.78,.085)
        solid('Graphite',side*8.45,.27,z+2.6,.26,.54,.26,n=12)
        solid('Bronze',side*8.45,3.38,z+2.6,.37,.12,.37,n=12)
    for j in range(3):
        solid('Stone',side*3.94,.047*(3-j),1.8+j*.54,4.46,.094*(3-j),3.6+j*1.08)
    # Pedestrian gate on the mapped Farobiy approach.
    for x in [6.4,11.5]:
        solid('Stone',gx+side*x,2.1,gz,.87,4.2,.87)
        solid('Graphite',gx+side*x,4.26,gz,1.03,.19,1.03)
    for i in range(16):solid('Graphite',gx+side*(6.98+i*.26),1.5,gz,.056,3,.06)
    for y in [.25,2.7]:solid('Bronze',gx+side*9,y,gz,5.1,.059,.085)
solid('Navy',gx,4.56,gz,13.1,.81,.69)
# Reception, announcement board and monitor stands
solid('Stone',0,1.21,-14,9.23,.11,1.57)
for i in range(60):solid('Oak',-4.42+i*.15,.56,-13.29,.091,1.1,.058)
solid('Navy',0,.68,-13.21,4.8,.71,.065)
for x in [-3.1,0,3.1]:
    solid('Graphite',x,1.41,-14,.067,.31,.1)
    solid('Graphite',x,1.65,-14,.78,.43,.08)
solid('Oak',-7.75,1.83,-3.14,.12,1.65,4.15)
solid('Navy',-7.67,1.84,-3.14,.05,1.52,4.02)
for i in range(5):
    for j in range(2):solid('Porcelain',-7.63,1.45+j*.56,-4.58+i*.72,.02,.48,.39)
for f,y in enumerate([0,4,7.3,10.6,13.9,17.2]):
    top=y+(4 if not f else 3.3)
    # Separate suspended ceiling with a perimeter trim around the stairwell
    for x,z,w,d in [(-6,-10,60,20),(34,-10,4,20),(28,-3,8,6),(28,-15,8,10)]:
        solid('Porcelain',x,top-.095,z,w,.023,d)
    for side in [-1,1]:
        solid('Oak',side*7.79,y+.91,-3,.048,.06,5.82)
        solid('Oak',side*7.79,y+.91,-15,.048,.06,9.84)
        for z in [-12,-15.4,-18.6]:
            solid('Navy',side*7.8,y+1.94,z,.06,1.18,1.84)
            solid('Porcelain',side*7.754,y+1.94,z,.04,1.09,1.73)
    for x in [-6,-2,2,6]:
        for z in [-5,-10,-16]:
            solid('Aluminium',x,top-.135,z,1.68,.048,.48)
            solid('LED',x,top-.17,z,1.6,.035,.4)
    for i in range(-22,23):solid('Grout',i*1.6,y+(.028 if not f else .082),-10,.009,.005,20)
    for i in range(1,13):solid('Grout',0,y+(.028 if not f else .082),-i*1.6,72,.005,.009)
    for side in [-1,1]:
        for z in [-3,-15]:
            solid('Graphite',side*7.81,y+.11,z,.045,.19,6 if z==-3 else 10)
            if f:solid('Render',side*23,y+(top-y)/2,-2 if z==-3 else -16,.35,top-y,4 if z==-3 else 8)
        for z in [-6.1,-9.9]:
            solid('Graphite',side*8,y+1.37,z,.36,2.74,.145)
            solid('Oak',side*8,y+1.33,z+(.4 if z<-9 else -.4),.16,2.64,.71)
            solid('Aluminium',side*7.901,y+1.13,z+(.64 if z<-9 else -.64),.066,.43,.054)
        solid('Graphite',side*8,y+2.74,-8,.37,.17,4)
        solid('Navy',side*7.78,y+1.7,-5.06,.056,.56,1.7)
        solid('Bronze',side*7.74,y+1.44,-5.06,.043,.028,1.7)
        solid('Navy',side*9.9,y+2.25,-9.75,3.5,.62,.14)
        for x in [8.22,22.77]:
            solid('Navy',side*x,y+.12,-15,.055,.2,9.8)
            solid('Oak',side*x,y+1.05,-15,.065,.055,9.8)
            for p in [-12.3,-15.6,-18.1]:
                solid('Aluminium',side*x,y+2.04,p,.08,1.22,1.68)
                solid('Porcelain',side*(x+(.055 if x<10 else -.055)),y+2.04,p,.04,1.16,1.62)
        for x in [11,15,19]:
            for z in [-5,-14,-18]:
                solid('LED',side*x,top-.155,z,2,.045,.34)
    if f==3:
        solid('Navy',-15,11.15,-18.9,5,.92,.85)
        solid('Oak',-15,11.67,-18.9,5.2,.13,.92)
        solid('Porcelain',-15,12.67,-19.51,7.8,1.8,.075)
        solid('Graphite',-15,13.26,-13,.42,.19,.36)
    if f<5:
        for z in [-9.91,-6.09]:
            for j in range(20):
                sy=y+(j+1)*(top-y)/20
                x=24.2+j*.4
                solid('Aluminium',x,sy+.45,z,.046,.9,.046)
                solid('Oak',x,sy+.925,z,.405,.062,.074)
                if z<-8:solid('Graphite',x-.175,sy+.008,-8,.037,.01,3.8)
    for x in [3.88,6.12]:solid('Aluminium',x,y+1.34,-2.67,.157,2.68,.15)
    solid('Graphite',6.2,y+1.24,-2.56,.132,.4,.06)
    solid('LED',6.2,y+1.22,-2.51,.075,.075,.02)
exec(compile(open('courtyard.py',encoding='utf8').read(),'courtyard.py','exec'))
# Assemble by material so the runtime needs no per-block draw calls.
for name,verts in vertices.items():
    me=bpy.data.meshes.new(name)
    me.from_pydata(verts,[],faces[name]);me.update()
    ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob)
    col,rough,metal,texture,scale=spec[name]
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    nodes=mat.node_tree.nodes;connect=mat.node_tree.links.new
    bs=nodes.get('Principled BSDF')
    rgba=[(((col>>i)&255)/255)**2.2 for i in (16,8,0)]+[1]
    mat.diffuse_color=rgba;bs.inputs['Base Color'].default_value=rgba
    bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
    if name=='LED':
        bs.inputs['Emission Color'].default_value=(1,.93,.82,1)
        bs.inputs['Emission Strength'].default_value=2.7
    if texture:
        uv=me.uv_layers.new()
        for poly in me.polygons:
            axis=max(range(3),key=lambda i:abs(poly.normal[i]))
            for li in poly.loop_indices:
                p=me.vertices[me.loops[li].vertex_index].co
                uv.data[li].uv=(p[1 if axis==0 else 0]/scale,p[1 if axis==2 else 2]/scale)
        for suffix in ['diff','nor_gl']:
            im=nodes.new('ShaderNodeTexImage')
            im.image=bpy.data.images.load(os.path.abspath('textures/'+texture+'_'+suffix+'.jpg'))
            im.image.pack()
            if suffix=='diff':connect(im.outputs['Color'],bs.inputs['Base Color'])
            else:
                im.image.colorspace_settings.name='Non-Color'
                norm=nodes.new('ShaderNodeNormalMap')
                norm.inputs['Strength'].default_value=.24 if name in ['Render','Terrazzo','Stone'] else .72
                connect(im.outputs['Color'],norm.inputs['Color']);connect(norm.outputs['Normal'],bs.inputs['Normal'])
    me.materials.append(mat)
    if name in ['Stone','Navy']:
        bevel=ob.modifiers.new('Rounded edges','BEVEL')
        bevel.width=.008;bevel.segments=1;bevel.harden_normals=True
