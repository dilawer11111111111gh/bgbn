# Blender (4.x) headless: import a set exported from three.js, give it real 3D finish (merged verts, bevelled edges),
# light it with a warm sun + blue sky in Cycles, BAKE the diffuse lighting (direct + bounce, soft shadows, contact shading)
# into lightmaps on a second UV set, and export a GLB (+ lightmap PNGs) that the three.js renderer multiplies over the textures.
# usage: blender -b --factory-startup --python bake_set.py -- <in.glb> <out_dir> <name> <res_main> <samples>
import bpy, bmesh, sys, os, math, numpy as np
from mathutils import Vector
argv = sys.argv[sys.argv.index('--') + 1:]
IN, OUT, NAME, RES, SAMPLES = argv[0], argv[1], argv[2], int(argv[3]), int(argv[4])
os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.import_scene.gltf(filepath=IN, merge_vertices=True)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
print('imported', len(meshes))
# ---- real 3D finish: weld the triangles back together, then round every hard edge (catches light like a real model) ----
for o in meshes:
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0006); bm.to_mesh(o.data); bm.free()
    dims = o.dimensions; small = min(dims.x, dims.y, dims.z)
    if o.name.startswith('B') and max(dims) > 0.05 and len(o.data.polygons) < 400000:
        m = o.modifiers.new('bevel', 'BEVEL'); m.width = 0.02 if small > 0.06 else 0.006; m.segments = 1; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(40); m.harden_normals = False; m.use_clamp_overlap = True
bpy.ops.object.select_all(action='DESELECT')
for o in meshes:
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    for m in list(o.modifiers):
        try: bpy.ops.object.modifier_apply(modifier=m.name)
        except Exception as e: print('bevel skip', o.name, e)
    o.select_set(False)
# ---- bake groups: big flat grounds on their own; everything else split into regions (one per building) so each gets a sharp lightmap ----
grounds = [o for o in meshes if len(o.data.polygons) <= 4 and o.dimensions.x > 30 and o.dimensions.y > 10]
rest = [o for o in meshes if o not in grounds]
def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    J = bpy.context.view_layer.objects.active; J.name = name; J.data.name = name; return J
def region_of(c):   # c = Blender world coords; three.js X = c.x, Z = -c.y
    X, Z = c.x, -c.y
    if NAME == 'house': return 'SET'
    if Z >= 19.5: return 'yards'
    if abs(X) > 23: return 'farL' if X < 0 else 'farR'
    if Z < -6.6: return 'n%d' % sum(X > b for b in (-13.0, -4.3, 4.5, 13.4))
    if Z > 9.8: return 's%d' % sum(X > b for b in (-12.2, -3.4, 5.3, 13.9))
    return 'mid'
SIZE = {'farL': 1024, 'farR': 1024}
groups = []
if rest:
    J = join(rest, NAME + '_ALL'); mw = J.matrix_world
    cls = [region_of(mw @ p.center) for p in J.data.polygons]
    for r in sorted(set(cls)):
        me = J.data.copy(); ob = bpy.data.objects.new(NAME + '_' + r, me); bpy.context.collection.objects.link(ob); ob.matrix_world = mw
        bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if cls[f.index] != r], context='FACES'); bm.to_mesh(me); bm.free()
        if len(me.polygons): groups.append((ob, SIZE.get(r, RES)))
        else: bpy.data.objects.remove(ob, do_unlink=True)
    bpy.data.objects.remove(J, do_unlink=True)
for i, g in enumerate(grounds): g.name = NAME + '_GROUND%d' % i; groups.append((g, 2048))
print('groups', [(g.name, len(g.data.polygons), r) for g, r in groups], flush=True)
# ---- lightmap UVs ----
for J, res in groups:
    me = J.data
    if 'LM' not in me.uv_layers: me.uv_layers.new(name='LM')
    me.uv_layers.active = me.uv_layers['LM']
    bpy.ops.object.select_all(action='DESELECT'); J.select_set(True); bpy.context.view_layer.objects.active = J
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    if len(me.polygons) <= 4: bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=0.01)
    else:
        bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.002, area_weight=0.0, scale_to_bounds=False)
        bpy.ops.uv.pack_islands(rotate=True, margin=0.003)
    bpy.ops.object.mode_set(mode='OBJECT')
    for uv in me.uv_layers: uv.active_render = (uv.name != 'LM')
# ---- light: warm low-ish sun from the south-east + blue sky ----
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = False; sc.cycles.use_preview_denoising = False; sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 3
sun_dir = Vector((0.45, -0.5, 0.78)).normalized()   # three.js (x, y, z) = (0.45, 0.78, 0.5) -> Blender (x, -z, y)
bpy.ops.object.light_add(type='SUN'); S = bpy.context.object; S.data.energy = 3.0; S.data.angle = math.radians(3.0); S.data.color = (1.0, 0.92, 0.80)
S.rotation_euler = (-sun_dir).to_track_quat('-Z', 'Y').to_euler()
W = bpy.data.worlds.new('sky'); sc.world = W; W.use_nodes = True; bg = W.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.50, 0.66, 0.95, 1); bg.inputs[1].default_value = 0.85
if NAME == 'house':   # indoors: warm lamp in the room + daylight through the open top/window
    bpy.ops.object.light_add(type='POINT', location=(200.5, -0.5, 2.8)); L = bpy.context.object; L.data.energy = 900; L.data.color = (1.0, 0.85, 0.62); L.data.shadow_soft_size = 0.6
# ---- bake diffuse light (no albedo) into each group's lightmap ----
for J, res in groups:
    img = bpy.data.images.new('lm_' + J.name, res, res, alpha=False, float_buffer=True)
    for slot in J.material_slots:
        mat = slot.material
        if mat is None: continue
        mat.use_nodes = True; nt = mat.node_tree; n = nt.nodes.get('LMBAKE') or nt.nodes.new('ShaderNodeTexImage'); n.name = 'LMBAKE'; n.image = img
        for x in nt.nodes: x.select = False
        n.select = True; nt.nodes.active = n
    bpy.ops.object.select_all(action='DESELECT'); J.select_set(True); bpy.context.view_layer.objects.active = J
    J.data.uv_layers.active = J.data.uv_layers['LM']
    print('baking', J.name, res, len(J.data.polygons), flush=True)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=8, use_clear=True)
    px = np.array(img.pixels[:], dtype=np.float32).reshape(res, res, 4)[:, :, :3]
    for _ in range(2):   # gentle denoise (box blur) – lighting only, the colour detail stays in the textures
        px = (px + np.roll(px, 1, 0) + np.roll(px, -1, 0) + np.roll(px, 1, 1) + np.roll(px, -1, 1)) / 5.0
    enc = np.clip(px / 4.0, 0, 1) ** (1 / 2.2)   # stored as (light/4) in sRGB: three.js decodes and multiplies by 4
    out = bpy.data.images.new('png_' + J.name, res, res, alpha=False); out.colorspace_settings.name = 'Non-Color'
    out.pixels = np.concatenate([enc, np.ones((res, res, 1), np.float32)], axis=2).ravel().tolist()
    out.filepath_raw = os.path.join(OUT, 'lm_' + J.name + '.jpg'); out.file_format = 'JPEG'; sc.render.image_settings.quality = 92; out.save()
    for slot in J.material_slots:
        if slot.material and slot.material.node_tree.nodes.get('LMBAKE'): slot.material.node_tree.nodes.remove(slot.material.node_tree.nodes['LMBAKE'])
    J.data.uv_layers.active = J.data.uv_layers[0]
    print('baked', J.name, float(px.mean()), flush=True)
# ---- export ----
bpy.ops.object.select_all(action='DESELECT')
for J, res in groups: J.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, NAME + '_baked.glb'), export_format='GLB', use_selection=True, export_texcoords=True, export_normals=True, export_materials='EXPORT', export_yup=True, export_apply=True)
print('done', [J.name for J, r in groups])
