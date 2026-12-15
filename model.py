# Run with Blender 4.2 from the project directory.
exec(compile(open("architecture.py",encoding="utf8").read(),"architecture.py","exec"))
mats={0x106197:bpy.data.materials['Navy'],0xeeeae1:bpy.data.materials['Porcelain']}
glass=bpy.data.materials.new('Blue glazing')
glass.diffuse_color=(.08,.32,.54,.48)
glass.use_nodes=True
bs=glass.node_tree.nodes.get('Principled BSDF')
bs.inputs['Base Color'].default_value=(.038,.174,.292,1)
bs.inputs['Metallic'].default_value=.48
bs.inputs['Roughness'].default_value=.12
bs.inputs['Alpha'].default_value=.49
glass.surface_render_method='DITHERED'
for side in (-1,1):
    for z,h in [(2,4),(12.25,16.5)]:
        bpy.ops.mesh.primitive_cube_add(size=1,location=(19*side,-.2,z))
        ob=bpy.context.object
        ob.name="FacadeGlass"
        ob.scale=(34 if z==2 else 25,.031,h)
        ob.data.materials.append(glass)
logo=bpy.data.materials.new('TTA')
logo.use_nodes=True
im=logo.node_tree.nodes.new('ShaderNodeTexImage')
im.image=bpy.data.images.load(os.path.abspath('tta.png'))
im.image.pack()
logo.node_tree.links.new(im.outputs[0],logo.node_tree.nodes.get('Principled BSDF').inputs[0])
for y,z,size in [(-.87,19.1,2),(-3.43,4.24,1.14)]:
    bpy.ops.mesh.primitive_plane_add(size=size,location=(0,y,z),rotation=(math.pi/2,0,0))
    bpy.context.object.name="Badge"
    bpy.context.object.data.materials.append(logo)
for text,x,y,z,width in [('TOSHKENT TIBBIYOT AKADEMIYASI',0,-64.36,4.56,11.7),('TOSHKENT TIBBIYOT AKADEMIYASI',0,-.716,22.57,15),('TOSHKENT TIBBIYOT',-3.6,-3.39,4.46,5),('AKADEMIYASI',-3.6,-3.39,4.03,5.5),('TASHKENT MEDICAL',3.6,-3.39,4.46,5),('ACADEMY',3.6,-3.39,4.03,5.5)]:
    bpy.ops.object.text_add(location=(x,y,z),rotation=(math.pi/2,0,0))
    ob=bpy.context.object
    ob.name='Inscription'
    ob.data.body=text
    ob.data.align_x='CENTER'
    ob.data.align_y='CENTER'
    ob.data.materials.append(mats[0xeeeae1])
    bpy.context.view_layer.update()
    ob.data.size=width/ob.dimensions.x
# Static cloth in the editable asset. The browser draws animated replacements.
def cloth_material(name, color):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*color,1)
    return m
blue=cloth_material('Azure',(.002,.31,.52))
green=cloth_material('Green',(.006,.43,.08))
red=cloth_material('Crimson',(.72,.012,.028))
snow=cloth_material('White',(1,1,1))
def cloth(x,z,w,h,m,depth):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-5-depth,z))
    ob=bpy.context.object;ob.name='Cloth';ob.scale=(w,.01,h)
    ob.data.materials.append(m)
cloth(-9.5,12.6,3.4,1.7,snow,0)
cloth(9.5,12.6,3.4,1.7,red,0)
for offset,m in [(.578,blue),(0,snow),(-.578,green)]:cloth(9.5,12.6+offset,3.4,.544,m,.012)
for x,m in [(8.1,snow),(8.16,blue)]:
    bpy.ops.mesh.primitive_circle_add(vertices=40,radius=.198,fill_type='NGON',location=(x,-5.03-(x-8.1)*.04,13.178),rotation=(math.pi/2,0,0))
    bpy.context.object.name='Cloth'
    bpy.context.object.data.materials.append(m)
for row in range(3):
    for j in range(3+row):
        verts=[]
        for i in range(10):
            t=math.pi*i/5;r=.054 if i%2==0 else .022
            verts.append((8.99-.131*j+r*math.sin(t),-5.04,13.31-row*.13+r*math.cos(t)))
        me=bpy.data.meshes.new('Star')
        me.from_pydata(verts,[],[tuple(reversed(range(10)))])
        me.materials.append(snow)
        scene.collection.objects.link(bpy.data.objects.new('Cloth',me))
bpy.ops.mesh.primitive_plane_add(size=1.22,location=(-9.5,-5.03,12.6),rotation=(math.pi/2,0,0))
bpy.context.object.name='Badge'
bpy.context.object.data.materials.append(logo)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('campus.glb'),export_format='GLB',export_apply=True,export_yup=True,export_cameras=False,export_lights=False)
with open('campus-offline.js','w') as out:
    out.write('window.campusBase64="'+base64.b64encode(open('campus.glb','rb').read()).decode()+'";')
# Static landscape proxies for the editable scene. Animated foliage is generated in Three.js.
for kind in [2,3]:
    if kind==1: bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=.5,depth=1)
    if kind==2: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.5)
    if kind==3: bpy.ops.mesh.primitive_uv_sphere_add(radius=.5)
    base=bpy.context.object
    palette={}
    for x,y,z,w,h,d,c,a in data[kind]:
        if kind==1 and w in (.32,.45):continue
        if c not in palette:
            m=bpy.data.materials.new(hex(c))
            m.diffuse_color=[(((c>>i)&255)/255)**2.2 for i in (16,8,0)]+[1]
            palette[c]=base.data.copy()
            palette[c].materials.append(m)
        ob=bpy.data.objects.new('Landscape',palette[c])
        scene.collection.objects.link(ob)
        ob.location=(x,-z,y);ob.scale=(w,d,h);ob.rotation_euler.z=a
    bpy.data.objects.remove(base,do_unlink=True)

bpy.ops.object.light_add(type='SUN',location=(34,-42,60))
sun=bpy.context.object
sun.data.energy=3
sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(-4,-49,5.6))
cam=bpy.context.object
cam.rotation_euler=(Vector((0,0,7))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=23
scene=bpy.context.scene
scene.camera=cam
scene.world=bpy.data.worlds.new('Sky')
scene.world.color=(.36,.55,.82)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.shading.color_type='MATERIAL'
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('TOSHMI CITY.blend'),compress=True)
