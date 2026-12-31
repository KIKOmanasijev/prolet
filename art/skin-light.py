"""After humans.py, run blender -b --factory-startup --python-exit-code 1 --python art/skin-light.py, then npm run pack.
MakeHuman CC0. Bake only short-range self occlusion. Never bake the hairstyle, clothes or sun into a face.
"""
from pathlib import Path
import bpy
import numpy as np
import subprocess

root = Path(__file__).resolve().parents[1]
skins = root / '.art/dl/bl/extensions/.user/user_default/mpfb/data/skins'
size = 1024

for name, sex in [('man', 'male'), ('woman', 'female')]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(root / f'.art/{name}.glb'))
    scene = bpy.context.scene
    body = next(o for o in scene.objects if o.type == 'MESH' and any(m.name == 'skin' for m in o.data.materials))
    for o in scene.objects:
        o.hide_render = o.type == 'MESH' and o != body
    bpy.ops.object.select_all(action='DESELECT')
    body.select_set(True)
    bpy.context.view_layer.objects.active = body
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 4
    scene.render.bake.margin = 8
    mat = body.data.materials[0]
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    ao = nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 16
    ao.inputs['Distance'].default_value = .062
    emit = nodes.new('ShaderNodeEmission')
    links.new(ao.outputs['AO'], emit.inputs['Color'])
    links.new(emit.outputs[0], nodes.new('ShaderNodeOutputMaterial').inputs[0])
    mask = bpy.data.images.new('visibility', size, size, alpha=True, float_buffer=True)
    dest = nodes.new('ShaderNodeTexImage')
    dest.image = mask
    nodes.active = dest
    bpy.ops.object.bake(type='EMIT')
    visibility = np.array(mask.pixels[:],dtype='f').reshape(size,size,4)
    src = next((skins / f'young_caucasian_{sex}').glob('*diffuse*.png'))
    image = bpy.data.images.load(str(src))
    image.scale(size,size)
    pixels = np.array(image.pixels[:],dtype='f').reshape(size,size,4)
    relief = np.where(visibility[:,:,0] > 0, 1-visibility[:,:,0], 0)
    print('ao',name,relief.min(),relief.max(),relief.mean(),visibility.mean(axis=(0,1)))
    assert relief.max() > .2 and relief.mean() < .5
    pixels[:,:,:3] *= 1 - relief[:,:,None] * np.array([.35,.50,.53])
    image.pixels.foreach_set(pixels.ravel())
    temp = root / f'.art/{name}-cavity.png'
    image.file_format = 'PNG'
    image.filepath_raw = str(temp)
    image.save()
    subprocess.run(['cwebp','-quiet','-m','6','-q','79','-sharp_yuv',str(temp),'-o',str(root / f'src/art3d/skin-{name}.webp')],check=True)
