"""Orientación de la mano y la paleta en cada fase. Escribe trabajo/<golpe>/paleta.npz.

Parte del giro de la mano que da la captura y lo corrige hasta que la goma, con un mismo agarre, caiga donde se ve en todas las cámaras. Dos
condiciones más: la muñeca se dobla hasta donde se puede y la hoja viaja sin tirones.
"""

import torch
from comun import *

torch.set_default_dtype(torch.float64)
torch.set_num_threads(2)
T = lambda a: torch.tensor(np.asarray(a))
ONDAS_MANO, ONDAS = 8, 14
Z = np.load(TRABAJO / "ciclo.npz")
X = Z["X"]


def mano_de_la_captura(p):
    """El giro total de la muñeca derecha: la suma de los giros desde la cadera."""
    p, c, k = p.reshape(len(p), 24, 3), [], MUN_D
    while k >= 0:
        c.append(k)
        k = PADRE[k]
    R = Ro.identity(len(p))
    for k in c[::-1]:
        R = R * Ro.from_rotvec(p[:, k])
    return R.as_matrix()


# ---- dónde se ve la goma: detectada sola y marcada a mano, medida en radios desde la muñeca
def vista(v, i, c, ejes, angulo, cara, peso, ampliado=1.0):
    J = leer(v)["J"][i, MUN_D].astype(float)
    mu = J[:, :2] / J[:, 2:] * LENTE + centro(v)
    px = LENTE / J[:, 2] * RADIO * ampliado
    a = np.radians(angulo)
    u, w = np.stack([np.cos(a), np.sin(a)], 1), np.stack([-np.sin(a), np.cos(a)], 1)
    S = np.einsum("ni,nj,n->nij", u, u, ejes[:, 0] / px) + np.einsum("ni,nj,n->nij", w, w, ejes[:, 1] / px)
    return dict(
        nombre=v, c=(c - mu * (peso < 1)) / px[:, None], S=S, f=Z[f"{v}_fase"][i], R=Z[f"{v}_R"], cara=cara, peso=peso, px=px,
        rayo=U(np.c_[(mu - centro(v)) / LENTE, np.ones(len(i))]), largo=np.linalg.norm(S, axis=(1, 2)),
    )  # fmt: skip


VE, manos = [], []
for v in continuas:
    z = leer(v)
    if "goma" not in z:
        continue
    manos.append((Z[f"{v}_fase"], Z[f"{v}_R"] @ mano_de_la_captura(z["giros"])))
    M = z["goma"]
    i = np.flatnonzero(M[:, 5] > 0.8)
    d = vista(v, i, M[i, :2], M[i, 2:4] / 2, M[i, 4], np.ones(len(i)), 0.5)
    r = M[i, 2:4].max(1) / 2 / d["px"]
    bien = (np.linalg.norm(d["c"], axis=1) < 2.7) & (r < 1.3) & (r > 0.7)
    VE.append({k: (q[bien] if isinstance(q, np.ndarray) and len(q) == len(i) else q) for k, q in d.items()})
for v, m in toma.MARCAS.items():
    h = np.array(m["hojas"], float)
    J = leer(v)["J"][h[:, 0].astype(int), MUN_D, 2]
    px = (LENTE / J * RADIO)[:, None] * 330 / m["lado"]
    d = vista(
        v, h[:, 0].astype(int), h[:, 1:3] - 165, np.c_[np.ones(len(h)), h[:, 4]] * px, h[:, 3], h[:, 5], 4.0, 330 / m["lado"]
    )
    VE.append(d | dict(nombre=v + " a mano"))

# ---- la mano media de la captura, por fase
f, M = (np.concatenate(q) for q in zip(*manos))
A = base(f, ONDAS_MANO)
C = np.linalg.solve(A.T @ A + freno(ONDAS_MANO, len(f)), A.T @ M.reshape(-1, 9))
captura = lambda f: rotacion((base(f, ONDAS_MANO) @ C).reshape(-1, 3, 3))


# ---- el ajuste
def giro(w):
    a = (w.square().sum(-1) + 1e-12).sqrt()
    k = w / a[:, None]
    o = torch.zeros(len(w))
    K = torch.stack([o, -k[:, 2], k[:, 1], k[:, 2], o, -k[:, 0], -k[:, 1], k[:, 0], o], 1).reshape(-1, 3, 3)
    return torch.eye(3) + a.sin()[:, None, None] * K + (1 - a.cos())[:, None, None] * K @ K


def base_t(f, h):
    k = torch.arange(1, h + 1) * 2 * np.pi * f[:, None]
    return torch.cat([torch.ones(len(f), 1), torch.stack([k.cos(), k.sin()], 2).reshape(len(f), -1)], 1)


def raiz(C):
    s = (C[:, 0, 0] * C[:, 1, 1] - C[:, 0, 1] ** 2).clamp_min(1e-6).sqrt()
    t = (C[:, 0, 0] + C[:, 1, 1] + 2 * s).sqrt()
    return (C + s[:, None, None] * torch.eye(2)) / t[:, None, None]


def dedos(n, c):
    """Hacia dónde van los dedos y la hoja en los ejes de la mano: el mango sale de dónde queda la goma vista desde la muñeca."""
    n = -n  # el lado de derecha
    p = c - n * (c @ n)
    p = p / p.norm()
    a = float(np.arctan2(0.075 * np.sin(AGARRE), 0.15 + 0.075 * np.cos(AGARRE)))
    q = lambda x: p * np.cos(x) + torch.linalg.cross(n, p) * np.sin(x)
    return q(AGARRE - a), q(-a)


VE = [{k: (T(q) if isinstance(q, np.ndarray) else q) for k, q in d.items()} | dict(M=T(captura(d["f"]))) for d in VE]
fases = torch.arange(N) / N
Mg, Bg = T(captura(fases.numpy())), base_t(fases, ONDAS)
del_latigazo = ((fases + 0.5) % 1 - 0.5 - 0.05) / 0.13
quieto = 1 / (1 + 6 * torch.exp(-(del_latigazo**4)))
antebrazo, muneca = T(U(X[:, MUN_D] - X[:, COD_D])), T(X[:, MUN_D])
onda = torch.cat([torch.ones(1), torch.arange(1, ONDAS + 1).repeat_interleave(2)])
mejor = None
for semilla in range(2):
    n0 = T(np.array([-0.34, -0.3, -0.89]) + 0.4 * np.random.RandomState(semilla).randn(3))
    nc = (n0 / n0.norm()).requires_grad_()
    c = torch.tensor([-1.8, -0.2, 0.5], requires_grad=True)
    co = torch.zeros(2 * ONDAS + 1, 3, requires_grad=True)
    corre = [torch.zeros(len(d["f"]), requires_grad=True) for d in VE]
    op = torch.optim.Adam([dict(params=[nc, c, co], lr=0.03), dict(params=corre, lr=0.001)])
    for _ in range(1800):
        n, L = nc / nc.norm(), 0
        errores = []
        for d, s in zip(VE, corre):
            R = d["M"] @ giro(base_t(d["f"] + s, ONDAS) @ co)
            nn, cc = (R @ n) @ d["R"], (R @ c) @ d["R"]
            S = raiz(torch.eye(2) - nn[:, :2, None] * nn[:, None, :2])
            p = cc[:, :2] - cc[:, 2:] * d["rayo"][:, :2] / d["rayo"][:, 2:]
            a, b = (p - d["c"]).square().sum(1), (S - d["S"]).square().sum((1, 2))
            errores.append((a, b))
            frente = (nn * d["rayo"]).sum(1) * d["cara"] + 0.02 * d["cara"].abs()
            e = a * 0.5 + b + 2 * torch.relu(frente) ** 2
            k = 0.35 if d["peso"] < 1 else 0.5
            L = L + (d["peso"] * e / (1 + e / k) / 0.06).sum() / 200 + (s / 0.012).square().sum() / 2000
        L = L + 0.002 * (co.square() * ((onda / 3) ** 2 + 0.2)[:, None]).sum()
        L = L + 0.05 * (c.norm() - 1.95) ** 2 + 0.2 * (c @ n) ** 2
        R = Mg @ giro(Bg @ co)
        ac = (R.roll(-1, 0) - 2 * R + R.roll(1, 0)) * N**2
        L = L + 1e-6 * (quieto[:, None, None] * ac.square()).mean()
        h = muneca + R @ c * RADIO
        tiron = (h.roll(-2, 0) - 3 * h.roll(-1, 0) + 3 * h - h.roll(1, 0)) * N**3
        L = L + 4e-8 * tiron.square().sum(1).mean()
        doblada = ((R @ dedos(n, c)[0]) * antebrazo).sum(1)
        L = L + 10 * torch.relu(np.cos(np.radians(75)) - doblada).square().mean()
        op.zero_grad()
        L.backward()
        op.step()
    if mejor is None or L.item() < mejor[0]:
        mejor = (L.item(), R.detach(), n.detach(), c.detach().clone(), errores)
_, R, n, c, errores = mejor
for d, (a, b) in zip(VE, errores):
    q = lambda x: np.percentile(x.detach().sqrt().numpy(), [50, 90]).round(2)
    print(d["nombre"], len(a), "hojas; error en radios, típico y del peor 10 %: centro", q(a), "forma", q(b))
mano, hoja = dedos(n, c)
# centro: de la muñeca al centro de la goma tal como se ve en las cámaras
np.savez(TRABAJO / "paleta.npz", mano=R @ mano, hoja=R @ hoja, cara=R @ -n, centro=R @ c * RADIO)
