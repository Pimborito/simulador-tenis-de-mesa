"""Repasa la ropa cuadro por cuadro: cose las piezas sueltas, quita tirones y evita que se atraviese con el cuerpo."""

import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.sparse import coo_matrix
from scipy.ndimage import gaussian_filter1d as G
from animar import cargar, C
from scipy.sparse.csgraph import connected_components
from rutas import TRABAJO

rig, K = cargar(paso=1, blend="jugador.blend")
sc = bpy.context.scene
z = dict(np.load(TRABAJO / "tela-simulada.npz"))
body = [o for o in bpy.data.objects if o.name == "Cuerpo"][0]
for m in list(body.modifiers):
    if m.name.startswith("Delete"):
        body.modifiers.remove(m)
for o in bpy.data.objects:
    if o.type == "MESH" and o != body and "polo" not in o.name and "trunks" not in o.name:
        o.hide_viewport = True
PR = [next(o for o in bpy.data.objects if o.type == "MESH" and k in o.name) for k in ("polo", "trunks")]
for o in PR:
    [m for m in o.modifiers if m.type == "SUBSURF"][0].levels = 1


def topo(n):
    t = z[n + "_map"][z[n + "_idx"]].reshape(-1, 3).astype(int)
    V = z[n + "_pos"].shape[1]
    e = np.r_[t[:, :2], t[:, 1:], t[:, [0, 2]]]
    S = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (V, V)).tocsr()
    S.data[:] = 1
    return t, S, np.asarray(S.sum(1))


R, S_ = z["remera_pos"].copy(), z["short_pos"].copy()
tr, Sr, dr = topo("remera")
ts, Ss, ds = topo("short")


def lee(o, dg):
    g_ = o.evaluated_get(dg).data
    q = np.empty(len(g_.vertices) * 3, np.float32)
    g_.vertices.foreach_get("co", q)
    return q.reshape(-1, 3) @ C


# --- costura: las piezas sueltas (dobladillo, puños, cuello, botones) siguen a la tela principal
# prenda en reposo: con ella se sabe que pieza cose con cual
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
arm.data.pose_position = "REST"
REPOSO = {n: lee(o, bpy.context.evaluated_depsgraph_get()) for n, o in zip(("remera", "short"), PR)}
arm.data.pose_position = "POSE"
rst = REPOSO.get


def costura(n, t, S):
    k, l = connected_components(S)
    c = np.bincount(l)
    print(n, "piezas", sorted(c)[::-1][:12])
    p = c.argmax()
    r = rst(n)
    tp = t[l[t[:, 0]] == p]
    su = np.where(l != p)[0]
    arb = BVHTree.FromPolygons(r.tolist(), tp.tolist())
    tri = np.array([tp[arb.find_nearest(Vector(r[i]))[2]] for i in su]) if len(su) else np.zeros((0, 3), int)

    def marco(P):
        a, b, c = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]
        e = b - a
        e /= np.linalg.norm(e, axis=1, keepdims=True)
        m = np.cross(e, c - a)
        m /= np.linalg.norm(m, axis=1, keepdims=True)
        return (a + b + c) / 3, np.stack([e, np.cross(m, e), m], 2)

    o, M = marco(r)
    loc = np.einsum("nji,nj->ni", M, r[su] - o)
    nb = S[su][:, su]
    dn = np.asarray(nb.sum(1))

    def f(P):
        P = P.copy()
        o, M = marco(P)
        q = o + np.einsum("nij,nj->ni", M, loc)
        d = q - r[su]
        for _ in range(4):
            d = 0.5 * d + 0.5 * (nb @ d / np.maximum(dn, 1))
        P[su] = r[su] + d
        return P

    return f


def empuje(P, tree, sep, mx):
    D = np.zeros_like(P)
    for i, p in enumerate(P):
        q, n, _, d = tree.find_nearest(Vector(p), mx)
        if q is None:
            continue
        s = (Vector(p) - q).dot(n)
        if s < sep:
            D[i] = np.array(n) * (sep - s)
    return D


def aplicar(A, arboles, S, d):
    out = A.copy()
    for t, sep, mx in arboles:
        for _ in range(3):
            D = empuje(out, t, sep, mx)
            for _ in range(2):  # reparte el empuje a los vecinos para que no queden picos
                a = S @ D / d
                D = np.where(np.linalg.norm(a, axis=1, keepdims=True) > np.linalg.norm(D, axis=1, keepdims=True), a, D)
            out += D * 0.9
    return out


cR, cS = costura("remera", tr, Sr), costura("short", ts, Ss)
rr = rst("remera")
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
manga = np.maximum(sm(np.abs(rr[:, 0]), 0.165, 0.235), sm(rr[:, 1], 1.36, 1.46))[:, None] * 0.93


QR, QS = [], []
for f in range(len(R)):
    sc.frame_set(f * 4)
    dg = bpy.context.evaluated_depsgraph_get()
    QR.append(lee(PR[0], dg))
    QS.append(lee(PR[1], dg))


def relativo(P, Q, mx, mz, n):  # desplazamiento de la tela respecto de la prenda pegada al cuerpo: ahi se suaviza y se limita
    D = P - Q
    l = np.linalg.norm(D, axis=2, keepdims=True) + 1e-9
    D = D / l * mx * np.tanh(l / mx) * (1 - mz)
    a = np.linalg.norm(np.roll(D, -1, 0) - 2 * D + np.roll(D, 1, 0), axis=2).max(0)
    w = np.clip((a - 0.002) / 0.008, 0, 1)[None, :, None]
    D = G(D, 1.0, axis=0, mode="wrap") * (1 - w) + G(D, 3.0, axis=0, mode="wrap") * w
    print(
        n,
        "tiron relativo mm antes",
        round(a.max() * 1e3, 1),
        "despues",
        round(np.linalg.norm(np.roll(D, -1, 0) - 2 * D + np.roll(D, 1, 0), axis=2).max() * 1e3, 1),
    )
    return Q + D


R = relativo(R, np.array(QR), 0.055, manga, "remera")
S_ = relativo(S_, np.array(QS), 0.05, 0.0, "short")
for f in range(len(R)):
    sc.frame_set(f * 4)
    dg = bpy.context.evaluated_depsgraph_get()
    e = body.evaluated_get(dg).data
    R[f] = cR(R[f])
    S_[f] = cS(S_[f])
    v = np.empty(len(e.vertices) * 3, np.float32)
    e.vertices.foreach_get("co", v)
    v = v.reshape(-1, 3) @ C
    tb = BVHTree.FromPolygons(v.tolist(), [p.vertices[:] for p in e.polygons])
    S_[f] = aplicar(S_[f], [(tb, 0.006, 0.05)], Ss, ds)
    R[f] = aplicar(R[f], [(tb, 0.006, 0.045)], Sr, dr)
    # el short con normales hacia afuera
    tt = ts
    c = S_[f][tt].mean(1) - S_[f].mean(0)
    n = np.cross(S_[f][tt[:, 1]] - S_[f][tt[:, 0]], S_[f][tt[:, 2]] - S_[f][tt[:, 0]])
    if (n * c).sum() < 0:
        tt = tt[:, ::-1]
    R[f] = aplicar(R[f], [(BVHTree.FromPolygons(S_[f].tolist(), tt.tolist()), 0.009, 0.05)], Sr, dr)
    R[f] = cR(R[f])
z["remera_pos"] = R
z["short_pos"] = S_
np.savez(TRABAJO / "tela.npz", **z)
