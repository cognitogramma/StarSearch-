"""Artwork for the slides: typeset equations, star-field backgrounds and a solar-system title image.

Equations are typeset with matplotlib's mathtext in the Computer Modern font (the LaTeX look),
so no LaTeX installation is needed. Each equation is keyed by the plain-text version used in
slides/build_talk_detailed.js; the deck swaps the text for the picture when one exists.

    python scripts/make_slide_art.py
writes slides/art/eq_*.png, slides/art/equations.json, slides/art/starfield_*.png, slides/art/title_space.png
"""
import json
from pathlib import Path

import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Ellipse, Circle

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "slides" / "art"
OUT.mkdir(parents=True, exist_ok=True)
plt.rcParams["mathtext.fontset"] = "cm"
plt.rcParams["font.family"] = "serif"
plt.rcParams["font.serif"] = ["cmr10", "DejaVu Serif"]
plt.rcParams["axes.formatter.use_mathtext"] = True
INK = "#1B1B1B"
NAVY = "#0E1A2B"

# deck text  ->  LaTeX (one entry per line)
EQUATIONS = {
    "p(x)  =  C · φ(x)        φ is computable,  C is not":
        [r"$p(x) \;=\; C\,\varphi(x) \qquad \varphi\ \mathrm{is\ computable},\ \ C\ \mathrm{is\ not}$"],
    "yᵢ  =  a sin(2πf tᵢ)  +  b cos(2πf tᵢ)  +  c  +  εᵢ ,      εᵢ ~ N(0, σᵢ²)":
        [r"$y_i \;=\; a\,\sin(2\pi f t_i) + b\,\cos(2\pi f t_i) + c + \varepsilon_i, \qquad \varepsilon_i \sim \mathcal{N}(0,\sigma_i^2)$"],
    "yᵢ  =  c_{g(i)}  +  Σ_{k=1..K} [ a_{k} sin(2πk f tᵢ) + b_{k} cos(2πk f tᵢ) ]  +  εᵢ ,     εᵢ ~ N(0, s²σᵢ²)":
        [r"$y_i \;=\; c_{g(i)} + \sum_{k=1}^{K}\left[a_k\,\sin(2\pi k f t_i) + b_k\,\cos(2\pi k f t_i)\right] + \varepsilon_i, \qquad \varepsilon_i \sim \mathcal{N}(0,\,s^2\sigma_i^2)$"],
    "p(y | f, a, b, c)  =  ∏ᵢ  (2πσᵢ²)^{−1/2}  exp( −(yᵢ − mᵢ)² / 2σᵢ² )   ∝   exp( −χ² / 2 )":
        [r"$p(y \mid f,a,b,c) \;=\; \prod_i \dfrac{1}{\sqrt{2\pi\sigma_i^2}}\,\exp\!\left(-\dfrac{(y_i-m_i)^2}{2\sigma_i^2}\right) \;\propto\; \exp\!\left(-\dfrac{\chi^2}{2}\right)$"],
    "χ²(f, a, b, c)  =  Σᵢ (yᵢ − mᵢ)² / σᵢ² ,      mᵢ = a sin(2πf tᵢ) + b cos(2πf tᵢ) + c":
        [r"$\chi^2(f,a,b,c) \;=\; \sum_i \dfrac{(y_i-m_i)^2}{\sigma_i^2}, \qquad m_i = a\,\sin(2\pi f t_i) + b\,\cos(2\pi f t_i) + c$"],
    "p(f, a, b, c | y)   ∝   p(y | f, a, b, c)  ·  p(f)  ·  p(a, b, c)":
        [r"$p(f,a,b,c \mid y) \;\propto\; p(y \mid f,a,b,c)\;p(f)\;p(a,b,c)$"],
    "p(f | y)  =  ∫ p(f, a, b, c | y) da db dc":
        [r"$p(f \mid y) \;=\; \int\;\;p(f,a,b,c \mid y)\;da\,db\,dc$"],
    "log p(f | y)  =  const  −  ½ χ²_{min}(f)  −  ½ log det(X^{T} W X)  +  log p(f)":
        [r"$\log p(f \mid y) \;=\; \mathrm{const} \;-\; \dfrac{1}{2}\,\chi^2_{\min}(f) \;-\; \dfrac{1}{2}\log\det\!\left(X^{T}WX\right) \;+\; \log p(f)$"],
    "General rule:   α(f → f′)  =  min{ 1,  π(f′) q(f | f′)  /  π(f) q(f′ | f) }":
        [r"$\mathrm{General\ rule:}\qquad \alpha(f \to f') \;=\; \min\left\{1,\ \dfrac{\pi(f')\,q(f \mid f')}{\pi(f)\,q(f' \mid f)}\right\}$"],
    "π(f) K(f → f′)  =  π(f′) K(f′ → f)":
        [r"$\pi(f)\,K(f \to f') \;=\; \pi(f')\,K(f' \to f)$"],
    "π(f) q(f′|f) α(f, f′)\n=  min{ π(f) q(f′|f),  π(f′) q(f|f′) }":
        [r"$\pi(f)\,q(f' \mid f)\,\alpha(f,f')$",
         r"$=\; \min\{\,\pi(f)\,q(f' \mid f),\ \ \pi(f')\,q(f \mid f')\,\}$"],
    "∫ π(f) K(f → f′) df  =  π(f′)":
        [r"$\int\;\;\pi(f)\,K(f \to f')\,df \;=\; \pi(f')$"],
    "uphill:  100 × q × 1  =  100q":
        [r"$\mathrm{uphill:}\quad 100 \times q \times 1 \;=\; 100\,q$"],
    "downhill:  200 × q × ½  =  100q":
        [r"$\mathrm{downhill:}\quad 200 \times q \times \dfrac{1}{2} \;=\; 100\,q$"],
    "π K = π        ‖ μKⁿ − π ‖  ∝  λ₂ⁿ        relaxation time  =  1 / (1 − λ₂)":
        [r"$\pi K = \pi \qquad \Vert \mu K^{n} - \pi \Vert \;\propto\; \lambda_2^{\,n} \qquad \mathrm{relaxation\ time} \;=\; \dfrac{1}{1-\lambda_2}$"],
    "α(f → f′)  =  min{ 1,  π(f′) g(f)  /  π(f) g(f′) }":
        [r"$\alpha(f \to f') \;=\; \min\left\{1,\ \dfrac{\pi(f')\,g(f)}{\pi(f)\,g(f')}\right\}$"],
}

DPI = 300


def render_equation(lines, path, fontsize=24):
    fig = plt.figure(figsize=(16, 2))
    gap = 1.55 * fontsize / 72
    for i, line in enumerate(lines):
        fig.text(0.5, 1 - (i + 0.5) * gap / 2, line, fontsize=fontsize, color=INK, ha="center", va="center")
    fig.set_size_inches(16, max(2, gap * len(lines) + 0.5))
    fig.savefig(path, dpi=DPI, transparent=True, bbox_inches="tight", pad_inches=0.04)
    plt.close(fig)
    from PIL import Image
    w, h = Image.open(path).size
    return w / DPI, h / DPI          # natural size in inches at `fontsize` pt


def starfield(path, seed, w=13.333, h=7.5, dpi=200, band=True, darken_left=0.0):
    rng = np.random.default_rng(seed)
    W, H = int(w * dpi), int(h * dpi)
    yy, xx = np.mgrid[0:H, 0:W] / max(W, H)
    base = np.array([14, 26, 43]) / 255.0
    img = np.ones((H, W, 3)) * base
    # soft vignette: slightly lighter toward the upper right
    glow = np.exp(-(((xx - 0.85) ** 2) + ((yy - 0.1) ** 2)) / 0.25)
    img += glow[..., None] * np.array([0.03, 0.05, 0.09])
    if band:   # faint Milky Way band across the frame
        d = (yy - (0.62 - 0.35 * xx))
        haze = np.exp(-(d / 0.07) ** 2) * (0.6 + 0.4 * rng.random((H, W)))
        img += haze[..., None] * np.array([0.05, 0.06, 0.09])
    stars = np.zeros((H, W))
    n = int(2600 * w * h / 100)
    xs, ys = rng.integers(0, W, n), rng.integers(0, H, n)
    bright = rng.pareto(2.2, n) * 0.18 + 0.12
    stars[ys, xs] = np.minimum(bright, 1.0)
    from scipy.ndimage import gaussian_filter
    halo = gaussian_filter(stars, 1.2) * 2.2
    tint = np.ones((H, W, 3))
    pick = rng.random(n)
    cols = np.where(pick[:, None] < 0.12, [1.0, 0.82, 0.6], np.where(pick[:, None] < 0.3, [0.75, 0.85, 1.0], [1.0, 1.0, 1.0]))
    tint[ys, xs] = cols
    tint = np.stack([gaussian_filter(tint[..., c], 1.0) for c in range(3)], -1)
    img += (stars + halo)[..., None] * tint
    # a few bright stars with diffraction glow
    for _ in range(14):
        x0, y0 = rng.integers(0, W), rng.integers(0, H)
        r = rng.uniform(3, 7)
        g = np.exp(-(((np.arange(W) - x0)[None, :]) ** 2 + ((np.arange(H) - y0)[:, None]) ** 2) / (2 * r ** 2))
        img += g[..., None] * np.array([0.9, 0.9, 1.0]) * rng.uniform(0.4, 0.9)
    if darken_left:
        fade = np.clip(1 - darken_left * (1 - xx / xx.max()) ** 1.5, 0, 1)
        img = base + (img - base) * fade[..., None]
    img = np.clip(img, 0, 1)
    plt.imsave(path, img)


def title_space(path):
    """Star field plus a sketch of a solar system on the right, for the title slide."""
    starfield(path, seed=3, darken_left=0.85)
    im = plt.imread(path)
    fig = plt.figure(figsize=(13.333, 7.5), dpi=200)
    ax = fig.add_axes([0, 0, 1, 1]); ax.imshow(im, extent=[0, 13.333, 0, 7.5]); ax.set_xlim(0, 13.333); ax.set_ylim(0, 7.5); ax.axis("off")
    cx, cy = 11.2, 5.35
    for r, a in [(4.4, 0.06), (2.9, 0.10), (1.8, 0.18), (1.0, 0.35)]:
        ax.add_patch(Circle((cx, cy), r * 0.55, color="#F2A33A", alpha=a * 0.35, lw=0))
    ax.add_patch(Circle((cx, cy), 0.42, color="#F7B955", lw=0))
    ax.add_patch(Circle((cx, cy), 0.32, color="#FFD27A", lw=0))
    orbits = [(0.7, 0.25, "#B8B2A7", 0.07), (1.0, 0.36, "#E3B27A", 0.10), (1.4, 0.50, "#4F8FE0", 0.11),
              (1.8, 0.64, "#D0674A", 0.09), (2.35, 0.84, "#D8B48A", 0.20), (2.9, 1.04, "#E9D3A6", 0.17)]
    rng = np.random.default_rng(5)
    for a, b, col, pr in orbits:
        ax.add_patch(Ellipse((cx, cy), 2 * a, 2 * b, angle=-14, fill=False, ec="#9AA4B5", lw=0.7, alpha=0.55))
        t = rng.uniform(0, 2 * np.pi)
        x, y = a * np.cos(t), b * np.sin(t)
        ang = np.deg2rad(-14)
        px, py = cx + x * np.cos(ang) - y * np.sin(ang), cy + x * np.sin(ang) + y * np.cos(ang)
        ax.add_patch(Circle((px, py), pr, color=col, lw=0))
        if pr > 0.2:   # rings on the larger planets
            ax.add_patch(Ellipse((px, py), pr * 3.2, pr * 0.9, angle=-20, fill=False, ec="#E9D3A6", lw=1.2, alpha=0.8))
    # a variable star: a brightness curve drawn faintly along the bottom right
    tt = np.linspace(7.6, 13.1, 600)
    ph = ((tt - 7.6) / 1.05) % 1
    yy = 0.78 + 0.18 * np.sin(2 * np.pi * ph) - 0.32 * np.exp(-((ph - 0.5) / 0.035) ** 2)
    ax.plot(tt, yy, color="#F2A33A", lw=1.6, alpha=0.75)
    fig.savefig(path, dpi=200)
    plt.close(fig)


if __name__ == "__main__":
    index = {}
    for i, (key, lines) in enumerate(EQUATIONS.items()):
        f = OUT / f"eq_{i:02d}.png"
        w, h = render_equation(lines, f)
        index[key] = {"file": f.name, "w": round(w, 4), "h": round(h, 4), "pt": 24}
    (OUT / "equations.json").write_text(json.dumps(index, ensure_ascii=False, indent=1))
    starfield(OUT / "starfield_section.png", seed=11)
    starfield(OUT / "starfield_closing.png", seed=21, band=False, darken_left=0.6)
    title_space(OUT / "title_space.png")
    print("wrote", len(index), "equations and 3 backgrounds to", OUT)
