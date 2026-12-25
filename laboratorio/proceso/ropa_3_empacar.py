"""Guarda la ropa para la página: sitio/datos/tela.bin y tela.json."""

import bpy, numpy as np, json
from animar import C
from rutas import TRABAJO, SITIO

bpy.ops.wm.open_mainfile(filepath=str(TRABAJO / "jugador.blend"))
z = np.load(TRABAJO / "tela.npz")
rig = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
rig.data.pose_position = "REST"
meta = {}
buf = b""


def put(n, a):
    global buf
    while len(buf) % 4:
        buf += b"\0"
    meta[n] = dict(o=len(buf), n=int(a.size), t=a.dtype.name)
    buf += a.tobytes()


for n, k in (("remera", "polo"), ("short", "trunks")):
    o = [o for o in bpy.data.objects if o.type == "MESH" and k in o.name][0]
    [m for m in o.modifiers if m.type == "SUBSURF"][0].levels = 1
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    a = np.empty(len(e.vertices) * 3, np.float32)
    e.vertices.foreach_get("co", a)
    a = (a.reshape(-1, 3) @ C).astype(np.float32)
    p = z[n + "_pos"]
    assert len(a) == p.shape[1], (len(a), p.shape)
    print(n, p.shape, a.min(0), a.max(0))
    lo, hi = p.min((0, 1)), p.max((0, 1))
    q = ((p - lo) / (hi - lo) * 65535).round().astype(np.uint16)
    meta[n] = dict(T=p.shape[0], V=p.shape[1], lo=lo.tolist(), hi=hi.tolist())
    b = n + "_"
    put(b + "pos", q)
    put(b + "map", z[b + "map"])
    put(b + "uv", z[b + "uv"])
    ix = z[b + "idx"]
    if n == "short":  # la cintura queda debajo de la remera: no se dibuja
        t = ix.reshape(-1, 3)
        ix = t[a[z[b + "map"][t]][..., 1].min(1) < 0.975].ravel()
    put(b + "idx", ix)
    put(b + "rest", a)
open(SITIO / "datos/tela.bin", "wb").write(buf)
json.dump(meta, open(SITIO / "datos/tela.json", "w"))
