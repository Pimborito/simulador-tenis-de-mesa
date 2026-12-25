"""Lleva el lazo capturado al esqueleto del personaje. Cada articulación es una suma de ondas suaves y periodicas."""

import numpy as np, torch, json, struct, math, time
from scipy.ndimage import gaussian_filter1d as G
from scipy.spatial.transform import Rotation as Ro
from rutas import DATOS, TRABAJO

torch.set_num_threads(2)
u = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
T_ = lambda a: torch.tensor(np.asarray(a), dtype=torch.float32)
b = open(TRABAJO / "jugador.glb", "rb").read()
L = struct.unpack("<I", b[12:16])[0]
nd = (g := json.loads(b[20 : 20 + L]))["nodes"]
par = {c: i for i, n in enumerate(nd) for c in n.get("children", [])}


def M(i):
    n = nd[i]
    m = np.eye(4)
    m[:3, :3] = Ro.from_quat(n.get("rotation", [0, 0, 0, 1])).as_matrix()
    m[:3, 3] = n.get("translation", [0, 0, 0])
    return M(par[i]) @ m if i in par else m


J0 = {nd[i]["name"]: M(i)[:3, 3] for i in g["skins"][0]["joints"]}
N = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head"] + [
    f"{x}_{s}" for s in "lr" for x in ("clavicle", "upperarm", "lowerarm", "hand", "thigh", "calf", "foot", "ball")
]
PA = {"spine_01": "pelvis", "spine_02": "spine_01", "spine_03": "spine_02", "neck_01": "spine_03", "head": "neck_01"}
for s in "lr":
    PA.update(
        {
            f"clavicle_{s}": "spine_03",
            f"upperarm_{s}": f"clavicle_{s}",
            f"lowerarm_{s}": f"upperarm_{s}",
            f"hand_{s}": f"lowerarm_{s}",
            f"thigh_{s}": "pelvis",
            f"calf_{s}": f"thigh_{s}",
            f"foot_{s}": f"calf_{s}",
            f"ball_{s}": f"foot_{s}",
        }
    )
I = {n: i for i, n in enumerate(N)}
nJ = len(N)
off = T_([J0[n] - (J0[PA[n]] if n in PA else 0) for n in N])
pr = [I[PA[n]] if n in PA else -1 for n in N]
Z = np.load(TRABAJO / "lazo.npz")
q = Z["q"]
K0 = int(Z["K"])
PS = 2
q = q[::PS]
K = len(q)
fps = int(Z["FPS"]) / PS
Ta = K / fps
v0 = np.load(DATOS / "agarre-y-camara-lenta.npz")
lg = lambda a, b_: np.linalg.norm(J0[a] - J0[b_])
sm = lambda i, j: np.median(np.linalg.norm(q[:, i] - q[:, j], axis=1))
esc = (lg("thigh_l", "calf_l") + lg("calf_l", "foot_l")) / ((sm(1, 4) + sm(4, 7) + sm(2, 5) + sm(5, 8)) / 2)
print("escala", round(esc, 3), "K", K, "dur", Ta)
q = q * esc
ev = Z["ev"] / PS
cen = Z["cen"][::PS] * esc
c0 = cen[ev.round().astype(int) % K]
mv = np.array([-(c0[:, 0].max() + c0[:, 0].min()) / 2 + 0.18, 0, 0.82 - c0[:, 2].mean()])
q = q + mv
print("impactos", (c0 + mv).round(2).tolist())
# suelo: la punta apoyada del muñeco esta a 3 cm; la del personaje a la altura de su hueso
ap = Z["ap"][:, ::PS].astype(float)
apw = T_(np.stack([np.clip(G(a, 1.5, mode="wrap"), 0, 1) for a in ap]))
HM = int(18 * Ta)
t = np.arange(K)
fb = T_(
    np.concatenate(
        [
            np.ones((K, 1)),
            *[np.stack([np.cos(2 * np.pi * k * t / K), np.sin(2 * np.pi * k * t / K)], 1) for k in range(1, HM + 1)],
        ],
        1,
    )
)
qh = np.r_[0, np.repeat(np.arange(1, HM + 1), 2)] / Ta
ban = np.full(nJ, 11.0)
ban[:4] = 7
ban[4:6] = 6
ban[[I["clavicle_l"], I["clavicle_r"]]] = 6
for n in ("upperarm_r", "lowerarm_r", "hand_r"):
    ban[I[n]] = 17
for n in ("foot_l", "foot_r", "ball_l", "ball_r", "calf_l", "calf_r"):
    ban[I[n]] = 15
ms = T_((qh[:, None] <= ban[None]) / (1 + (qh / 6.0) ** 2)[:, None])[..., None]
mr = T_((qh <= 10) / (1 + (qh / 5.0) ** 2))[:, None]


def ex(r):
    a = (r.square().sum(-1, keepdim=True) + 1e-9).sqrt()
    k = r / a
    a = a[..., None]
    z = torch.zeros_like(k[..., 0])
    X = torch.stack([z, -k[..., 2], k[..., 1], k[..., 2], z, -k[..., 0], -k[..., 1], k[..., 0], z], -1).reshape(
        *k.shape[:-1], 3, 3
    )
    return torch.eye(3) + a.sin() * X + (1 - a.cos()) * X @ X


def fk(r, root):
    R = ex(r)
    Q = [None] * nJ
    p = [None] * nJ
    for i in range(nJ):
        if pr[i] < 0:
            Q[i] = R[:, i]
            p[i] = root
        else:
            Q[i] = Q[pr[i]] @ R[:, i]
            p[i] = p[pr[i]] + Q[pr[i]] @ off[i]
    return torch.stack(Q, 1), torch.stack(p, 1)


nz = lambda x: x / (x.norm(dim=-1, keepdim=True) + 1e-6)
qt = T_(q)
hp = q[:, 2] - q[:, 1]
yaw = np.unwrap(np.arctan2(hp[:, 2], -hp[:, 0]))
print("giro", np.degrees([yaw.min(), yaw.max()]).round())
lst = lambda Y, m: torch.linalg.lstsq(fb * m, Y).solution
cr = torch.zeros(len(qh), nJ, 3)
act = ms[:, 0, 0] > 0
so = torch.zeros(len(qh))
so[act] = torch.linalg.lstsq(fb[:, act] * ms[act, 0, 0], T_(yaw)[:, None]).solution[:, 0]
cr[:, 0, 1] = so
ar = mr[:, 0] > 0
cR = torch.zeros(len(qh), 3)
cR[ar] = torch.linalg.lstsq(fb[:, ar] * mr[ar, 0], qt[:, 0]).solution
cr.requires_grad_()
cR.requires_grad_()
v = T_
elb = {s: v(u(np.cross(J0["lowerarm_" + s] - J0["upperarm_" + s], J0["hand_" + s] - J0["lowerarm_" + s]))) for s in "lr"}
fa = {s: v(u(J0["hand_" + s] - J0["lowerarm_" + s])) for s in "lr"}
hr, pal, bld = (v(v0[k]) for k in ("hr", "pal", "blade"))
mano, hoja, cara = (T_(Z[k][::PS]) for k in ("mano", "hoja", "cara"))
hl = v(u(J0["middle_01_l"] - J0["hand_l"]))
pw = torch.full((nJ, 3), 0.02)
for n, w in (
    ("spine_01", [0.15, 0.8, 0.25]),
    ("spine_02", [0.15, 0.3, 0.2]),
    ("spine_03", [0.15, 0.1, 0.15]),
    ("neck_01", [0.12] * 3),
    ("head", [0.12] * 3),
    ("clavicle_l", [0.7] * 3),
    ("clavicle_r", [0.4] * 3),
    ("hand_l", [0.3] * 3),
    ("hand_r", [0.0] * 3),
    ("foot_l", [0.06] * 3),
    ("foot_r", [0.06] * 3),
):
    pw[I[n]] = v(w)
for s in "lr":
    pw[I["calf_" + s]] = v([0.0, 3, 3])
    pw[I["ball_" + s]] = v([0.12, 4, 4])
    pw[I["lowerarm_" + s]] = 0
SG = [
    ("thigh_l", "calf_l", 1, 4, 1.0),
    ("calf_l", "foot_l", 4, 7, 1.0),
    ("thigh_r", "calf_r", 2, 5, 1.0),
    ("calf_r", "foot_r", 5, 8, 1.0),
    ("upperarm_l", "lowerarm_l", 16, 18, 1.0),
    ("lowerarm_l", "hand_l", 18, 20, 1.0),
    ("upperarm_r", "lowerarm_r", 17, 19, 2.0),
    ("lowerarm_r", "hand_r", 19, 21, 2.0),
    ("thigh_l", "thigh_r", 1, 2, 2.0),
    ("upperarm_l", "upperarm_r", 16, 17, 2.0),
    ("pelvis", "neck_01", 0, 12, 2.5),
    ("neck_01", "head", 12, 15, 0.25),
    ("foot_l", "ball_l", 7, 10, 0.6),
    ("foot_r", "ball_r", 8, 11, 0.6),
]
at = lambda Q, p, n, o: p[:, I[n]] + Q[:, I[n]] @ o


def loss(it):
    r = torch.einsum("kh,hjc->kjc", fb, cr * ms)
    root = fb @ (cR * mr)
    Q, p = fk(r, root)
    T = {}
    T["dir"] = (
        sum(w * (1 - (nz(p[:, I[b_]] - p[:, I[a]]) * nz(qt[:, k] - qt[:, j])).sum(-1)).mean() for a, b_, j, k, w in SG) * 2.0
    )
    hm = (p[:, I["thigh_l"]] + p[:, I["thigh_r"]]) / 2 - (qt[:, 1] + qt[:, 2]) / 2
    T["cad"] = 6 * hm[:, [0, 2]].square().sum(-1).mean() + 1.5 * hm[:, 1].square().mean()
    for i, (s, an, to) in enumerate((("l", 7, 10), ("r", 8, 11))):
        a = at(Q, p, "ball_" + s, v([0, -J0["ball_" + s][1], 0.0]))
        h = at(Q, p, "foot_" + s, v([0, -J0["foot_" + s][1], -0.04]))
        tg = qt[:, to].clone()
        tg[:, 1] = tg[:, 1] - 0.03
        d = a - tg
        T["pie" + s] = 14 * (d.square().sum(-1) * (0.35 + apw[i])).mean()
        dv = (a.roll(-1, 0) - a) * fps
        T["fijo" + s] = (
            0.5 * (apw[i] * dv.square().sum(-1)).mean()
            + 60 * (apw[i] * a[:, 1].square()).mean()
            + 200 * (torch.relu(-a[:, 1]).square() + torch.relu(-h[:, 1]).square()).mean()
        )
        T["plano" + s] = (
            1.2 * (apw[i] * Q[:, I["ball_" + s], 1, 0].square()).mean()
            + (0.8 + 1.5 * apw[i])
            .mul(torch.relu(0.75 - Q[:, I["ball_" + s], 1, 1]) + torch.relu(0.55 - Q[:, I["foot_" + s], 1, 1]))
            .mean()
        )
        rf_ = r[:, I["foot_" + s]]
        T["tob" + s] = (
            1.5
            * (
                torch.relu(rf_[:, 1].abs() - 0.45).square()
                + torch.relu(rf_[:, 2].abs() - 0.4).square()
                + torch.relu(rf_[:, 0].abs() - 0.9).square()
            ).mean()
            + 0.25 * (rf_[:, 1:].square()).sum(-1).mean()
        )
    T["pri"] = (r.square() * pw).sum(-1).mean(0).sum() * 0.35
    for s in "lr":
        e = r[:, I["lowerarm_" + s]]
        fl = (e * elb[s]).sum(-1)
        tw = (e * fa[s]).sum(-1)
        res = e - fl[:, None] * elb[s] - tw[:, None] * fa[s]
        T["codo" + s] = (
            2 * res.square().sum(-1).mean()
            + 3 * torch.relu(-fl - 0.05).square().mean()
            + 3 * torch.relu(fl - 2.5).square().mean()
            + 0.02 * tw.square().mean()
            + 2 * torch.relu(tw.abs() - 1.5).square().mean()
        )
        T["rod" + s] = 5 * torch.relu(-r[:, I["calf_" + s], 0]).square().mean()
    H = Q[:, I["hand_r"]]
    T["mano"] = (
        2.0
        * ((1 - ((H @ hr) * mano).sum(-1)) + (1 - ((H @ bld) * hoja).sum(-1)) * 2 + (1 - ((H @ pal) * cara).sum(-1)) * 2).mean()
    )
    T["manoi"] = 0.3 * (1 - ((Q[:, I["hand_l"]] @ hl) * nz(qt[:, 22] - qt[:, 20])).sum(-1)).mean()
    gz = Q[:, I["head"], :, 2]
    uc = Q[:, I["head"], :, 1]
    o = pelo - p[:, I["head"]]
    T["mira"] = 0.7 * (1 - (gz * nz(o)).sum(-1)).mean() + 0.7 * (1 - (uc * nz(v([0, 1.0, -0.15]))).sum(-1)).mean()
    a2 = (r.roll(1, 0) - 2 * r + r.roll(-1, 0)) * (fps / 100) ** 2
    T["suave"] = 25 * a2.square().sum(-1).sum(-1).mean()
    return T, Q, p, r, root


# pelota aproximada para la mirada
cc = c0 + mv
pp = []
for i in range(K):
    k = np.searchsorted(ev, i, side="right") - 1
    k = len(ev) - 1 if k < 0 else k
    a, e = ev[k], ev[(k + 1) % len(ev)]
    L_ = (e - a) % K or K
    x = ((i - a) % K) / L_ * 2
    A, Bp = cc[k], cc[(k + 1) % len(cc)]
    far = np.array([-(A[0] + Bp[0]) / 2, 1.03, -2.74 - 0.8])
    pp.append((A + (far - A) * x if x < 1 else far + (Bp - far) * (x - 1)))
pelo = T_(G(np.array(pp), 4, axis=0, mode="wrap"))
op = torch.optim.Adam([{"params": [cr], "lr": 0.03}, {"params": [cR], "lr": 0.006}])
IT = 1500
t0 = time.time()
for it in range(IT):
    f = 0.5 * (1 + math.cos(math.pi * it / IT)) + 0.02
    op.param_groups[0]["lr"] = 0.035 * f
    op.param_groups[1]["lr"] = 0.006 * f
    op.zero_grad()
    T, Q, p, r, root = loss(it)
    sum(T.values()).backward()
    op.step()
    if it % 300 == 0 or it == IT - 1:
        print(it, round(time.time() - t0), {k: round(x.item(), 3) for k, x in T.items()}, flush=True)
with torch.no_grad():
    T, Q, p, r, root = loss(0)
    er = (
        lambda a, b_, j, k: np.degrees(
            np.arccos(np.clip((nz(p[:, I[b_]] - p[:, I[a]]) * nz(qt[:, k] - qt[:, j])).sum(-1).numpy(), -1, 1))
        )
        .mean()
        .round(1)
    )
    print("error angulos", {b_: er(a, b_, j, k) for a, b_, j, k, _ in SG})
    H = Q[:, I["hand_r"]]
    ea = lambda a, b_: np.degrees(np.arccos(np.clip(((H @ a) * b_).sum(-1).numpy(), -1, 1)))
    print("error mano/hoja/cara", ea(hr, mano).mean().round(1), ea(bld, hoja).mean().round(1), ea(pal, cara).mean().round(1))
    fino = np.arange(K0) / PS
    fF = T_(
        np.concatenate(
            [
                np.ones((K0, 1)),
                *[np.stack([np.cos(2 * np.pi * k * fino / K), np.sin(2 * np.pi * k * fino / K)], 1) for k in range(1, HM + 1)],
            ],
            1,
        )
    )
    rf = torch.einsum("kh,hjc->kjc", fF, cr * ms)
    ro = fF @ (cR * mr)
    Q, p = fk(rf, ro)
    c = at(Q, p, "hand_r", v(v0["rc"]))
    for i, s in enumerate("lr"):
        a = at(Q, p, "ball_" + s, v([0, -J0["ball_" + s][1], 0])).numpy()
        m_ = Z["ap"][i]
        sp = np.linalg.norm(np.roll(a, -1, 0) - a, axis=1) * Z["FPS"]
        print(
            "pie",
            s,
            "patina apoyado cm/s",
            (np.median(sp[m_]) * 100).round(1),
            "altura min/max cm",
            (a[:, 1].min() * 100).round(1),
            (a[:, 1].max() * 100).round(1),
        )
    for s in "lr":
        print(
            "pie",
            s,
            "arriba min",
            Q[:, I["ball_" + s], 1, 1].min().item(),
            "tobillo gr max",
            np.degrees(rf[:, I["foot_" + s]].abs().max(0)[0].numpy()).round(),
        )
    np.savez(
        TRABAJO / "movimiento-del-personaje.npz",
        Q=Q.numpy(),
        p=p.numpy(),
        root=ro.numpy(),
        rac=c.numpy(),
        nor=(Q[:, I["hand_r"]] @ pal).numpy(),
        bl=(Q[:, I["hand_r"]] @ bld).numpy(),
        N=np.array(N),
        ev=Z["ev"],
        K=K0,
        FPS=Z["FPS"],
        rc=v0["rc"],
        pal=v0["pal"],
        blade=v0["blade"],
        palma=v0["palma"],
        hr=v0["hr"],
        rad=v0["rad"],
        mv=mv,
        esc=esc,
        ap=Z["ap"],
    )
    print(
        "paleta vel max",
        (np.linalg.norm(np.roll(c.numpy(), -1, 0) - c.numpy(), axis=1) * 200).max().round(1),
        "impactos",
        c.numpy()[Z["ev"].round().astype(int) % K0].round(2).tolist(),
    )
