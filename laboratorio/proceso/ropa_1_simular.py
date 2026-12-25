"""Simula la remera y el short con el movimiento puesto. Tarda unos 10 minutos."""

import time
import bpy, numpy as np
from scipy.sparse import coo_matrix
from animar import cargar, C
from rutas import TRABAJO

rig, K = cargar(paso=1, ciclos=1.45, blend="jugador.blend")
sc = bpy.context.scene
FIN = int(K * 1.45)
sc.render.fps = 200
sc.frame_start = 0
sc.frame_end = FIN
O = lambda k: [o for o in bpy.data.objects if o.type == "MESH" and k in o.name][0]
body = [o for o in bpy.data.objects if o.name == "Cuerpo"][0]
rem, sho = O("polo"), O("trunks")
for o in (body, rem, sho):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    if o.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
for m in list(body.modifiers):
    if m.name.startswith("Delete"):
        body.modifiers.remove(m)
bpy.context.view_layer.objects.active = body
m = body.modifiers.new("col", "COLLISION")
body.collision.thickness_outer = 0.006
body.collision.cloth_friction = 8
body.collision.damping = 0.6
# copia del short que solo sirve para que la remera no lo atraviese
cp = sho.copy()
cp.data = sho.data.copy()
cp.name = "chocaShort"
sc.collection.objects.link(cp)
cp.modifiers.new("col", "COLLISION")
cp.collision.thickness_outer = 0.006
cp.collision.cloth_friction = 5


def tela(o, pin, masa, rig_, bend):
    o.shape_key_add(name="Basis")
    g = o.vertex_groups.new(name="pin")
    for v in o.data.vertices:
        g.add([v.index], float(np.clip(pin(v.co), 0, 1)), "REPLACE")
    sub = [m for m in o.modifiers if m.type == "SUBSURF"][0]
    sub.levels = 1
    m = o.modifiers.new("tela", "CLOTH")
    bpy.context.view_layer.objects.active = o
    while o.modifiers.find("tela") > o.modifiers.find(sub.name):
        with bpy.context.temp_override(object=o, active_object=o):
            bpy.ops.object.modifier_move_up(modifier="tela")
    s = m.settings
    s.quality = 10
    s.mass = masa
    s.tension_stiffness = s.compression_stiffness = rig_
    s.shear_stiffness = rig_ * 0.5
    s.bending_stiffness = bend
    s.air_damping = 1.5
    s.tension_damping = s.compression_damping = 8
    s.vertex_group_mass = "pin"
    s.pin_stiffness = 1.0
    s.rest_shape_key = o.data.shape_keys.key_blocks["Basis"]
    c = m.collision_settings
    c.use_collision = True
    c.distance_min = 0.004
    c.collision_quality = 3
    c.use_self_collision = False
    m.point_cache.frame_start = 0
    m.point_cache.frame_end = FIN
    return m


zr = [v.co.z for v in rem.data.vertices]
zs = [v.co.z for v in sho.data.vertices]
tr, br, ts, bs = max(zr), min(zr), max(zs), min(zs)
print("alturas", br, tr, bs, ts)


def pr(c):
    # fijo en cuello y hombros, libre hacia abajo y en el borde de las mangas
    h = (c.z - (tr - 0.17)) / 0.09
    x = max(0, (abs(c.x) - 0.20) / 0.10)
    y = max(0, min(1, h))
    # mangas: siguen al brazo cerca del hombro y se sueltan hacia el borde; axila sujeta para que no se arrugue sola
    m = max(0, 1 - max(0, abs(c.x) - 0.20) / 0.15)
    ax = max(0, 1 - ((abs(c.x) - 0.20) ** 2 + (c.z - (tr - 0.19)) ** 2) ** 0.5 / 0.11)
    return max(y * (0.35 + 0.65 * m), ax * 0.75, 0.45 * min(1, x) * m + 0.12 * min(1, x))


tela(rem, pr, 0.12, 14, 0.08)
tela(sho, lambda c: (c.z - (ts - 0.07)) / 0.04, 0.13, 14, 0.12)
for o in bpy.data.objects:
    if o.type == "MESH" and o not in (body, rem, sho, cp):
        o.hide_viewport = True
P = {o.name: [] for o in (rem, sho)}
t = time.time()
for f in range(0, FIN + 1):
    sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    if f >= 120:
        for o in (rem, sho):
            e = o.evaluated_get(dg)
            me = e.data
            a = np.empty(len(me.vertices) * 3, np.float32)
            me.vertices.foreach_get("co", a)
            P[o.name].append(a.reshape(-1, 3) @ C)
    if f % 100 == 0:
        print(f, round(time.time() - t, 1), flush=True)
out = {}
for o, n in ((rem, "remera"), (sho, "short")):
    A = np.array(P[o.name])
    print(n, A.shape, "extremos", A.min((0, 1)), A.max((0, 1)))
    L = A[FIN - 120 - K : FIN - 120].copy()
    B = 60
    for i in range(B):
        w = (i + 1) / B
        w = w * w * (3 - 2 * w)
        L[K - B + i] = (1 - w) * A[FIN - 120 - B + i] + w * A[FIN - 120 - K - B + i]
    print("salto bucle mm", np.abs(L[0] - L[-1]).max() * 1e3, "paso tipico", np.abs(np.diff(L, axis=0)).max((1, 2)).mean() * 1e3)
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    me.calc_loop_triangles()
    uv = np.empty(len(me.loops) * 2, np.float32)
    me.uv_layers.active.data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2)
    lv = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", lv)
    tri = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get("loops", tri)
    key, inv = np.unique(np.c_[lv, (uv * 8192).round()].astype(np.int64), axis=0, return_inverse=True)
    ed = np.array([e.vertices[:] for e in me.edges])
    V = L.shape[1]
    dg_ = np.bincount(ed.ravel(), minlength=V)[:, None]
    borde = np.zeros(V, bool)
    cnt = {}
    for q in me.polygons:
        for k in q.edge_keys:
            cnt[k] = cnt.get(k, 0) + 1
    for k, c_ in cnt.items():
        if c_ == 1:
            borde[list(k)] = True
    S = coo_matrix((np.ones(len(ed) * 2), (np.r_[ed[:, 0], ed[:, 1]], np.r_[ed[:, 1], ed[:, 0]])), (V, V)).tocsr()
    for _ in range(3):
        for sg in (0.5, -0.52):
            for i in range(len(L)):
                d = S @ L[i] / dg_ - L[i]
                d[borde] *= 0
                L[i] += sg * d
    out[n + "_pos"] = np.roll(L, (FIN - K) % K, axis=0)[::4]
    out[n + "_map"] = key[:, 0].astype(np.uint16)
    out[n + "_uv"] = (key[:, 1:] / 8192).astype(np.float32)
    out[n + "_idx"] = inv.reshape(-1)[tri].astype(np.uint16)
np.savez(TRABAJO / "tela-simulada.npz", **out)
