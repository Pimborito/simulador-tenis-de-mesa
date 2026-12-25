"""Pone el movimiento en el esqueleto de Blender (lo usan los pasos de la ropa)."""

import bpy, numpy as np, mathutils as mu
from rutas import TRABAJO

C = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)  # gltf->blender


def cargar(paso=1, ciclos=1, blend="juego.blend"):
    bpy.ops.wm.open_mainfile(filepath=str(TRABAJO / blend))
    z = np.load(TRABAJO / "postura.npz")
    rig = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
    K = len(z["root"])
    bones = rig.data.bones
    order = []

    def rec(b):
        order.append(b)
        [rec(c) for c in b.children]

    [rec(b) for b in bones if not b.parent]
    for pb in rig.pose.bones:
        pb.rotation_mode = "QUATERNION"
    for f in range(0, int(K * ciclos) + 1, paso):
        k = f % K
        P = {}
        for b in order:
            R = np.array(b.matrix_local)
            if "W_" + b.name in z and b.name != "Root":
                rot = C @ z["W_" + b.name][k] @ C.T @ R[:3, :3]
            else:
                rot = R[:3, :3]
            pb = rig.pose.bones[b.name]
            T = np.eye(4)
            T[:3, :3] = rot
            if b.parent:
                rl = np.linalg.inv(np.array(b.parent.matrix_local)) @ R
                T[:3, 3] = (P[b.parent.name] @ rl)[:3, 3]
                base = P[b.parent.name] @ rl
            else:
                base = R
                T[:3, 3] = R[:3, 3]
            if b.name == "pelvis":
                T[:3, 3] = C @ z["root"][k]
            P[b.name] = T
            m = np.linalg.inv(base) @ T
            q = mu.Matrix(m).to_quaternion()
            if f and q.dot(pb.rotation_quaternion) < 0:
                q = -q
            pb.rotation_quaternion = q
            pb.keyframe_insert("rotation_quaternion", frame=f)
            if b.name == "pelvis":
                pb.location = m[:3, 3]
                pb.keyframe_insert("location", frame=f)
    return rig, K
