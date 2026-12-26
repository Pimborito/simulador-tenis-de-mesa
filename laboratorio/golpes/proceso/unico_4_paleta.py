"""La paleta en cada cuadro de un gesto único, a partir de la hoja marcada a mano en cada vista. Escribe trabajo/<golpe>/paleta.npz.

A diferencia de paso_4_paleta.py, acá el agarre no es fijo: en un saque los dedos sueltan el mango y la hoja gira respecto de la mano. Por eso
se busca la hoja directamente. Primero, entre muchas orientaciones, la serie que mejor explica las marcas sin saltos; después se afina.
"""

import torch
from scipy.spatial.transform import Slerp
from unico import *

torch.set_default_dtype(torch.float64)
torch.set_num_threads(2)
Z = np.load(TRABAJO / "cuerpo.npz")
X, n = Z["X"], len(Z["X"])
MANGO = 0.178  # del centro de la hoja a la punta del mango
FIRME = getattr(toma, "FIRME", 1.0)  # cuánto se cuida que la hoja no tiemble; a velocidad real cambia mucho más de un cuadro a otro que en cámara lenta
DESCARTA = getattr(toma, "DESCARTA", 0.6)  # a partir de qué error una marca pesa cada vez menos
v1 = continuas[0]

# ---- las marcas, medidas desde la muñeca en radios de la hoja
filas = []
for v, nombre, peso in zip(continuas, ("M1", "M2"), getattr(toma, "PESO_DE_LA_HOJA", (1.0, 0.5))):
    M = Z[nombre]
    J, m = articulaciones(v)[:, MUN_D], toma.MARCAS[v]
    H = np.array([[np.nan if x is None else x for x in h] for h in m["hojas"]], float)
    k = H[:, 0].astype(int)
    canto = np.radians(H[:, 10]) if H.shape[1] > 10 else np.full(len(H), np.nan)  # hacia dónde se ve el canto, si se marcó
    e, px = m["lado"] / 392, (lente(v) / J[k, 2])[:, None]
    mu = J[k, :2] / J[k, 2:] * lente(v) + centro(v)
    a = np.radians(H[:, 5])
    u, w = np.stack([np.cos(a), np.sin(a)], 1), np.stack([-np.sin(a), np.cos(a)], 1)
    filas.append(
        dict(
            v=np.full(len(k), v), k=k, t=k.astype(float) if v == v1 else np.interp(k, Z["k"], np.arange(n)), M=M[k], peso=np.full(len(k), peso),
            c=(H[:, 1:3] + H[:, 3:5] * e - mu) / px, b=(H[:, 1:3] + H[:, 8:10] * e - mu) / px, cara=H[:, 7],
            S=np.einsum("ni,nj->nij", u, u) + np.einsum("ni,nj,n->nij", w, w, H[:, 6]),
            canto=np.stack([np.cos(canto), np.sin(canto)], 1),
            rayo=U(np.c_[(mu - centro(v)) / lente(v), np.ones(len(k))]),
        )
    )  # fmt: skip
t, M, peso, c, b, cara, S, rayo, de_v, cuadro, canto = (np.concatenate([f[q] for f in filas]) for q in ("t", "M", "peso", "c", "b", "cara", "S", "rayo", "v", "k", "canto"))  # fmt: skip
se_ve = np.isfinite(b[:, 0])
b = np.where(np.isfinite(b), b, 0)
canto = np.where(np.isfinite(canto), canto, 0)


def raiz(C, caja=np):
    """La forma con que se ve un disco: la raíz de una matriz de 2 x 2."""
    s = caja.sqrt((C[..., 0, 0] * C[..., 1, 1] - C[..., 0, 1] ** 2).clip(1e-6))
    q = caja.sqrt(C[..., 0, 0] + C[..., 1, 1] + 2 * s)
    return (C + s[..., None, None] * caja.eye(2)) / q[..., None, None]


# ---- arranque
varias = Ro.random(4000, random_state=1)
Q = varias.as_matrix()  # columnas: lado, cara de la derecha, hoja
costo = np.zeros((len(t), len(Q)))
for i in range(len(t)):
    normal, hoja = Q[:, :, 1] @ M[i].T, Q[:, :, 2] @ M[i].T
    e = 1.5 * np.square(raiz(np.eye(2) - normal[:, :2, None] * normal[:, None, :2]) - S[i]).sum((1, 2))
    mira = (normal @ rayo[i]) * cara[i] + 0.02 * abs(cara[i])  # positivo: se vería la otra cara
    e += 6 * np.maximum(mira, 0) ** 2 + 0.3 * (mira > 0.05)
    e += 4 * np.maximum((normal[:, :2] * cara[i]) @ canto[i] + 0.05 * abs(canto[i]).max(), 0) ** 2  # el canto se ve del lado opuesto al que mira la cara
    if se_ve[i]:
        e += 1.2 * np.square((c[i] - b[i]) / MANGO - hoja[:, :2]).sum(1)
    e += 0.5 * np.maximum(0.2 - hoja[:, :2] @ c[i] / 0.15, 0) ** 2
    costo[i] = np.minimum(e, 1.5) * peso[i]
nodos = np.arange(0, n, 2)
E = np.maximum(0, 1 - abs(nodos[:, None] - t) / 2) @ costo
q = varias.as_quat()
angulo = 2 * np.arccos(np.minimum(abs(q @ q.T), 1))
paso = np.minimum(angulo / 0.35, 4) ** 2 * 0.1
D, de = E[0], []
for e in E[1:]:
    x = D[:, None] + paso
    de.append(x.argmin(0))
    D = x.min(0) + e
r = [int(D.argmin())]
for j in de[::-1]:
    r.append(int(j[r[-1]]))
R0 = Slerp(nodos, varias[r[::-1]])(np.clip(np.arange(n), 0, nodos[-1])).as_matrix()
for _ in range(2):
    R0 = rotacion(G(R0, 2.5, axis=0))

# ---- ajuste fino
T = lambda a: torch.tensor(np.asarray(a, float))


def giro(w):
    a = (w.square().sum(-1) + 1e-12).sqrt()
    k = w / a[:, None]
    o = torch.zeros(len(w))
    K = torch.stack([o, -k[:, 2], k[:, 1], k[:, 2], o, -k[:, 0], -k[:, 1], k[:, 0], o], 1).reshape(-1, 3, 3)
    return torch.eye(3) + a.sin()[:, None, None] * K + (1 - a.cos())[:, None, None] * K @ K


i0 = np.clip(np.floor(t).astype(int), 0, n - 2)
f, i0 = T(t - i0)[:, None], torch.tensor(i0)
R0_, M_, c_, b_, S_, cara_, rayo_, peso_, ve_, canto_ = map(T, (R0, M, c, b, S, cara, rayo, peso, se_ve, canto))
muneca = T(X[:, MUN_D])
w = torch.zeros(n, 3, requires_grad=True)
sale = T(R0[:, :, 2] * 0.16).clone().requires_grad_()  # de la muñeca al centro de la hoja
op = torch.optim.Adam([dict(params=[w], lr=0.02), dict(params=[sale], lr=0.003)])
baja = torch.optim.lr_scheduler.LambdaLR(op, lambda i: 0.52 + 0.5 * np.cos(np.pi * i / 3000))
tiron = lambda Y: (Y[3:] - 3 * Y[2:-1] + 3 * Y[1:-2] - Y[:-3]).square().sum(1).mean()
for _ in range(3000):
    R = R0_ @ giro(w)
    en = lambda Y: torch.einsum("nij,nj->ni", M_, Y[i0] * (1 - f) + Y[i0 + 1] * f)
    normal, hoja, o = en(R[:, :, 1]), en(R[:, :, 2]), en(sale)
    plano = lambda y: y[:, :2] - y[:, 2:] * rayo_[:, :2] / rayo_[:, 2:]
    ec = ((plano(o) - c_) / RADIO).square().sum(1)
    es = (raiz(torch.eye(2) - normal[:, :2, None] * normal[:, None, :2], torch) - S_).square().sum((1, 2))
    eb = ((plano(o - hoja * MANGO) - b_) / RADIO).square().sum(1) * ve_
    mira = torch.relu((normal * rayo_).sum(1) * cara_ + 0.02 * cara_.abs())
    inclina = torch.relu((normal[:, :2] * canto_).sum(1) * cara_)
    e = 0.4 * ec + 1.5 * es + 0.25 * eb + 2 * mira.square() + 2 * inclina.square()
    L = (peso_ * e / (1 + e / DESCARTA)).sum() / 40 + FIRME * (90 * tiron(R.reshape(n, 9)) + 9e3 * tiron(sale + muneca))
    largo = sale.norm(dim=1)
    L = L + 30 * (largo - 0.17).square().mean()
    L = L + 2 * torch.relu(0.55 - (sale / largo[:, None] * R[:, :, 2]).sum(1)).square().mean()  # la mano va del lado del mango
    op.zero_grad()
    L.backward()
    op.step()
    baja.step()
R, sale = R.detach().numpy(), sale.detach().numpy()
for v in continuas:
    x = lambda y: np.percentile(y.detach().sqrt().numpy()[de_v == v], [50, 90]).round(2)
    print(v, (de_v == v).sum(), "hojas; error en radios, típico y del peor 10 %: centro", x(ec), "forma", x(es))
np.savez(TRABAJO / "paleta.npz", R=R, sale=sale)
