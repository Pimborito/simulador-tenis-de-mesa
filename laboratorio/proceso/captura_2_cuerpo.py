"""Reconstruye el cuerpo en 3D cuadro por cuadro con NLF (24 articulaciones).

Uso: python3 captura_2_cuerpo.py video detector.npz desde hasta salida.npz pasadas lente cada
"""

import torch, torchvision, cv2, time, numpy as np, sys
from scipy.ndimage import gaussian_filter1d as G
from rutas import TRABAJO

vid, npz, a, b, out, aug = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5], int(sys.argv[6])
torch.set_num_threads(2)
m = torch.jit.load(str(TRABAJO / "nlf.pt"), map_location="cpu").eval()
st = int(sys.argv[8]) if len(sys.argv) > 8 else 1
P = np.load(npz)["P"][:, :, :3]
c = cv2.VideoCapture(vid)
c.set(1, a)
H = []
t = time.time()
f_ = float(sys.argv[7]) if len(sys.argv) > 7 else 1500.0
lo = np.nanmin(P[a:b, :, :2], 1)
hi = np.nanmax(P[a:b, :, :2], 1)
lo, hi = (G(np.where(np.isnan(x), np.nanmedian(x, 0), x), 4, axis=0) for x in (lo, hi))
w = hi - lo
lo -= w * [0.12, 0.16]
hi += w * [0.12, 0.06]
# alcanza con mirar alrededor del jugador: el cuadro entero de un video grande tarda mucho más
x0, y0 = np.maximum(lo.min(0) - 60, 0).astype(int)
x1, y1 = (hi.max(0) + 60).astype(int)
with torch.inference_mode():
    for i in range(0, (b - a) // st, 4):
        F = []
        n = min(4, (b - a) // st - i)
        for _ in range(n):
            x = c.read()[1]
            h, wd = x.shape[:2]
            F.append(cv2.cvtColor(x[y0:y1, x0:x1], cv2.COLOR_BGR2RGB))
            [c.grab() for _ in range(st - 1)]
        K = torch.tensor([[f_, 0, wd / 2 - x0], [0, f_, h / 2 - y0], [0, 0, 1.0]], dtype=torch.float32)[None].repeat(n, 1, 1)
        bx = [torch.tensor([[*(lo[(i + k) * st] - [x0, y0]), *(hi - lo)[(i + k) * st]]], dtype=torch.float32) for k in range(n)]
        p = m.estimate_smpl_batched(torch.from_numpy(np.stack(F)).permute(0, 3, 1, 2), bx, intrinsic_matrix=K, num_aug=aug)
        for k in range(n):
            H.append(
                {
                    q: p[q][k][0].numpy()
                    for q in (
                        "pose",
                        "betas",
                        "trans",
                        "joints3d",
                        "joints3d_nonparam",
                        "joints2d_nonparam",
                        "joint_uncertainties",
                        "vertices3d_nonparam",
                    )
                }
            )
            H[-1]["joints2d_nonparam"] = H[-1]["joints2d_nonparam"] + np.float32([x0, y0])
        if i % 40 == 0:
            print(i, round(time.time() - t), flush=True)
np.savez(out, a=a, st=st, f=f_, **{q: np.stack([h[q] for h in H]) for q in H[0]})
