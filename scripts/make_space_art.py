"""Space artwork for the slide backgrounds: a black hole, a spiral galaxy, a nebula.

All images are drawn from scratch with numpy (no photos), at 13.33 x 7.5 inches, 200 dpi, so they fill a
16:9 slide. The left part of each picture is darkened so white titles stay readable.

    python scripts/make_space_art.py      ->  slides/art/space_*.png
"""
from pathlib import Path

import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from scipy.ndimage import gaussian_filter

OUT = Path(__file__).resolve().parents[1] / "slides" / "art"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 2667, 1500
BASE = np.array([8, 12, 24]) / 255.0


def stars(rng, n=4200, glow=18):
    img = np.zeros((H, W, 3))
    xs, ys = rng.integers(0, W, n), rng.integers(0, H, n)
    b = np.minimum(rng.pareto(2.0, n) * 0.22 + 0.1, 1.4)
    col = np.where(rng.random(n)[:, None] < 0.15, [1.0, 0.8, 0.6], np.where(rng.random(n)[:, None] < 0.35, [0.7, 0.82, 1.0], [1, 1, 1]))
    np.add.at(img, (ys, xs), b[:, None] * col)
    img = img + np.stack([gaussian_filter(img[..., c], 1.3) for c in range(3)], -1) * 3
    for _ in range(glow):   # a few bright stars with spikes
        x0, y0 = rng.integers(0, W), rng.integers(0, H)
        r = rng.uniform(4, 9)
        X, Y = np.arange(W)[None, :] - x0, np.arange(H)[:, None] - y0
        g = np.exp(-(X ** 2 + Y ** 2) / (2 * r ** 2))
        spike = (np.exp(-np.abs(X) / 2.0) * np.exp(-np.abs(Y) / 60) + np.exp(-np.abs(Y) / 2.0) * np.exp(-np.abs(X) / 60)) * 0.5
        img += (g + spike)[..., None] * np.array([0.85, 0.9, 1.0]) * rng.uniform(0.4, 1.0)
    return img


def fractal(rng, scales=(400, 200, 100, 50, 25, 12), weights=None):
    weights = weights or [1, 0.7, 0.5, 0.35, 0.22, 0.12]
    f = np.zeros((H, W))
    for s, w in zip(scales, weights):
        f += w * gaussian_filter(rng.standard_normal((H, W)), s / 4) * (s / 4) ** 0.9
    f -= f.mean(); f /= f.std()
    return f


def readable(img, left=0.75, power=1.4):
    x = np.linspace(0, 1, W)[None, :, None]
    fade = 1 - left * np.clip(1 - x / 0.62, 0, 1) ** power
    return BASE + (img - BASE) * fade


def save(img, name):
    img = 1 - np.exp(-np.clip(img, 0, None) * 1.25)       # soft tone mapping
    plt.imsave(OUT / name, np.clip(img, 0, 1))


def black_hole(seed=1, cx=0.68, cy=0.50, R=190):
    rng = np.random.default_rng(seed)
    img = BASE + stars(rng, glow=10) * 0.8
    X = (np.arange(W)[None, :] - cx * W) / R
    Y = (np.arange(H)[:, None] - cy * H) / R
    r = np.hypot(X, Y); th = np.arctan2(Y, X)
    tilt = np.deg2rad(-6)
    Xd = X * np.cos(tilt) - Y * np.sin(tilt); Yd = X * np.sin(tilt) + Y * np.cos(tilt)
    q = 0.09                                                    # nearly edge-on
    rd = np.hypot(Xd, Yd / q); phi = np.arctan2(Yd / q, Xd)
    streaks = gaussian_filter(rng.standard_normal((H, W)), (0.6, 14))
    streaks = 0.75 + 0.5 * streaks / streaks.std()
    prof = np.where(rd > 1.6, (rd / 1.6) ** -2.6, 0) * np.exp(-((rd - 1.6) / 0.05) ** 2 * 0) * (rd < 7.5)
    inner = np.exp(-((rd - 1.65) / 0.25) ** 2) * 1.8               # hot inner edge
    doppler = np.clip(1 + 0.85 * (-Xd / np.maximum(rd, 1e-3)), 0.15, None) ** 1.5
    disk = (prof + inner * (rd > 1.6)) * streaks * doppler
    front = Yd > 0
    # far side of the disk, bent up over the top and under the bottom of the shadow
    arc = np.exp(-((r - 1.55) / 0.16) ** 2) * np.clip(np.sin(-th), 0, None) ** 0.6 * 1.6
    arc += np.exp(-((r - 1.35) / 0.07) ** 2) * np.clip(np.sin(th), 0, None) ** 0.8 * 0.6
    arc *= np.clip(1 + 0.6 * np.cos(th - np.pi), 0.3, None)
    ring = np.exp(-((r - 1.07) / 0.018) ** 2) * 2.2                # photon ring
    glow = np.exp(-(r / 3.2) ** 2) * 0.12
    def heat(v, t=1.0):   # blackbody-ish: white-hot at high intensity, deep orange when faint
        v = np.clip(v, 0, None)
        return np.stack([v * 1.3, v * (0.55 + 0.35 * np.tanh(v / 2)), v * (0.18 + 0.5 * np.tanh(v / 4))], -1)
    img = img + heat(glow)
    img = img + heat(disk * (~front))
    img = img + heat(arc) + heat(ring)
    img = np.where((r < 1.0)[..., None], 0.0, img)
    img = img + heat(disk * front * 1.15)
    img = np.stack([gaussian_filter(img[..., c], 1.0) for c in range(3)], -1)
    bloom = np.stack([gaussian_filter(np.clip(img[..., c] - 0.8, 0, None), 25) for c in range(3)], -1)
    return readable(img + bloom * 0.8)


def galaxy(seed=2, cx=0.70, cy=0.5):
    rng = np.random.default_rng(seed)
    img = BASE + stars(rng, n=3000, glow=10) * 0.8
    n = 1_200_000
    arm = rng.integers(0, 2, n)
    t = rng.gamma(2.0, 0.9, n)                               # distance along the arm
    ang = t * 1.35 + arm * np.pi + rng.normal(0, 0.28, n)
    rad = 0.12 * np.exp(0.42 * t) + rng.normal(0, 0.03, n)
    x, y = rad * np.cos(ang), rad * np.sin(ang)
    inc = 0.48; rot = np.deg2rad(28)
    y *= inc
    xr, yr = x * np.cos(rot) - y * np.sin(rot), x * np.sin(rot) + y * np.cos(rot)
    px = (cx * W + xr * 1350).astype(int); py = (cy * H + yr * 1350).astype(int)
    ok = (px >= 0) & (px < W) & (py >= 0) & (py < H)
    dens = np.zeros((H, W)); np.add.at(dens, (py[ok], px[ok]), 1)
    arms = gaussian_filter(dens, 3.0) + gaussian_filter(dens, 14) * 2.5
    arms = arms / np.percentile(arms[arms > 0], 99.5)
    # pink star-forming knots along the arms
    knots = np.zeros((H, W)); sel = rng.choice(np.where(ok)[0], 1600)
    np.add.at(knots, (py[sel], px[sel]), 1); knots = gaussian_filter(knots, 3.5) * 22
    Xc = np.arange(W)[None, :] - cx * W; Yc = np.arange(H)[:, None] - cy * H
    core = np.exp(-(Xc ** 2 + (Yc / 0.7) ** 2) / (2 * 90 ** 2)) * 2.4 + np.exp(-(Xc ** 2 + (Yc / 0.7) ** 2) / (2 * 330 ** 2)) * 0.55
    img = img + arms[..., None] * np.array([0.55, 0.7, 1.0]) * 1.2
    img = img + knots[..., None] * np.array([1.0, 0.35, 0.6])
    img = img + core[..., None] * np.array([1.0, 0.85, 0.6])
    return readable(img)


def nebula(seed=3, cx=0.72, cy=0.45):
    rng = np.random.default_rng(seed)
    Xc = (np.arange(W)[None, :] - cx * W) / W; Yc = (np.arange(H)[:, None] - cy * H) / W
    env = np.exp(-(Xc ** 2 / 0.06 + Yc ** 2 / 0.035))           # the cloud's overall shape
    sm = dict(scales=(500, 260, 130, 65, 32), weights=[1, 0.75, 0.5, 0.28, 0.12])
    a, b, c = fractal(rng, **sm), fractal(rng, **sm), fractal(rng, **sm)
    fil = gaussian_filter(np.clip(1 - np.abs(fractal(rng, scales=(500, 260, 130))), 0, None) ** 4, 6)   # soft wisps
    gas = env * np.exp(0.8 * a)
    img = BASE.copy() + 0 * env[..., None]
    img = img + (gas * 0.9)[..., None] * np.array([0.7, 0.18, 0.55])                 # hydrogen red-magenta
    img = img + (env * np.exp(0.9 * b - 0.6) * 0.6)[..., None] * np.array([0.1, 0.55, 0.75])   # oxygen teal
    img = img + (env * np.exp(1.0 * c - 1.2) * 0.35)[..., None] * np.array([1.0, 0.55, 0.3])   # warm dust glow
    core = np.exp(-(Xc ** 2 + Yc ** 2) / 0.004)
    img = img + core[..., None] * np.array([1.0, 0.9, 0.75]) * 0.9
    dust = np.clip(fractal(rng, scales=(160, 80, 40)), 0, None)
    img *= np.clip(1 - 0.45 * dust * env, 0.2, 1)[..., None]
    img += stars(rng, n=4500, glow=14) * 0.9
    return readable(img, left=0.8)


def recap_bg(seed=4):
    """A darker, calmer nebula for the recap slides, which carry a lot of text."""
    rng = np.random.default_rng(seed)
    a, b = fractal(rng), fractal(rng)
    img = BASE + np.exp(1.0 * a - 2.4)[..., None] * np.array([0.35, 0.2, 0.7])
    img += np.exp(1.1 * b - 2.8)[..., None] * np.array([0.1, 0.45, 0.6])
    img += stars(rng, n=3000, glow=8) * 0.7
    return readable(img, left=0.55, power=0.8)


if __name__ == "__main__":
    save(black_hole(), "space_blackhole.png")
    save(galaxy(), "space_galaxy.png")
    save(nebula(), "space_nebula.png")
    save(recap_bg(), "space_recap.png")
    print("wrote 4 space images to", OUT)
