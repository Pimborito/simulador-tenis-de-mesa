"""Exporta el cuerpo que usa la página, sin la piel que queda tapada por la ropa."""

import bpy
from mathutils.bvhtree import BVHTree
import bmesh
from rutas import TRABAJO, SITIO

bpy.ops.wm.open_mainfile(filepath=str(TRABAJO / "juego.blend"))
D = bpy.data.objects
dg = bpy.context.evaluated_depsgraph_get()
D["Cuerpo"].parent.data.pose_position = "REST"
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
TR = [BVHTree.FromObject(D[n], dg) for n in ("Remera", "Short")]
for n in ("Remera", "Short"):
    bpy.data.objects.remove(D[n], do_unlink=True)
for o in list(D):
    if o.type in ("LIGHT", "CAMERA"):
        bpy.data.objects.remove(o)
o = D["Cuerpo"]
bm = bmesh.new()
bm.from_mesh(o.data)
gi = {g.index: g.name for g in o.vertex_groups}
dl = bm.verts.layers.deform.active
rm = []
bm.normal_update()
tap = set()
for v in bm.verts:
    if any(t.ray_cast(v.co - v.normal * 0.004, v.normal, 0.12)[0] is not None for t in TR) and (
        1.05 <= v.co.z < (1.535 if abs(v.co.x) > 0.085 else 1.49) or 0.83 < v.co.z < 0.955
    ):
        tap.add(v.index)
for _ in range(1):
    tap = (
        {i for i in tap if all(e.other_vert(bm.verts[i]).index in tap for e in bm.verts[i].link_edges)}
        if not bm.verts.ensure_lookup_table()
        else tap
    )
for v in bm.verts:
    w = {gi[k]: x for k, x in v[dl].items()}
    z = v.co.z
    t = sum(x for k, x in w.items() if k.startswith(("spine", "pelvis", "clav")))
    if (t > 0.6 and 1.05 < z < 1.45) or v.index in tap:
        rm.append(v)
print("piel oculta", len(rm), "de", len(bm.verts))
bmesh.ops.delete(bm, geom=rm, context="VERTS")
bm.to_mesh(o.data)
h = D["Pelo"]
n = [v.normal.copy() for v in h.data.vertices]
for v, k in zip(h.data.vertices, n):
    v.co += k * 0.004
bpy.ops.export_scene.gltf(
    filepath=str(SITIO / "datos/jugador.glb"),
    export_format="GLB",
    export_animations=False,
    export_skins=True,
    export_image_format="WEBP",
    export_image_quality=90,
)
