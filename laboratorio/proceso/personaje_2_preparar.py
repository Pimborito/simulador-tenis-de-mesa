"""Prepara el jugador para tiempo real: huesos de torsión, ojos y masas musculares."""

import bpy, mathutils as mu
from rutas import TRABAJO

bpy.ops.wm.open_mainfile(filepath=str(TRABAJO / "jugador.blend"))
D = bpy.data.objects
rig = [o for o in D if o.type == "ARMATURE"][0]
N = {
    "eyebrow": "Cejas",
    "eyelash": "Pestanas",
    "high-poly": "Ojos",
    "trunks": "Short",
    "polo": "Remera",
    "shoes": "Zapatillas",
    "short04": "Pelo",
}


def act(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


# huesos de torsión
act(rig)
bpy.ops.object.mode_set(mode="EDIT")
eb = rig.data.edit_bones
for s in "lr":
    for n in ("lowerarm", "upperarm"):
        a = eb[f"{n}_{s}"]
        t = eb.new(f"{n}_twist_{s}")
        t.head = a.head.copy() if n == "upperarm" else a.head.lerp(a.tail, 0.5)
        t.tail = a.head.lerp(a.tail, 0.5) if n == "upperarm" else a.tail.copy()
        t.roll = a.roll
        t.parent = a
# ojos con giro propio y masas musculares que rebotan
oj = [o for o in D if "high-poly" in o.name][0]
for s, sg in (("l", 1), ("r", -1)):
    cs = [v.co for v in oj.data.vertices if v.co.x * sg > 0]
    c = sum(cs, mu.Vector()) / len(cs)
    e = eb.new("ojo_" + s)
    e.head = c
    e.tail = c + mu.Vector((0, -0.03, 0))
    e.parent = eb["head"]
    for n in ("thigh", "calf", "upperarm"):
        a = eb[f"{n}_{s}"]
        t = eb.new(f"m_{n}_{s}")
        t.head = a.head.lerp(a.tail, 0.4)
        t.tail = t.head + (a.tail - a.head) * 0.2
        t.roll = a.roll
        t.parent = a
bpy.ops.object.mode_set(mode="OBJECT")
B = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in rig.data.bones}
for o in [o for o in D if o.type == "MESH"]:
    for k, v in N.items():
        if k in o.name:
            o.name = v
    act(o)
    if o.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
    for m in list(o.modifiers):
        if m.type == "ARMATURE":
            continue
        if m.type == "SUBSURF":
            m.levels = m.render_levels = 2 if o.name == "Short" else 1
        bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0)
        bpy.ops.object.modifier_apply(modifier=m.name)
    vg = o.vertex_groups
    for g in list(vg):
        if g.name not in B:
            vg.remove(g)
    for s in "lr":
        for n in ("lowerarm", "upperarm"):
            g = vg.get(f"{n}_{s}")
            if not g:
                continue
            tg = vg.get(f"{n}_twist_{s}") or vg.new(name=f"{n}_twist_{s}")
            h, t = B[f"{n}_{s}"]
            ax = t - h
            for v in o.data.vertices:
                w = next((x.weight for x in v.groups if x.group == g.index), 0)
                if w <= 0:
                    continue
                u = max(0, min(1, (v.co - h).dot(ax) / ax.length_squared))
                k = u if n == "lowerarm" else 1 - u
                g.add([v.index], w * (1 - k), "REPLACE")
                tg.add([v.index], w * k, "REPLACE")
    if o.name == "Ojos":
        for g in list(vg):
            vg.remove(g)
        for s, sg in (("l", 1), ("r", -1)):
            vg.new(name="ojo_" + s).add([v.index for v in o.data.vertices if v.co.x * sg > 0], 1.0, "REPLACE")
    if o.name == "Cuerpo":
        import math

        for s in "lr":
            for n, f in (("thigh", 0.6), ("calf", 0.75), ("upperarm", 0.5)):
                g = vg.get(f"{n}_{s}")
                tg = vg.new(name=f"m_{n}_{s}")
                h, t = B[f"{n}_{s}"]
                ax = t - h
                for v in o.data.vertices:
                    w = next((x.weight for x in v.groups if x.group == g.index), 0)
                    if w < 0.05:
                        continue
                    u = (v.co - h).dot(ax) / ax.length_squared
                    c = h + ax * u
                    ra = v.co - c
                    k = (
                        max(0, math.sin(math.pi * max(0, min(1, u)) ** 0.75))
                        * (0.5 + 0.5 * max(0, ra.normalized().y if ra.length > 0 else 0))
                        * f
                    )
                    g.add([v.index], w * (1 - k), "REPLACE")
                    tg.add([v.index], w * k, "REPLACE")
    # un solo material simple con su textura
    img = None
    for sl in o.material_slots:
        for nd in (sl.material.node_tree.nodes if sl.material else []):
            if nd.type == "TEX_IMAGE" and nd.image and "NRM" not in nd.image.name:
                img = nd.image
    o.data.materials.clear()
    m = bpy.data.materials.new("m" + o.name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Roughness"].default_value = 0.6
    if img:
        if max(img.size) > 2048:
            img.scale(2048, 2048)
        t = m.node_tree.nodes.new("ShaderNodeTexImage")
        t.image = img
        m.node_tree.links.new(t.outputs[0], p.inputs["Base Color"])
        if o.name in ("Pelo", "Cejas", "Pestanas", "Ojos"):
            m.node_tree.links.new(t.outputs[1], p.inputs["Alpha"])
    o.data.materials.append(m)
    for f in o.data.polygons:
        f.use_smooth = True
        f.material_index = 0
    print(o.name, len(o.data.vertices), img and (img.name, tuple(img.size)))
print(
    "huesos",
    {
        n: [round(x, 3) for x in B[n][0]]
        for n in (
            "pelvis",
            "spine_03",
            "neck_01",
            "head",
            "upperarm_r",
            "lowerarm_r",
            "hand_r",
            "thigh_r",
            "calf_r",
            "foot_r",
            "ball_r",
        )
    },
)
bpy.ops.wm.save_as_mainfile(filepath=str(TRABAJO / "juego.blend"))
bpy.ops.export_scene.gltf(
    filepath=str(TRABAJO / "jugador.glb"),
    export_format="GLB",
    export_animations=False,
    export_skins=True,
    export_image_format="WEBP",
    export_image_quality=88,
    export_apply=False,
    export_tangents=False,
)
