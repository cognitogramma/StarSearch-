"""Typeset equations for the slides.

Equations are typeset with matplotlib's mathtext in the Computer Modern font (the LaTeX look),
so no LaTeX installation is needed. Each equation is keyed by the plain-text version used in
slides/build_talk_detailed.js; the deck swaps the text for the picture when one exists.

    python scripts/make_slide_art.py
writes slides/art/eq_*.png (ink) and eq_*_w.png (white, for dark slides), and slides/art/equations.json
"""
import json
from pathlib import Path

import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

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
    "α = min{1, π(f′)/π(f)}":
        [r"$\alpha(f \to f') \;=\; \min\left\{1,\ \dfrac{\pi(f')}{\pi(f)}\right\}$"],
    "α(f → f′)  =  min{ 1,  π(f′) g(f)  /  π(f) g(f′) }":
        [r"$\alpha(f \to f') \;=\; \min\left\{1,\ \dfrac{\pi(f')\,g(f)}{\pi(f)\,g(f')}\right\}$"],
}

DPI = 300


def render_equation(lines, path, fontsize=24, color=INK):
    fig = plt.figure(figsize=(16, 2))
    gap = 1.55 * fontsize / 72
    for i, line in enumerate(lines):
        fig.text(0.5, 1 - (i + 0.5) * gap / 2, line, fontsize=fontsize, color=color, ha="center", va="center")
    fig.set_size_inches(16, max(2, gap * len(lines) + 0.5))
    fig.savefig(path, dpi=DPI, transparent=True, bbox_inches="tight", pad_inches=0.04)
    plt.close(fig)
    from PIL import Image
    w, h = Image.open(path).size
    return w / DPI, h / DPI          # natural size in inches at `fontsize` pt


if __name__ == "__main__":
    index = {}
    for i, (key, lines) in enumerate(EQUATIONS.items()):
        f = OUT / f"eq_{i:02d}.png"
        w, h = render_equation(lines, f)
        render_equation(lines, OUT / f"eq_{i:02d}_w.png", color="#FFFFFF")   # for dark slides
        index[key] = {"file": f.name, "white": f"eq_{i:02d}_w.png", "w": round(w, 4), "h": round(h, 4), "pt": 24}
    (OUT / "equations.json").write_text(json.dumps(index, ensure_ascii=False, indent=1))
    print("wrote", len(index), "equations (ink and white) to", OUT)
