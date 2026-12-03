const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");
// Optional: a helper that writes the THEME colours into the .pptx. Without it, the
// deck still builds but scheme colours fall back to Office's default palette.
let applyTheme = null;
if (process.env.APPLY_THEME_JS) ({ applyTheme } = require(process.env.APPLY_THEME_JS));

const ROOT = path.join(__dirname, "..");
const R = JSON.parse(fs.readFileSync(path.join(ROOT, "results.json")));
const FIG = (n) => path.join(ROOT, "figs", n);

const THEME = {
  name: "Night Sky",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1B1B1B", lt1: "FFFFFF", dk2: "0E1A2B", lt2: "F2F4F8",
    accent1: "F2A33A", accent2: "2A78D6", accent3: "EB6834", accent4: "1BAF7A",
    accent5: "5C5B57", accent6: "6250D6", hlink: "2A78D6", folHlink: "6250D6",
  },
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Recovering Stellar Periods with Metropolis–Hastings";
const C = pres.SchemeColor;
const W = 13.333, M = 0.6;
const HEX = { navy: "0E1A2B", amber: "F2A33A", blue: "2A78D6", orange: "EB6834", aqua: "1BAF7A", ink: "1B1B1B", muted: "5C5B57", grid: "E4E3DF", tint: "F2F4F8" };

// ---------------- layouts ----------------
pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { path: path.join(__dirname, "art", "title_space.png") },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.3, w: 11.5, h: 1.6, fontFace: "Cambria", fontSize: 44, bold: true, color: C.background1, valign: "bottom", align: "left" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 4.1, w: 11.5, h: 1.2, fontSize: 20, color: C.accent1, valign: "top" }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "SECTION_DARK",
  background: { path: path.join(__dirname, "art", "starfield_section.png") },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.6, w: 11.5, h: 1.2, fontFace: "Cambria", fontSize: 40, bold: true, color: C.background1, valign: "bottom", align: "left" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 3.95, w: 11.5, h: 1.0, fontSize: 20, color: C.accent1, valign: "top" }, text: "" } },
  ],
  slideNumber: { x: 12.3, y: 6.95, w: 0.6, h: 0.35, fontSize: 11, color: "9AA4B5", align: "right" },
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.55, w: 12.1, h: 0.85, fontFace: "Cambria", fontSize: 32, bold: true, color: C.text2, valign: "middle", align: "left", margin: 0 }, text: "" } },
    { text: { text: "Recovering stellar periods with Metropolis–Hastings", options: { x: M, y: 6.95, w: 8, h: 0.35, fontSize: 10, color: C.accent5, margin: 0 } } },
  ],
  slideNumber: { x: 12.3, y: 6.95, w: 0.6, h: 0.35, fontSize: 11, color: C.accent5, align: "right" },
});

// ---------------- helpers ----------------
let curSection = "";
function section(title) { pres.addSection({ title }); curSection = title; }
function content(title, eyebrow, notes) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: curSection });
  s.addText(title, { placeholder: "title" });
  if (eyebrow) {
    s.addShape(pres.shapes.OVAL, { x: M, y: 0.33, w: 0.13, h: 0.13, fill: { color: C.accent1 }, line: { color: C.accent1 }, objectName: "eyebrow dot" });
    s.addText(eyebrow.toUpperCase(), { x: M + 0.22, y: 0.24, w: 8, h: 0.3, fontSize: 11, bold: true, charSpacing: 2, color: C.accent5, margin: 0, isTextBox: true, objectName: "eyebrow" });
  }
  if (notes) s.addNotes(plain(notes));
  return s;
}
function plain(t) { return t.replace(/\^\{([^}]*)\}/g, "^$1").replace(/_\{([^}]*)\}/g, "_$1"); }
function divider(title, sub, notes) {
  const s = pres.addSlide({ masterName: "SECTION_DARK", sectionTitle: curSection });
  s.addText(title, { placeholder: "title" });
  if (sub) s.addText(sub, { placeholder: "body" });
  if (notes) s.addNotes(notes);
  return s;
}
function rich(text) {
  if (typeof text !== "string") return text;
  const re = /\^\{([^}]*)\}|_\{([^}]*)\}/g;
  const runs = []; let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) runs.push({ text: text.slice(last, m.index), options: {} });
    runs.push({ text: m[1] !== undefined ? m[1] : m[2], options: m[1] !== undefined ? { superscript: true } : { subscript: true } });
    last = re.lastIndex;
  }
  if (last < text.length) runs.push({ text: text.slice(last), options: {} });
  // keep explicit line breaks working inside runs
  const out = [];
  runs.forEach((r) => r.text.split("\n").forEach((part, i, arr) => out.push({ text: part, options: Object.assign({}, r.options, i < arr.length - 1 ? { breakLine: true } : {}) })));
  return out;
}
function card(s, x, y, w, h, name) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: C.background2 }, line: { color: C.background2 }, objectName: name || "card" });
}
// Equations are typeset images (scripts/make_slide_art.py, Computer Modern via matplotlib mathtext),
// looked up by their plain text; anything without an image falls back to text.
const ART = (n) => path.join(__dirname, "art", n);
const EQ = (() => { try { return JSON.parse(fs.readFileSync(ART("equations.json"), "utf8")); } catch (e) { return {}; } })();
function eq(s, x, y, w, h, text, size) {
  card(s, x, y, w, h, "equation card");
  const e = EQ[text];
  if (e) {
    let sc = (size || 22) / e.pt;                       // match the requested point size
    sc = Math.min(sc, (w - 0.5) / e.w, (h - 0.14) / e.h);  // but always fit inside the card
    const iw = e.w * sc, ih = e.h * sc;
    s.addImage({ path: ART(e.file), x: x + (w - iw) / 2, y: y + (h - ih) / 2, w: iw, h: ih, altText: text, objectName: "equation" });
    return;
  }
  s.addText(rich(text), { x: x + 0.25, y, w: w - 0.5, h, fontFace: "Cambria", fontSize: size || 22, color: C.text1, valign: "middle", align: "center", isTextBox: true, objectName: "equation" });
}
function body(s, x, y, w, h, items, size) {
  const runs = items.map((it, i) => {
    const o = typeof it === "string" ? { text: it, options: {} } : it;
    return { text: o.text, options: Object.assign({ bullet: o.nobullet ? false : true, breakLine: i < items.length - 1, paraSpaceAfter: 8 }, o.options || {}) };
  });
  s.addText(runs, { x, y, w, h, fontSize: size || 16, color: C.text1, valign: "top", isTextBox: true, objectName: "body text" });
}
function label(s, x, y, w, h, text, opts) {
  s.addText(rich(text), Object.assign({ x, y, w, h, fontSize: 14, color: C.text1, margin: 0, valign: "top", isTextBox: true }, opts || {}));
}
function img(s, file, x, y, w, aspect, alt) {
  s.addImage({ path: FIG(file), x, y, w, h: w / aspect, altText: alt, objectName: file });
}
function stat(s, x, y, w, big, small, color) {
  s.addText(big, { x, y, w, h: 0.85, fontFace: "Cambria", fontSize: 40, bold: true, color: color || C.text2, margin: 0, isTextBox: true, objectName: "stat value" });
  s.addText(small, { x, y: y + 0.85, w, h: 0.6, fontSize: 13, color: C.accent5, margin: 0, valign: "top", isTextBox: true, objectName: "stat label" });
}
function arrow(s, x, y, w) {
  s.addShape(pres.shapes.RIGHT_ARROW, { x, y, w, h: 0.4, fill: { color: C.accent1 }, line: { color: C.accent1 }, objectName: "arrow" });
}
const HIST_ASPECT = (() => { const b = fs.readFileSync(FIG("regII_hist.png")); return b.readUInt32BE(16) / b.readUInt32BE(20); })();
const f3 = (v) => v.toFixed(3), f2 = (v) => v.toFixed(2);
const pct = (v) => Math.round(v * 100) + "%";
// Extra data and helpers for the detailed talk (same look as build_deck.js).
const SJ = (f) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, f))); } catch (e) { return null; } };
const aspectOf = (f) => { const b = fs.readFileSync(FIG(f)); return b.readUInt32BE(16) / b.readUInt32BE(20); };
const k = (n) => Math.round(n).toLocaleString("en-US");
const L = SJ("results/talk_landscape.json");
function gif(s, file, x, y, w, alt) {
  const b = fs.readFileSync(FIG(file)); const asp = b.readUInt16LE(6) / b.readUInt16LE(8);   // GIF header: little-endian width, height
  s.addImage({ path: FIG(file), x, y, w, h: w / asp, altText: alt, objectName: file });
}
// Light-header table, as in the first deck.
function table(s, rows, opts) {
  s.addTable(rows.map((r, i) => r.map((c, j) => ({ text: String(c), options: { bold: i === 0 || j === 0, color: i === 0 ? HEX.navy : HEX.ink, fill: { color: i === 0 ? "E6EAF1" : "FFFFFF" } } }))),
    Object.assign({ x: M, w: 12.1, fontSize: 15, valign: "middle", border: { type: "solid", pt: 0.75, color: HEX.grid } }, opts));
}
// Three cards in a row; the last one dark, with a small-caps tag, as in "Stationary is not the same as converged".
function cards3(s, y, h, cards) {
  cards.forEach((c, i) => {
    const x = M + i * 4.1;
    const dark = i === cards.length - 1 && c[3] !== false;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 3.8, h, rectRadius: 0.1, fill: { color: dark ? C.text2 : C.background2 }, line: { color: dark ? C.text2 : C.background2 }, objectName: "card" });
    label(s, x + 0.25, y + 0.2, 3.3, 0.35, c[2].toUpperCase(), { fontSize: 11, bold: true, charSpacing: 1, color: dark ? C.accent1 : C.accent5 });
    label(s, x + 0.25, y + 0.6, 3.3, 0.5, c[0], { fontSize: 19, bold: true, fontFace: "Cambria", color: dark ? C.background1 : C.text2 });
    label(s, x + 0.25, y + 1.25, 3.3, h - 1.4, c[1], { fontSize: 15, color: dark ? C.background1 : C.text1 });
  });
}
// Step cards joined by amber arrows; the highlighted step is dark, as in "The Metropolis–Hastings algorithm".
function flow(s, y, h, steps, dark) {
  const n = steps.length, gap = 0.35, w = (12.1 - gap * (n - 1)) / n;
  steps.forEach((t, i) => {
    const x = M + i * (w + gap), d = i === dark;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color: d ? C.text2 : C.background2 }, line: { color: d ? C.text2 : C.background2 }, objectName: "step card" });
    label(s, x + 0.2, y + 0.15, w - 0.4, 0.4, `${i + 1}  ${t[0]}`, { fontSize: 17, bold: true, color: d ? C.accent1 : C.text2 });
    label(s, x + 0.2, y + 0.65, w - 0.4, h - 0.8, t[1], { fontSize: 14, color: d ? C.background1 : C.text1 });
    if (i < n - 1) arrow(s, x + w + 0.02, y + h / 2 - 0.2, gap - 0.04);
  });
}
function takeaway(s, y, text) {
  label(s, M, y, 12.1, 0.8, text, { fontSize: 18, italic: true, color: C.text2, fontFace: "Cambria" });
}

// =====================================================================
// SECTION 1 — Why
// =====================================================================
section("Why this problem");
{
  const s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: curSection });
  s.addText("Recovering Stellar Periods\nwith Metropolis–Hastings", { placeholder: "title" });
  s.addText("When can a Markov chain find the rhythm of a variable star, and when does it get lost?", { placeholder: "body" });
  s.addText("Stochastic Processes · Final project · Fall 2026", { x: M, y: 6.6, w: 8, h: 0.4, fontSize: 14, color: "9AA4B5", margin: 0, isTextBox: true });
  s.addNotes("Opening line: a star that brightens and dims on a schedule is a clock. We get to read that clock only through a few noisy glimpses. This project asks how a random walk can recover the clock's period, when that random walk fails, and what happens when we point it at 1.7 million real stars.");
}
{
  const s = content("Two questions, one causal chain", "Research questions", "The two questions are not separate topics: the observing conditions determine the shape of the posterior, and the shape of the posterior determines whether the Markov chain can explore it. Our experiments change the left box and watch the right box.\n\nExplain it yourself: give one example of an observing condition and say how it might change the posterior's shape.");
  card(s, M, 1.7, 5.9, 1.55); card(s, 6.83, 1.7, 5.9, 1.55);
  label(s, M + 0.3, 1.85, 5.3, 0.35, "ASTRONOMICAL QUESTION", { fontSize: 12, bold: true, color: C.accent5, charSpacing: 1 });
  label(s, M + 0.3, 2.2, 5.3, 1.0, "How reliably can we recover a star's period from noisy, irregularly sampled observations?", { fontSize: 16 });
  label(s, 7.13, 1.85, 5.3, 0.35, "STOCHASTIC PROCESSES QUESTION", { fontSize: 12, bold: true, color: C.accent5, charSpacing: 1 });
  label(s, 7.13, 2.2, 5.3, 1.0, "How does the shape of a posterior, especially multiple peaks, affect whether a Metropolis–Hastings chain explores it?", { fontSize: 16 });
  const boxes = [["Observing conditions", "noise · number of points · gaps · time span"], ["Shape of the posterior", "one sharp peak, or several competing peaks"], ["Behaviour of the chain", "finds the peak · hops between peaks · gets stuck"]];
  boxes.forEach((b, i) => {
    const x = M + i * 4.2;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 4.05, w: 3.5, h: 1.9, rectRadius: 0.1, fill: { color: C.text2 }, line: { color: C.text2 }, objectName: "chain box" });
    label(s, x + 0.25, 4.3, 3.0, 0.5, b[0], { fontSize: 19, bold: true, color: C.background1, fontFace: "Cambria" });
    label(s, x + 0.25, 4.95, 3.0, 0.9, b[1], { fontSize: 14, color: C.accent1 });
    if (i < 2) arrow(s, x + 3.6, 4.8, 0.5);
  });
  label(s, M, 6.15, 12.1, 0.4, "Our experiments change the left box and measure the right box.", { fontSize: 15, italic: true, color: C.accent5 });
}
{
  const s = content("Where this sits in the course", "Unit 9 · sampling p(x) = C·φ(x)", "The course notes: Metropolis–Hastings samples any p(x) = C·φ(x) as long as we can compute φ and simulate a random step. We never need C. In the polymer example φ = exp(−βΦ) and C = 1/Z, the partition function, which is infeasible. Our problem has exactly the same structure: x is a frequency, φ is prior × likelihood, and C is one over the evidence.\n\nExplain it yourself: why does C cancel in the acceptance ratio?");
  eq(s, M, 1.7, 12.1, 1.0, "p(x)  =  C · φ(x)        φ is computable,  C is not", 24);
  table(s, [["", "Course example: polymer", "Our project: a variable star"],
    ["x (one sample)", "one configuration of the chain", "one frequency f (cycles per day)"],
    ["φ(x)", "exp(−βΦ(x)),  Φ = spring + joint energy", "prior(f) × likelihood(data | f)"],
    ["C (unknown)", "1/Z,  Z = partition function", "1/p(data),  the evidence"],
    ["Proposal", "move one joint", "small step in f, or a jump to a likely f"],
    ["What we learn", "typical shapes", "the period, and how sure we are"]],
    { y: 3.0, colW: [2.4, 4.7, 5.0], rowH: 0.55, objectName: "course mapping table" });
}

// =====================================================================
// SECTION 2 — Model
// =====================================================================
section("The mathematical model");
divider("The mathematical model", "From noisy measurements to a probability for every period");
{
  const s = content("Two simulated stars, same true period", "Data", `Both light curves were simulated with a true period of 2.7 days, so we know the right answer.\nRegime I: 120 observations spread over 90 days, amplitude 1.0, noise σ = 0.3 (strong signal, continuous coverage like a space telescope).\nRegime II: 40 nights out of 90, one short visit per night, amplitude 0.45, noise σ = 0.5 (weak signal, ground-based).\nBottom row: 'folding' plots brightness against phase = (t mod P)/P. At the right period, the scattered points line up into one wave.\n\nExplain it yourself: what would the folded plot look like at a wrong period?`);
  const w = 6.9, h = w / (2202 / 835);
  img(s, "lightcurves.png", M, 1.55, w, 2202 / 835, "Raw light curves: Regime I with 120 points and Regime II with 40 nightly points");
  img(s, "folded.png", M, 1.55 + h + 0.1, w, 2203 / 835, "Both light curves folded at the true 2.7 day period");
  label(s, 7.85, 1.65, 4.85, 0.4, "Top: what the telescope sees", { fontSize: 17, bold: true });
  label(s, 7.85, 2.05, 4.85, 1.3, "Brightness against time. No obvious wave: the period (2.7 d) is short compared with the gaps.", { fontSize: 15, color: C.accent5 });
  label(s, 7.85, 4.35, 4.85, 0.4, "Bottom: folded at the true period", { fontSize: 17, bold: true });
  label(s, 7.85, 4.75, 4.85, 1.6, "Plot brightness against phase = (t mod P) / P. At the right P, the points line up into one wave. Regime II stays noisy even at the right period.", { fontSize: 15, color: C.accent5 });
}
{
  const s = content("Observation model", "Unit 4 · separating signal from noise", "Write a·sin + b·cos instead of A·sin(2πft + φ). They are the same curve (A = √(a²+b²), tan φ = b/a), but now a, b, c enter linearly, which is what lets us integrate them out exactly later.\n\nExplain it yourself: show that A sin(x + φ) = (A cos φ) sin x + (A sin φ) cos x.");
  eq(s, M, 1.7, 12.1, 1.15, "yᵢ  =  a sin(2πf tᵢ)  +  b cos(2πf tᵢ)  +  c  +  εᵢ ,      εᵢ ~ N(0, σᵢ²)", 26);
  const parts = [["f", "frequency in cycles/day; period P = 1/f. The parameter we care about."], ["a, b", "amplitude and phase of the wave (A = √(a² + b²))."], ["c", "the star's average brightness."], ["εᵢ", "measurement noise for observation i, with known size σᵢ."]];
  parts.forEach((p, i) => {
    const y = 3.2 + i * 0.72;
    label(s, M, y, 0.9, 0.5, p[0], { fontFace: "Cambria", fontSize: 20, bold: true, color: C.text2 });
    label(s, M + 0.95, y + 0.04, 5.6, 0.6, p[1], { fontSize: 15 });
  });
  card(s, 7.6, 3.15, 5.1, 3.3, "assumptions card");
  label(s, 7.9, 3.35, 4.6, 0.4, "Assumptions (to revisit)", { fontSize: 17, bold: true, color: C.text2 });
  body(s, 7.85, 3.8, 4.7, 2.6, ["The light curve is a single sinusoid", "The period is constant over the observations", "Noise is Gaussian and independent", "Noise sizes σᵢ are known"], 15);
}
{
  const s = content("Choice 1 · From the simulation to real stars", "Unit 4 · the model for real data", "For the simulated stars one sine wave is enough. Real stars are not sinusoidal: an eclipse is a narrow dip. So for real stars we use three harmonics, K = 3. Real survey error bars are too small, so each is multiplied by a noise scale s chosen so the best fit has reduced chi-squared equal to 1 (never below 1). ZTF observes each star through several fields and camera chips with slightly different calibration, so each one gets its own zero point c_g. All of these enter linearly, so they are still integrated out exactly.\n\nExplain it yourself: why can't a single sine wave fit an eclipse?");
  eq(s, M, 1.7, 12.1, 1.15, "yᵢ  =  c_{g(i)}  +  Σ_{k=1..K} [ a_{k} sin(2πk f tᵢ) + b_{k} cos(2πk f tᵢ) ]  +  εᵢ ,     εᵢ ~ N(0, s²σᵢ²)", 22);
  cards3(s, 3.15, 2.6, [
    ["Harmonics K", "K = 1 for the simulated stars. K = 3 for real stars, so the curve can take the shape of an eclipse or a lopsided pulsation.", "Shape"],
    ["Noise scale s", "Survey error bars are too small. Scale them so the best fit has reduced χ² = 1, never below 1.", "Honest errors"],
    ["Zero point per chip", "Each ZTF field and camera chip gets its own offset c_{g}, integrated out with the wave.", "Calibration", false],
  ]);
  takeaway(s, 6.0, "Everything except f still enters linearly, so it can still be integrated out exactly.");
}
{
  const s = content("Likelihood: how well does a model explain the data?", "Unit 5", "Each observation contributes a Gaussian factor; independence turns the joint density into a product, and the log turns the product into a sum, chi-squared. Maximising the likelihood = minimising chi-squared = weighted least squares.\n\nExplain it yourself: why does independence of the εᵢ let us multiply?");
  eq(s, M, 1.7, 12.1, 1.25, "p(y | f, a, b, c)  =  ∏ᵢ  (2πσᵢ²)^{−1/2}  exp( −(yᵢ − mᵢ)² / 2σᵢ² )   ∝   exp( −χ² / 2 )", 22);
  eq(s, M, 3.15, 12.1, 0.95, "χ²(f, a, b, c)  =  Σᵢ (yᵢ − mᵢ)² / σᵢ² ,      mᵢ = a sin(2πf tᵢ) + b cos(2πf tᵢ) + c", 20);
  const steps = [["Each point", "is Gaussian around the model value mᵢ"], ["Independent noise", "lets us multiply the n densities"], ["Take logs", "the product becomes −χ²/2: a weighted sum of squared misfits"]];
  steps.forEach((t, i) => {
    const x = M + i * 4.1;
    s.addShape(pres.shapes.OVAL, { x, y: 4.6, w: 0.55, h: 0.55, fill: { color: C.accent1 }, line: { color: C.accent1 }, objectName: "step circle" });
    s.addText(String(i + 1), { x, y: 4.6, w: 0.55, h: 0.55, fontSize: 17, bold: true, color: C.text2, align: "center", valign: "middle", margin: 0, isTextBox: true });
    label(s, x + 0.7, 4.58, 3.2, 0.4, t[0], { fontSize: 17, bold: true });
    label(s, x + 0.7, 5.0, 3.2, 1.0, t[1], { fontSize: 15, color: C.accent5 });
  });
  label(s, M, 6.15, 12.1, 0.45, "Maximising the likelihood  =  minimising χ²  =  weighted least squares.", { fontSize: 16, italic: true, color: C.text2, fontFace: "Cambria" });
}
{
  const s = content("Bayes' theorem turns fit into probability", "Unit 6 · priors", "The prior for f is uniform on [0.02, 1.5] cycles/day: periods from 0.67 to 50 days. We sample frequency, not period, because posterior peaks have roughly the same width (~1/T, T = time span) everywhere in frequency. Note: a prior uniform in f is NOT uniform in P; changing variables gives p(P) ∝ 1/P².\n\nExplain it yourself: where does the 1/P² come from? (Hint: f = 1/P, so |df/dP| = 1/P².)");
  eq(s, M, 1.7, 12.1, 1.15, "p(f, a, b, c | y)   ∝   p(y | f, a, b, c)  ·  p(f)  ·  p(a, b, c)", 26);
  const cols = [["Posterior", "What we believe after seeing the data"], ["Likelihood", "How well each parameter value explains the data (previous slide)"], ["Prior", "What we allow before seeing the data"]];
  cols.forEach((c, i) => {
    const x = M + i * 4.1;
    label(s, x, 3.15, 3.8, 0.4, c[0], { fontSize: 18, bold: true, color: C.text2, fontFace: "Cambria" });
    label(s, x, 3.55, 3.8, 0.8, c[1], { fontSize: 15, color: C.accent5 });
  });
  card(s, M, 4.6, 12.1, 1.9, "prior choices card");
  label(s, M + 0.3, 4.75, 11.5, 0.4, "Our prior choices", { fontSize: 17, bold: true, color: C.text2 });
  body(s, M + 0.25, 5.15, 11.6, 1.35, [
    "f ~ Uniform(0.02, 1.5) cycles/day, i.e. periods between 0.67 and 50 days. We sample in frequency because peaks have equal width there.",
    "Flat priors on a, b, c. Caution: uniform in f is not uniform in P; the change of variables gives p(P) ∝ 1/P².",
  ], 15);
}
{
  const s = content("Integrating out what we don't care about", "Unit 7 · marginalization", "Full derivation is in the appendix. Key idea: because the model is linear in θ = (a, b, c), χ² is a quadratic bowl in θ. Integrating exp(−bowl/2) is a Gaussian integral we can do exactly. What remains depends only on f.\n\nExplain it yourself: what does the determinant term reward or penalise?");
  eq(s, M, 1.7, 12.1, 1.0, "p(f | y)  =  ∫ p(f, a, b, c | y) da db dc", 22);
  eq(s, M, 2.9, 12.1, 1.2, "log p(f | y)  =  const  −  ½ χ²_{min}(f)  −  ½ log det(X^{T} W X)  +  log p(f)", 24);
  const items = [["χ²_{min}(f)", "the best possible misfit at frequency f, from a weighted least-squares fit of a, b, c"], ["det(X^{T}WX)", "how well the data pin down a, b, c at this f; a small 'Occam' correction"], ["Result", "a 1D target π(f) we can evaluate in microseconds, sample with MCMC, and check on a grid"]];
  items.forEach((it, i) => {
    const y = 4.45 + i * 0.75;
    label(s, M, y, 2.6, 0.5, it[0], { fontFace: "Cambria", fontSize: 18, bold: true, color: C.text2 });
    label(s, M + 2.7, y + 0.03, 9.4, 0.65, it[1], { fontSize: 15 });
  });
}
{
  const s = content("The shape of the posterior", "Unit 8 · posterior geometry", `Computed exactly on an 80,000-point grid. Regime I: all the probability sits in one peak about ${(2.355 * R.peak_sd_I).toFixed(4)} cycles/day wide, inside a range of 1.48. That is roughly 1 part in 2,400 of the space. Regime II: three peaks. The true one holds ${pct(R.II_masses.grid[0])} of the probability, the alias at 1+f holds ${pct(R.II_masses.grid[2])}, the alias at 1−f holds ${pct(R.II_masses.grid[1])}, and the rest is spread thinly everywhere.\n\nExplain it yourself: why is a strong signal's peak so narrow?`);
  img(s, "posteriors.png", M, 1.5, 12.1, 2229 / 835, "Exact posteriors: Regime I has one very narrow peak; Regime II has three peaks");
  label(s, M, 6.15, 5.9, 0.6, "A needle in a haystack: about 1/2,400 of the frequency range.", { fontSize: 15, italic: true, color: C.accent5 });
  label(s, 6.83, 6.15, 5.9, 0.6, `Mass in peaks: true ${pct(R.II_masses.grid[0])} · 1+f ${pct(R.II_masses.grid[2])} · 1−f ${pct(R.II_masses.grid[1])}`, { fontSize: 15, italic: true, color: C.accent5 });
}
{
  const s = content("Where the extra peaks come from", "Unit 8 · aliasing", "The spectral window is the 'periodogram of the sampling pattern alone'. Observing once per night puts a strong echo at 1 cycle/day. A signal at f then also looks like signals at 1 − f and 1 + f. With f = 0.370: aliases at 0.630 (P = 1.59 d) and 1.370 (P = 0.73 d), exactly where the extra peaks are.\n\nExplain it yourself: if you could observe every 12 hours instead, where would the echo move?");
  img(s, "window.png", M, 1.5, 12.1, 2179 / 774, "Spectral window: continuous coverage has no echo; nightly sampling has a strong echo at 1 cycle per day");
  card(s, M, 5.95, 12.1, 0.85, "alias equation card");
  label(s, M + 0.3, 5.95, 11.5, 0.85, [
    { text: "Rule: ", options: { bold: true } },
    { text: "sampling once per day makes f, 1 − f and 1 + f nearly indistinguishable.  With f = 0.370: aliases at 0.630 (1.59 d) and 1.370 (0.73 d)." },
  ], { fontSize: 16, valign: "middle" });
}
{
  const s = content("A real star: forty thousand peaks", "Unit 8 · posterior geometry on real data", `The same posterior for one real ZTF star, AKDH J184333.95−010809.1, about 2,750 days of data. Left: every frequency up to 10 cycles per day, on a log scale. There are ${k(L.n_local_maxima)} local peaks: daily aliases, half and double periods, and noise. Right: a zoom on the winning spike, only a few millionths of a cycle per day wide. The histogram is where the MH chain spent its time; the black curve is the exact posterior computed on a fine local grid. They match.\n\nExplain it yourself: why are the peaks so much narrower than in the simulation? (Hint: width ≈ 1/T.)`);
  img(s, "landscape.png", M, 1.55, 12.1, aspectOf("landscape.png"), "Posterior over frequency for a real star with a zoom on the top peak");
  label(s, M, 5.75, 12.1, 0.8, `${k(L.n_local_maxima)} local peaks, one winner. Peak width ≈ 1/T: 0.011 cycles/day for 90 days of data, 0.0004 for 2,750 days.`, { fontSize: 15, italic: true, color: C.accent5 });
}
{
  const s = content("Why Metropolis–Hastings, honestly", "Motivation", `Be ready for 'why not just use a grid?'. For the simulated stars a grid is feasible and gives the exact answer, which is exactly why we use it: it grades the chain. On real stars the peaks are so narrow that a grid of ${k(L.grid_points)} points took ${L.grid_seconds} s for one star and still missed the shape of the winning peak. MH used ${k(L.mh_evaluations)} evaluations in ${L.mh_seconds} s and gives probabilities plus diagnostics. Over eleven thousand stars that is weeks versus hours.\n\nExplain it yourself: why does MH spend its evaluations where the probability is?`);
  table(s, [["Method", "Cost for one real star", "What you get"],
    ["Tallest periodogram peak", "Fast", "One guess, no 'how sure'; aliases are often nearly as tall"],
    ["Score every frequency on a grid", `${k(L.grid_points)} evaluations · ${L.grid_seconds} s`, "Exact in principle, but still missed the peak's shape"],
    ["Metropolis–Hastings", `${k(L.mh_evaluations)} evaluations · ${L.mh_seconds} s`, "Probabilities for each period, plus checks"]],
    { y: 1.75, w: 7.4, colW: [2.3, 2.2, 2.9], rowH: 0.95, objectName: "methods table" });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 8.4, y: 1.75, w: 4.3, h: 3.85, rectRadius: 0.1, fill: { color: C.text2 }, line: { color: C.text2 }, objectName: "honesty card" });
  label(s, 8.7, 1.95, 3.8, 0.4, "An honest limitation", { fontSize: 18, bold: true, color: C.accent1, fontFace: "Cambria" });
  label(s, 8.7, 2.55, 3.8, 2.9, [
    { text: "On the simulated stars a fine grid can compute the posterior exactly.", options: { breakLine: true, paraSpaceAfter: 10 } },
    { text: "We turn that into a strength: the grid is the answer key we grade the chain against. On real stars, MH is the practical tool.", options: { bold: true } },
  ], { fontSize: 15, color: C.background1 });
}

// =====================================================================
// SECTION 3 — Markov chain
// =====================================================================
section("The Markov chain");
divider("The Markov chain", "Building a random walk whose long-run behaviour is the posterior");
{
  const s = content("The Metropolis–Hastings algorithm", "Unit 9", "Our proposal mixes two symmetric moves: a small Gaussian step (95% of the time) and a uniform jump anywhere in the prior range (5%). Because both are symmetric, q cancels in the ratio. The step size is 2.4 × the width of the main peak (the classic rule of thumb for 1D random-walk MH).\n\nExplain it yourself: why must a rejected proposal still be recorded as a repeat of the current state?");
  const steps = [["Start", "Pick an initial frequency f₀"], ["Propose", "f′ = f + s·Z,  Z ~ N(0,1)\n(or, 5% of the time, f′ ~ Uniform)"], ["Compare", "α = min{ 1, π(f′) / π(f) }"], ["Accept or stay", "With probability α move to f′; otherwise record f again"]];
  steps.forEach((t, i) => {
    const x = M + i * 3.1;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.75, w: 2.75, h: 2.35, rectRadius: 0.1, fill: { color: i === 2 ? C.text2 : C.background2 }, line: { color: i === 2 ? C.text2 : C.background2 }, objectName: "step card" });
    label(s, x + 0.2, 1.9, 2.4, 0.4, `${i + 1}  ${t[0]}`, { fontSize: 17, bold: true, color: i === 2 ? C.accent1 : C.text2 });
    label(s, x + 0.2, 2.4, 2.4, 1.6, t[1], { fontSize: 14, color: i === 2 ? C.background1 : C.text1, fontFace: "Cambria" });
    if (i < 3) arrow(s, x + 2.78, 2.75, 0.3);
  });
  eq(s, M, 4.45, 12.1, 1.0, "General rule:   α(f → f′)  =  min{ 1,  π(f′) q(f | f′)  /  π(f) q(f′ | f) }", 20);
  label(s, M, 5.7, 12.1, 0.9, "Our proposal is symmetric, q(f′ | f) = q(f | f′), so the q terms cancel. The normalising constant of π also cancels, which is why we never need it.", { fontSize: 15, color: C.accent5 });
}
{
  const s = content("Watching one chain run", "Unit 9 · animation", "One chain on the Regime II star. The first twelve steps are shown slowly on the zoomed main peak: propose, compare heights, move or stay, and record the current frequency either way. Then it fast-forwards through thousands of steps with an occasional long jump. The histogram of recorded steps fills in the exact posterior curve, and the bar panel compares the share of steps near each peak with that peak's exact probability.\n\nExplain it yourself: why does the share of steps near a peak estimate that peak's probability?");
  gif(s, "anim_hiker.gif", M, 1.5, 7.3, "Animation: one Metropolis–Hastings chain on the Regime II star, with the histogram of recorded steps filling in");
  card(s, 8.85, 1.55, 3.85, 4.9, "watch-for card");
  label(s, 9.1, 1.75, 3.4, 0.4, "What to watch", { fontSize: 18, bold: true, color: C.text2, fontFace: "Cambria" });
  body(s, 9.05, 2.25, 3.5, 4.1, [
    "Uphill: always move",
    "Downhill: move with probability π(f′)/π(f)",
    "Rejected: stay, and record f again",
    "Fast-forward: the histogram fills in the exact curve",
  ], 15);
  takeaway(s, 6.2, "Time spent near a frequency estimates its probability.");
}
{
  const s = content("Why the posterior is stationary", "Unit 10 · detailed balance", "Proof sketch. Let K(f → f′) be the transition density. For f ≠ f′, K = q·α. Then π(f) q(f′|f) α(f, f′) = π(f) q(f′|f) · min{1, π(f′)q(f|f′) / π(f)q(f′|f)} = min{π(f)q(f′|f), π(f′)q(f|f′)}. That expression is symmetric in f and f′, so swapping them gives the same value: detailed balance. Integrate both sides over f: the right side becomes π(f′)·(total probability of leaving f′) = π(f′). So one step of the chain maps π to π.\n\nExplain it yourself: what happens to the 'stay' (rejection) part of K in this proof?");
  label(s, M, 1.65, 5.6, 0.4, "Detailed balance", { fontSize: 18, bold: true, color: C.text2, fontFace: "Cambria" });
  eq(s, M, 2.1, 5.9, 0.95, "π(f) K(f → f′)  =  π(f′) K(f′ → f)", 21);
  label(s, M, 3.25, 5.9, 0.4, "Proof for f ≠ f′", { fontSize: 18, bold: true, color: C.text2, fontFace: "Cambria" });
  eq(s, M, 3.7, 5.9, 1.6, "π(f) q(f′|f) α(f, f′)\n=  min{ π(f) q(f′|f),  π(f′) q(f|f′) }", 19);
  label(s, M, 5.45, 5.9, 0.9, "The right side doesn't change if we swap f and f′, so the flow each way is equal.", { fontSize: 15, color: C.accent5 });
  card(s, 6.9, 1.65, 5.8, 4.7, "stationarity card");
  label(s, 7.2, 1.85, 5.2, 0.4, "Detailed balance ⇒ stationarity", { fontSize: 18, bold: true, color: C.text2, fontFace: "Cambria" });
  label(s, 7.2, 2.4, 5.2, 1.0, "Integrate both sides over f:", { fontSize: 15 });
  eq(s, 7.15, 2.85, 5.3, 1.0, "∫ π(f) K(f → f′) df  =  π(f′)", 21);
  label(s, 7.2, 4.05, 5.2, 2.2, "If the chain's current state is distributed as π, after one step it is still distributed as π. The posterior is a stationary distribution of the chain.", { fontSize: 15 });
}
{
  const s = content("Detailed balance with numbers", "Unit 10 · intuition", "Picture many copies of the chain spread out according to π. Take two frequencies where f′ has twice the density of f, so twice as many copies sit at f′. Uphill traffic, f to f′: 100 copies × q × 1. Downhill traffic, f′ to f: 200 copies × q × ½. Both are 100q. When every pair balances like this, the crowd's shape never changes: π is stationary.\n\nExplain it yourself: what goes wrong if the downhill acceptance were ¼ instead of ½?");
  const bx = (x, lab, sub, col) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 2.0, w: 2.5, h: 1.5, rectRadius: 0.1, fill: { color: col }, line: { color: col }, objectName: "state" });
    s.addText([{ text: lab, options: { fontSize: 24, bold: true, fontFace: "Cambria", breakLine: true } }, { text: sub, options: { fontSize: 14 } }], { x, y: 2.0, w: 2.5, h: 1.5, align: "center", valign: "middle", color: "FFFFFF", margin: 0 });
  };
  bx(M, "f", "100 copies", HEX.blue); bx(M + 5.0, "f′", "200 copies (2× density)", HEX.navy);
  s.addShape(pres.shapes.RIGHT_ARROW, { x: M + 2.6, y: 2.1, w: 2.3, h: 0.5, fill: { color: C.accent1 }, line: { color: C.accent1 }, objectName: "flow right" });
  s.addShape(pres.shapes.LEFT_ARROW, { x: M + 2.6, y: 2.9, w: 2.3, h: 0.5, fill: { color: C.accent3 }, line: { color: C.accent3 }, objectName: "flow left" });
  eq(s, M, 3.9, 7.5, 0.8, "uphill:  100 × q × 1  =  100q", 20);
  eq(s, M, 4.9, 7.5, 0.8, "downhill:  200 × q × ½  =  100q", 20);
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 8.6, y: 2.0, w: 4.1, h: 3.7, rectRadius: 0.1, fill: { color: C.text2 }, line: { color: C.text2 }, objectName: "result card" });
  label(s, 8.85, 2.2, 3.6, 0.35, "THE MIRACLE", { fontSize: 11, bold: true, charSpacing: 1, color: C.accent1 });
  label(s, 8.85, 2.6, 3.6, 3.0, "Equal flows for every pair of frequencies, so the distribution never changes. The stationary distribution is p(x), and we never needed C.", { fontSize: 16, color: C.background1 });
  takeaway(s, 6.0, "The acceptance rule is chosen exactly so that the two flows are equal.");
}
{
  const s = content("Regime I: tuning the step size", "Result 2", `Chains started at the peak, 20,000 steps each, step = multiple × peak width (σ = ${R.peak_sd_I.toExponential(1)} cycles/day). Tiny steps are almost always accepted but barely move; huge steps are almost always rejected. The efficiency peak is around 2.4σ with about 45% acceptance, matching the theory for 1D random-walk Metropolis. Posterior result: P = ${R.I_P_q[1].toFixed(4)} d, 95% interval ${R.I_P_q[0].toFixed(4)}–${R.I_P_q[2].toFixed(4)} d (truth 2.7000).`);
  const st = R.step_study;
  const labels = st.map((x) => x.mult + "σ");
  const common = { x: 0, y: 1.7, w: 5.9, h: 3.6, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", catAxisLabelColor: "5C5B57", valAxisLabelColor: "5C5B57", catAxisLabelFontSize: 12, valAxisLabelFontSize: 12, valGridLine: { color: "E4E3DF", size: 0.75 }, catGridLine: { style: "none" }, showLegend: false, showTitle: true, titleFontFace: "+mn-lt", titleFontSize: 15, titleColor: "1B1B1B", lineSize: 2, lineDataSymbolSize: 8, showValue: true, dataLabelFontSize: 11, dataLabelColor: "1B1B1B", dataLabelPosition: "t", dataLabelFontFace: "+mn-lt", showCatAxisTitle: true, catAxisTitle: "step size (× peak width)", catAxisTitleFontSize: 12, catAxisTitleColor: "5C5B57" };
  s.addChart(pres.charts.LINE, [{ name: "Acceptance rate (%)", labels, values: st.map((x) => Math.round(x.acceptance * 100)) }],
    Object.assign({}, common, { x: M, title: "Acceptance rate (%)", chartColors: ["2A78D6"], valAxisMinVal: 0, valAxisMaxVal: 100, dataLabelFormatCode: "0", objectName: "acceptance chart" }));
  s.addChart(pres.charts.LINE, [{ name: "ESS per 1,000 steps", labels, values: st.map((x) => Math.round(x.ess_per_1000)) }],
    Object.assign({}, common, { x: 6.83, title: "Effective samples per 1,000 steps", chartColors: ["EB6834"], valAxisMinVal: 0, dataLabelFormatCode: "0", objectName: "ESS chart" }));
  card(s, M, 5.55, 12.1, 1.05, "period estimate card");
  label(s, M + 0.3, 5.55, 11.5, 1.05, [
    { text: "Recovered period:  ", options: { bold: true } },
    { text: `P = ${R.I_P_q[1].toFixed(4)} d,  95% interval ${R.I_P_q[0].toFixed(4)} – ${R.I_P_q[2].toFixed(4)} d   (truth: 2.7000 d)`, options: { fontFace: "Cambria" } },
  ], { fontSize: 18, valign: "middle" });
}

// =====================================================================
// SECTION 4 — When MH fails
// =====================================================================
section("Experiments");
divider("When the chain fails", "Two regimes × two proposals, graded against the exact grid posterior");
{
  const s = content("Stationary is not the same as converged", "Unit 11 · convergence and mixing", "Ergodic theorem for MH (Tierney 1994): if the chain is π-irreducible and aperiodic, the distribution of the chain converges to π in total variation and averages along the chain converge to posterior expectations. Our chain satisfies both: the Gaussian step has positive density everywhere in the range (irreducible), and rejections happen with positive probability (aperiodic). But the theorem says nothing about HOW FAST. That gap is our project.\n\nExplain it yourself: why can a chain satisfy every condition of the theorem and still be useless after a million steps?");
  const cards = [["Detailed balance", "π is stationary: once there, the chain stays there.", "Proved"], ["Irreducible + aperiodic", "Every region can be reached; no forced cycles. Then the chain converges to π eventually.", "True for our chain"], ["Mixing speed", "How many steps until 'eventually'? Narrow or separated peaks can make it astronomically long.", "The open question"]];
  cards.forEach((c, i) => {
    const x = M + i * 4.1;
    const dark = i === 2;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.75, w: 3.8, h: 3.2, rectRadius: 0.1, fill: { color: dark ? C.text2 : C.background2 }, line: { color: dark ? C.text2 : C.background2 }, objectName: "theory card" });
    label(s, x + 0.25, 1.95, 3.3, 0.35, c[2].toUpperCase(), { fontSize: 11, bold: true, charSpacing: 1, color: dark ? C.accent1 : C.accent5 });
    label(s, x + 0.25, 2.35, 3.3, 0.5, c[0], { fontSize: 19, bold: true, fontFace: "Cambria", color: dark ? C.background1 : C.text2 });
    label(s, x + 0.25, 3.0, 3.3, 1.8, c[1], { fontSize: 15, color: dark ? C.background1 : C.text1 });
  });
  label(s, M, 5.3, 12.1, 1.0, "The theorems guarantee the destination, not the travel time. Our experiments measure the travel time.", { fontSize: 18, italic: true, color: C.text2, fontFace: "Cambria" });
}
{
  const s = content("Experimental design", "Unit 12", "Each configuration: 4 chains started at f = 0.1, 0.5, 0.9, 1.4 (spread across the range on purpose). Regime I: 40,000 steps, first 5,000 discarded as burn-in. Regime II: 120,000 steps, first 10,000 discarded. Random seed 7. Diagnostics: R-hat compares the chains with each other (near 1.00 means they agree); ESS estimates how many independent samples the correlated chain is worth; mode masses compare the fraction of time in each peak with the exact grid.");
  const rows = [["", "Regime I: strong", "Regime II: weak"], ["Observations", "120 over 90 days", "40 nights, one visit each"], ["Amplitude / noise", "1.0 / 0.3", "0.45 / 0.5"], ["Posterior shape", "One needle-thin peak", "Three alias peaks"], ["Chains × steps", "4 × 40,000", "4 × 120,000"]];
  s.addTable(rows.map((r, i) => r.map((c, j) => ({ text: c, options: { bold: i === 0 || j === 0, color: i === 0 ? HEX.navy : HEX.ink, fill: { color: i === 0 ? "E6EAF1" : "FFFFFF" } } }))),
    { x: M, y: 1.75, w: 7.3, colW: [2.1, 2.6, 2.6], rowH: 0.62, fontSize: 15, valign: "middle", border: { type: "solid", pt: 0.75, color: HEX.grid }, objectName: "design table" });
  card(s, 8.3, 1.75, 4.4, 1.95, "proposals card");
  label(s, 8.55, 1.9, 4.0, 0.4, "Two proposals", { fontSize: 17, bold: true, color: C.text2 });
  body(s, 8.5, 2.3, 4.1, 1.4, ["Random walk only", "Random walk + 5% global uniform jumps"], 15);
  card(s, 8.3, 3.95, 4.4, 2.4, "diagnostics card");
  label(s, 8.55, 4.1, 4.0, 0.4, "Diagnostics", { fontSize: 17, bold: true, color: C.text2 });
  body(s, 8.5, 4.5, 4.1, 1.85, ["R-hat: do 4 chains agree?", "ESS: independent samples' worth", "Mode masses vs the exact grid"], 15);
}
{
  const s = content("Regime I: the strong signal is the hard one", "Result 1", `Surprise: with the plain random walk, none of the 4 chains ever found the peak in 40,000 steps (R-hat = ${R.I_rw.rhat.toFixed(0)}). The peak occupies ~1/2,400 of the range, and away from it the posterior is nearly flat, so the walk drifts with no signal pointing toward the peak. Worse, each stuck chain LOOKS healthy on its own (acceptance ${pct(R.I_rw.acceptance)}). With 5% global jumps, every chain lands in the peak within about 3,000 steps and R-hat = ${R.I_mix.rhat.toFixed(3)}.\n\nExplain it yourself: why would a single-chain diagnostic miss this failure?`);
  img(s, "regI_traces.png", M, 1.5, 8.6, 2179 / 910, "Trace plots for Regime I: random-walk chains stay where they start; chains with global jumps all reach the true frequency");
  label(s, M, 5.25, 8.6, 0.9, "Each colour is one chain, started at a different frequency. Dashed line: the true frequency (P = 2.7 d).", { fontSize: 14, color: C.accent5 });
  stat(s, 9.6, 1.65, 3.2, R.I_rw.rhat.toFixed(0), "R-hat, random walk only (should be ≈ 1.00)", C.accent3);
  stat(s, 9.6, 3.15, 3.2, R.I_mix.rhat.toFixed(3), "R-hat with global jumps", C.text2);
  label(s, 9.6, 4.75, 3.2, 1.7, "Each stuck chain looks healthy on its own. Only comparing chains shows the failure.", { fontSize: 15, italic: true, color: C.accent5 });
}
{
  const s = content("Regime II: chains get trapped in aliases", "Result 3", `Random walk only: each chain settles into whichever peak it reaches first. One chain ends up stuck near 1+f (0.73 d) and one moves to 1−f (1.59 d) and stays. A single chain from either would confidently report the wrong period. R-hat = ${R.II_rw.rhat.toFixed(1)}. With global jumps, chains visit all three peaks and agree (R-hat = ${R.II_mix.rhat.toFixed(3)}), though the dots show they still spend long stretches in one peak before jumping.\n\nExplain it yourself: in the right panel, why are there horizontal bands at exactly three heights?`);
  img(s, "regII_traces.png", M, 1.5, 8.6, 2179 / 910, "Trace plots for Regime II: random-walk chains stay in different alias peaks; chains with global jumps visit all three");
  label(s, M, 5.25, 8.6, 0.9, "Horizontal bands sit at the three peaks: 0.37 (true), 0.63 (1 − f) and 1.37 (1 + f). Dashed line: the true frequency.", { fontSize: 14, color: C.accent5 });
  stat(s, 9.6, 1.65, 3.2, R.II_rw.rhat.toFixed(1), "R-hat, random walk only", C.accent3);
  stat(s, 9.6, 3.15, 3.2, R.II_mix.rhat.toFixed(3), "R-hat with global jumps (target < 1.01)", C.text2);
  label(s, 9.6, 4.75, 3.2, 1.7, "One trapped chain would confidently report the wrong period.", { fontSize: 15, italic: true, color: C.accent5 });
}
{
  const s = content("Watching chains get trapped", "Result 3 · animation", "Four chains on the Regime II star, started at 0.1, 0.5, 0.9 and 1.4. Left: small steps only. Each chain climbs the nearest peak and stays, because reaching another peak means proposing a frequency in a valley where the posterior is almost zero, and those proposals are almost always rejected. R-hat, in the title, stays far above 1. Right: the same chains with 5% uniform jumps. They hop between peaks and R-hat falls toward 1.\n\nExplain it yourself: every chain on the left still has π as its stationary distribution. Why is that no comfort?");
  gif(s, "anim_stuck_vs_jumps.gif", M, 1.55, 8.9, "Animation: four chains with small steps stay on separate peaks; with 5% jumps they move between peaks");
  stat(s, 9.8, 1.65, 3.0, "≈350,000", "steps to forget the start: small steps only", C.accent3);
  stat(s, 9.8, 3.15, 3.0, "≈1,000", "steps to forget the start with 5% jumps", C.text2);
  label(s, 9.8, 4.75, 3.0, 1.7, "Same stationary distribution; a 350× difference in travel time.", { fontSize: 15, italic: true, color: C.accent5 });
}
{
  const s = content("How long is too long: the second eigenvalue", "Unit 11 · convergence rate", "On a fine grid the MH chain is a transition matrix K, and π is its fixed point: πK = π. The distance from the chain's distribution to π shrinks like λ₂ⁿ, where λ₂ is the second-largest eigenvalue, so 1/(1 − λ₂) is the number of steps to shrink it by a factor e. Small steps only: λ₂ = 0.999997, about 350,000 steps. With 5% jumps: λ₂ ≈ 0.999, about 1,000 steps. Left panel: basins of attraction. If the chain only went uphill, every start in a shaded region would end at that peak. This is the idea from Levin's thesis on iterated maps: fixed points, how fast iterates approach them, and their basins.\n\nExplain it yourself: why does λ₂ close to 1 mean slow convergence?");
  img(s, "basins.png", M, 1.5, 12.1, aspectOf("basins.png"), "Basins of attraction and convergence rates");
  eq(s, M, 5.5, 12.1, 0.85, "π K = π        ‖ μKⁿ − π ‖  ∝  λ₂ⁿ        relaxation time  =  1 / (1 − λ₂)", 20);
}
{
  const s = content("Regime II: does the chain get the proportions right?", "Result 4", `Fraction of probability in each peak. Grid (exact): ${pct(R.II_masses.grid[0])} / ${pct(R.II_masses.grid[2])} / ${pct(R.II_masses.grid[1])}. MH with jumps (4 chains pooled): ${pct(R.II_masses.mix[0])} / ${pct(R.II_masses.mix[2])} / ${pct(R.II_masses.mix[1])}. Close, but not exact: the total ESS is only ~${Math.round(R.II_mix.ess_total)} because jumps between peaks are rare (a uniform proposal lands inside a narrow peak only occasionally). A random-walk chain that stays in one peak would report ~100% for that peak.\n\nExplain it yourself: what single change would most improve the agreement?`);
  img(s, "regII_hist.png", M, 1.6, 6.3, HIST_ASPECT, "Histogram of MH samples overlaid on the exact posterior for Regime II");
  const names = ["True f (2.70 d)", "Alias 1+f (0.73 d)", "Alias 1−f (1.59 d)"];
  const order = [0, 2, 1];
  s.addChart(pres.charts.BAR, [
    { name: "Exact (grid)", labels: names, values: order.map((i) => Math.round(R.II_masses.grid[i] * 100)) },
    { name: "MH with jumps", labels: names, values: order.map((i) => Math.round(R.II_masses.mix[i] * 100)) },
  ], { x: 7.1, y: 1.5, w: 5.6, h: 4.2, barDir: "col", barGapWidthPct: 60, chartColors: ["0E1A2B", "EB6834"], showTitle: true, title: "Probability in each peak (%)", titleFontFace: "+mn-lt", titleFontSize: 15, titleColor: "1B1B1B",
    catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", catAxisLabelColor: "5C5B57", valAxisLabelColor: "5C5B57", catAxisLabelFontSize: 11, valAxisLabelFontSize: 11, valGridLine: { color: "E4E3DF", size: 0.75 }, catGridLine: { style: "none" }, valAxisMinVal: 0, valAxisMaxVal: 60,
    showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 11, dataLabelColor: "1B1B1B", dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "0", showLegend: true, legendPos: "b", legendFontSize: 12, legendFontFace: "+mn-lt", legendColor: "1B1B1B", objectName: "mode mass chart" });
  label(s, M, 5.95, 12.1, 0.7, `Close but not exact: only ~${Math.round(R.II_mix.ess_total)} effective samples, because jumps between peaks are rare. More steps or a smarter jump would fix this.`, { fontSize: 15, italic: true, color: C.accent5 });
}

// =====================================================================
// SECTION 5 — The fix
// =====================================================================
section("The fix");
divider("Smart jumps, kept fair", "A jump machine aimed at likely frequencies, and the Hastings correction");
{
  const s = content("Choice 5 · A jump machine aimed at likely frequencies", "Unit 9 · proposal design", "On real stars a uniform jump almost never lands on a peak: each peak is a few millionths of a cycle per day wide. So 30% of moves are jumps from a machine g aimed at likely places. Start from the six highest periodogram peaks. Add half and double each frequency, because eclipsing binaries often show half their period, and the daily aliases ±1 and ±2 cycles per day, because ground telescopes observe only at night. A 31-point exact grid around each candidate measures its width and height. g is a mixture of Gaussians at those spots, 1.5× wider than the peaks, with weights flattened (power 0.3) so small peaks still get visited, plus a 5% uniform floor so no frequency is ever impossible.\n\nExplain it yourself: why do we need the 5% uniform floor?");
  flow(s, 1.75, 2.6, [
    ["Periodogram", "The 6 highest Lomb–Scargle peaks"],
    ["Relatives", "½f and 2f (eclipsing binaries); f ± 1, f ± 2 cycles/day (daily aliases)"],
    ["Refine", "31-point exact grid around each candidate: width and height"],
    ["Mixture g", "Gaussians 1.5× the peak width, flattened weights, + 5% uniform"],
  ], 3);
  table(s, [["Move", "How often", "Acceptance rule"],
    ["Small Gaussian step, 2.4 × peak width", "70%", "min{1, π(f′)/π(f)}"],
    ["Jump drawn from g", "30%", "min{1, π(f′)g(f) / π(f)g(f′)}"]],
    { y: 4.7, colW: [5.1, 2.0, 5.0], rowH: 0.5, objectName: "moves table" });
}
{
  const s = content("The jump machine is deliberately lopsided", "Unit 9 · proposal design", "Top: the exact posterior for the Regime II star. Bottom: the jump machine g, with each orange line a candidate from the periodogram, its halves, doubles and daily aliases. g proposes the 0.63 peak far more often than the posterior deserves. That is fine, as long as we correct for it.\n\nExplain it yourself: what would the histogram look like if we used g without any correction?");
  img(s, "proposal_g.png", M + 0.9, 1.5, 10.3, aspectOf("proposal_g.png"), "Posterior compared with the jump machine g");
  label(s, M, 6.05, 12.1, 0.6, "g over-proposes the 0.63 peak. Without a correction, the chain would over-visit it.", { fontSize: 15, italic: true, color: C.accent5 });
}
{
  const s = content("The Hastings correction keeps the jumps fair", "Unit 9 · asymmetric proposals", "The plain Metropolis rule assumes q(f′|f) = q(f|f′). Our jump machine breaks that. Hastings (1970) added one ratio, g(f)/g(f′). If g proposes B ten times as often as A, moves into B are accepted ten times less readily and moves into A ten times more readily. The bias cancels and detailed balance holds again. Small steps are still symmetric, so they keep the plain rule.\n\nExplain it yourself: plug q(f′|f) = g(f′) into the general rule and show you get this ratio.");
  eq(s, M, 1.7, 12.1, 1.15, "α(f → f′)  =  min{ 1,  π(f′) g(f)  /  π(f) g(f′) }", 26);
  cards3(s, 3.15, 2.7, [
    ["Intuition", "If g proposes B ten times as often as A, moves into B are discounted ×10 and moves into A boosted ×10.", "Why it works"],
    ["In the code", "log α = log π(f′) − log π(f) + log g(f) − log g(f′), for jumps only.", "mh_chain"],
    ["Agreement ≠ correctness", "Without the correction the chains still agree (R-hat 1.00), on the wrong answer.", "The trap"],
  ]);
  takeaway(s, 6.05, "The general rule, with q = g, is exactly the Hastings correction.");
}
{
  const s = content("Leaving out the correction gives the wrong answer", "Live-demo result", "From the live notebook, with the exact answer from the grid. With the correction, the share of steps near the two main peaks is 46% and 40%, against the exact 44% and 42%. Without it, 58% and 35%: the chain over-visits the peak g favours. R-hat is 1.00 in both runs.\n\nExplain it yourself: which diagnostic would catch this, if R-hat can't?");
  table(s, [["Run (demo star)", "Near f ≈ 0.37", "Near f ≈ 0.63", "R-hat", "Verdict"],
    ["Exact (grid)", "44%", "42%", "—", "Answer key"],
    ["Small steps only", "one peak", "or the other", "9.82", "Failed: trapped"],
    ["+ 5% uniform jumps", "", "", "1.16", "Better, still slow"],
    ["+ smart jumps, with Hastings", "46%", "40%", "1.00", "Works"],
    ["+ smart jumps, without Hastings", "58%", "35%", "1.00", "Wrong, but chains agree"]],
    { y: 1.75, colW: [3.6, 1.9, 1.9, 1.3, 3.4], rowH: 0.55, objectName: "hastings demo table" });
  const take = [["Uniform jumps help", "R-hat 9.82 → 1.16 on the demo star."], ["Smart jumps help more", "R-hat 1.00, shares within a few % of exact."], ["Correction is essential", "Without it the answer is wrong, yet R-hat is 1.00."]];
  take.forEach((t, i) => {
    const x = M + i * 4.1;
    label(s, x, 5.35, 3.8, 0.4, t[0], { fontSize: 17, bold: true, color: C.text2 });
    label(s, x, 5.75, 3.8, 0.9, t[1], { fontSize: 14, color: C.accent5 });
  });
}
{
  const s = content("Choices 6 and 7 · Running and checking the chains", "Unit 11 · diagnostics", "Every star gets several chains with deliberately spread-out starts: the best candidate peak, a random candidate, and a uniform draw. Each runs 2,000–4,000 steps; the first 20% is warm-up. Pooled samples are grouped into peaks wherever there is a gap wider than 1/T, and we report the top three with the share of samples in each. Checks: split R-hat, effective sample size, a quadrature cross-check that integrates each candidate peak directly, the exact grid for simulated stars, and catalogues plus Gaia for real stars.\n\nExplain it yourself: why start chains in different places on purpose?");
  table(s, [["Setting", "Choice", "Why"],
    ["Chains", "3 per star (survey), 4 for candidates", "Disagreement exposes a trapped chain"],
    ["Starts", "Best peak · random candidate · uniform", "Spread out on purpose"],
    ["Length", "2,000–4,000 steps, first 20% dropped", "The start is arbitrary"],
    ["Report", "Top 3 peaks, share of samples in each", "Peaks split at gaps wider than 1/T"]],
    { y: 1.75, w: 7.4, colW: [1.5, 3.1, 2.8], rowH: 0.75, objectName: "running table" });
  card(s, 8.3, 1.75, 4.4, 4.35, "diagnostics card");
  label(s, 8.55, 1.9, 4.0, 0.4, "Checks on every star", { fontSize: 17, bold: true, color: C.text2 });
  body(s, 8.5, 2.35, 4.1, 3.7, [
    "Split R-hat: do the chains agree? (survey median 1.003)",
    "ESS: how many independent draws?",
    "Quadrature: direct integration around each peak picks the same winner",
    "Simulated stars: the exact grid",
    "Real stars: catalogues and Gaia DR4",
  ], 15);
}
{
  const s = content("Every choice at a glance", "Summary of choices", "One line per decision. Read down the left column; the right column says why.");
  table(s, [["Choice", "What we chose", "Why"],
    ["Sample space", "Frequency f only", "Everything else integrated out exactly → a 1-D chain"],
    ["Model", "1 (simulated) or 3 (real) harmonics + Gaussian noise", "Simplest model that can draw an eclipse"],
    ["Noise", "Error bars × fitted s; a zero point per chip", "Survey error bars are too small; chips differ"],
    ["Prior", "Uniform in f; 0.02–1.5 (sim), 2/T–10 c/d (real)", "Peaks are equally wide in f"],
    ["Small step", "Gaussian, 2.4 × peak width", "Most effective samples (≈44% accepted)"],
    ["Jumps", "30% from g: periodogram peaks, ½×, 2×, aliases, 5% floor", "Peaks too narrow for a random walk to cross"],
    ["Correction", "Hastings ratio g(f)/g(f′)", "g is lopsided; keeps π exact"],
    ["Chains", "3–4 chains, spread-out starts, 20% warm-up", "Disagreement exposes trapped chains"],
    ["Checks", "R-hat, ESS, quadrature, answer key, Gaia", "A correct chain can still be stuck"]],
    { y: 1.6, colW: [2.0, 5.3, 4.8], rowH: 0.5, fontSize: 14, objectName: "choices table" });
}
{
  const s = content("Live demonstration", "Demo plan", "Open demo/MH_live_demo.ipynb and run Kernel → Restart & Run All; it takes under a minute. Walk through each cell. If there is time, change SEED or the number of nights and rerun. Keep the rendered notebook open as a fallback.");
  const steps = [["Show the data", "A synthetic star: 40 nights, no visible wave"], ["Exact posterior", "Two nearly equal peaks near 0.37 and 0.63"], ["Small steps only", "Four chains trapped; R-hat ≈ 10"], ["Add jumps", "Uniform: R-hat 1.16. Smart + Hastings: 1.00 and the right shares"], ["Remove the correction", "Chains agree on the wrong answer"]];
  steps.forEach((t, i) => {
    const y = 1.7 + i * 0.95;
    s.addShape(pres.shapes.OVAL, { x: M, y, w: 0.6, h: 0.6, fill: { color: C.text2 }, line: { color: C.text2 }, objectName: "number circle" });
    s.addText(String(i + 1), { x: M, y, w: 0.6, h: 0.6, fontSize: 18, bold: true, color: C.background1, align: "center", valign: "middle", margin: 0, isTextBox: true });
    label(s, M + 0.85, y - 0.02, 6.2, 0.4, t[0], { fontSize: 18, bold: true });
    label(s, M + 0.85, y + 0.38, 6.2, 0.5, t[1], { fontSize: 15, color: C.accent5 });
  });
  card(s, 7.9, 1.7, 4.8, 4.4, "code card");
  label(s, 8.15, 1.9, 4.3, 0.4, "Code (written from scratch)", { fontSize: 15, bold: true, color: C.text2 });
  s.addText([
    { text: "demo/MH_live_demo.ipynb", options: { bold: true, breakLine: true } },
    { text: "  the live demo, about 45 s", options: { breakLine: true, paraSpaceAfter: 10 } },
    { text: "stellar_mh.py", options: { bold: true, breakLine: true } },
    { text: "  model, sampler, diagnostics", options: { breakLine: true, paraSpaceAfter: 10 } },
    { text: "starsearch/sampler.py", options: { bold: true, breakLine: true } },
    { text: "  jump machine, Hastings step", options: { breakLine: true, paraSpaceAfter: 10 } },
    { text: "starsearch/basins.py", options: { bold: true, breakLine: true } },
    { text: "  transition matrix, λ₂, basins" },
  ], { x: 8.15, y: 2.4, w: 4.3, h: 3.6, fontFace: "Courier New", fontSize: 14, color: C.text1, valign: "top", isTextBox: true, objectName: "file list" });
}

// =====================================================================
// SECTION 6 — Real stars
// =====================================================================
section("Real stars");
divider("Real stars", "Validation on known stars, a search of 1.7 million, and Gaia DR4");
{
  const s = content("Validation on 60,000 known stars", "Result 5", "We ran the sampler on about 60,000 ZTF stars that already have catalogued periods. It recovered 93.8% of the pulsating stars' periods, and the chains agreed (median R-hat 1.003). But the probabilities are overconfident: when the posterior says 97%, it is right about 88% of the time. That is the model, not the sampler: the sampler reports the posterior faithfully, and a smooth three-harmonic wave with Gaussian noise is too simple for real stars.\n\nExplain it yourself: why can't a better sampler fix overconfidence?");
  stat(s, M, 1.65, 3.2, "93.8%", "of pulsating-star periods recovered", C.text2);
  stat(s, 3.95, 1.65, 3.2, "1.003", "median R-hat: the chains agree", C.text2);
  stat(s, M, 3.4, 6.5, "97% → 88%", "stated probability vs how often it was right", C.accent3);
  label(s, M, 5.1, 6.5, 1.3, "The sampler reports the posterior faithfully; the model is too simple. Honest uncertainty needs a better model, not a better chain.", { fontSize: 15, italic: true, color: C.accent5 });
  img(s, "survey_calibration.png", 7.6, 1.5, 5.0, aspectOf("survey_calibration.png"), "Calibration: posterior probability against fraction correct");
}
{
  const s = content("From 1.7 million stars to 38", "The search", "Step one is a fast screen: a Lomb–Scargle periodogram keeps only strong repeating signals, about eleven thousand stars. Step two is MH on each, for the period and how sure we are. Step three removes fake signals from the day, the Moon, the seasons and bright neighbours, and checks that both halves of the data agree, plus a look by eye. Step four compares the survivors with catalogues of known variables. 38 were not in any catalogue we checked.");
  flow(s, 1.75, 2.9, [
    ["Screen", "1,680,000 ZTF stars; a Lomb–Scargle periodogram keeps strong repeating signals"],
    ["Sample", "≈11,000 stars: MH gives the period and how sure we are"],
    ["Vet", "Remove day, Moon, season and neighbour fakes; both halves must agree"],
    ["Cross-match", "Check catalogues of known variables: 38 not listed"],
  ], 1);
  stat(s, M, 5.0, 3.0, "38", "candidate variable stars", C.accent3);
  stat(s, 4.2, 5.0, 3.6, "24", "eclipsing binaries");
  stat(s, 8.3, 5.0, 4.4, "14", "contact binaries or pulsators");
}
{
  const s = content("38 candidate variable stars", "Result 6", "Six of the 38, each folded at the period MH found. Top row: eclipsing binaries. Bottom right two: shorter, smoother cycles, contact binaries or pulsating stars. The names are IAU-style: our catalogue acronym AKDH, then J and the star's position.");
  img(s, "gallery.png", M + 1.0, 1.45, 10.1, aspectOf("gallery.png"), "Six candidate variable stars folded at their periods");
  label(s, M, 6.3, 12.1, 0.4, "24 eclipsing binaries · 14 contact binaries or pulsators · named AKDH J<position>", { fontSize: 14, italic: true, color: C.accent5, align: "center" });
}
{
  const s = content("Gaia DR4 checked them the next day", "Result 7 · independent confirmation", "Gaia Data Release 4 came out on 2 December 2026, after our candidate lists were committed to GitHub on 27 Nov, 28 Nov and 1 Dec. Gaia is a space telescope: no nights, no Moon, no seasons. It flags 36 of the 38 as variable. For 17 it publishes an eclipsing-binary period: 7 match ours and 9 are exactly twice ours, which is expected when the two eclipses look alike and the pattern repeats twice per orbit. One disagrees. The honest claim: identified independently before Gaia DR4, and confirmed by it.");
  stat(s, M, 1.65, 3.8, "36 / 38", "flagged variable by Gaia DR4", C.accent2);
  stat(s, 4.7, 1.65, 3.8, "16 / 17", "eclipsing-binary periods agree with ours", C.text2);
  stat(s, 8.8, 1.65, 3.9, "7 + 9", "same period · exactly twice ours", C.text2);
  cards3(s, 3.5, 2.5, [
    ["No ground fakes", "A space telescope has no day, Moon or seasons, so none of our ground-based fakes can apply.", "Why it matters"],
    ["Committed first", "Our lists were on GitHub on 27 Nov, 28 Nov and 1 Dec. DR4 came out on 2 Dec.", "Timing"],
    ["Not yet confirmed", "2 stars Gaia calls non-variable; 1 with a period that disagrees.", "Honest limits"],
  ]);
}
{
  const s = content("What we can and can't claim", "Honest limits", "Be upfront. The posterior is overconfident. For eclipsing binaries the true orbital period is often twice what the sampler reports, because the model measures the repeating brightness pattern. Gaia DR4 also catalogues many of these stars, so they are independent identifications, not sole discoveries. And they remain candidates until a VSX moderator verifies them.");
  table(s, [["Claim", "Status", "Why"],
    ["The sampler finds the right period", "Supported", "93.8% recovered; 16 of 17 Gaia periods agree"],
    ["The probabilities are calibrated", "Not yet", "A stated 97% was right ≈88% of the time"],
    ["The period is the orbital period", "Often 2×", "For eclipsing binaries the pattern repeats twice per orbit"],
    ["These are new discoveries", "Independent", "Found before DR4, but Gaia catalogues many of them too"],
    ["These are confirmed variables", "Candidates", "Until a VSX moderator verifies them"]],
    { y: 1.75, colW: [4.0, 1.9, 6.2], rowH: 0.75, objectName: "claims table" });
}

// =====================================================================
// SECTION 7 — Wrap-up
// =====================================================================
section("Conclusions");
// Closing recap on the star field: numbered points, the style of the first deck's "What we learned",
// with the slide's key equation (typeset) along the bottom.
function recap(title, pts, notes, key) {
  const s = pres.addSlide({ masterName: "SECTION_DARK", sectionTitle: curSection });
  s.background = { path: ART("starfield_closing.png") };
  s.addText("RECAP", { x: M, y: 0.28, w: 4, h: 0.3, fontSize: 12, bold: true, charSpacing: 3, color: C.accent1, margin: 0, isTextBox: true });
  s.addText(title, { x: M, y: 0.55, w: 12, h: 0.85, fontFace: "Cambria", fontSize: 34, bold: true, color: C.background1, margin: 0, isTextBox: true });
  const gap = key ? 1.0 : 1.12;
  pts.forEach((p, i) => {
    const y = 1.6 + i * gap;
    s.addShape(pres.shapes.OVAL, { x: M, y: y + 0.04, w: 0.46, h: 0.46, fill: { color: C.accent1 }, line: { color: C.accent1 }, objectName: "number circle" });
    s.addText(String(i + 1), { x: M, y: y + 0.04, w: 0.46, h: 0.46, fontSize: 15, bold: true, color: C.text2, align: "center", valign: "middle", margin: 0, isTextBox: true });
    label(s, M + 0.7, y, 11.4, 0.42, [{ text: p[0] + "   ", options: { bold: true, color: C.accent1 } }, { text: p[1], options: { bold: true } }], { fontSize: 18, color: C.background1 });
    label(s, M + 0.7, y + 0.42, 11.4, 0.5, p[2], { fontSize: 15, color: "C9D1DE" });
  });
  if (key) eq(s, M, 5.75, 12.1, 0.95, key, 22);
  s.addNotes(notes);
  return s;
}
recap("Our problem", [
  ["The question.", "When can a Markov chain find a star’s period, and when does it get lost?", "A variable star repeats a brightness cycle; its period tells us what kind of star it is and how it behaves."],
  ["The data.", "Noisy brightness snapshots on scattered nights, never a continuous movie.", "Between two snapshots the star may have completed part of a cycle, or several extra cycles."],
  ["The test bed.", "Two simulated stars with a known 2.7-day period.", "Regime I: 120 points, a strong signal. Regime II: 40 nights, a weak signal. Because we know the answer, we can grade the chain."],
  ["The real thing.", "ZTF light curves: 1.7 million stars, about 1,000 snapshots each.", "The same sampler, run on real stars, to recover known periods and search for new variables."],
], "Recap, part one: the problem. A variable star is a clock we only see through scattered, noisy snapshots. We asked when a Markov chain can read that clock, and when it gets lost. We tested on simulated stars where we know the answer, then on 1.7 million real stars from ZTF.\n\nExplain it yourself: why can't we just connect the dots to read off the period?");
recap("What we sampled", [
  ["One sample.", "One frequency f of the star, in cycles per day.", "The 40 measurements stay fixed; only our guess for the frequency moves from step to step."],
  ["The model.", "A repeating wave plus Gaussian noise: one harmonic for the simulations, three for real stars.", "Real stars also get a noise scale s and a zero point for each camera chip."],
  ["The target.", "The posterior p(f | data) ∝ prior(f) × likelihood(data | f).", "Wave heights, average brightness and offsets enter linearly, so they are integrated out exactly: a one-dimensional target."],
  ["Its shape.", "Needle-thin peaks separated by deep valleys.", "Aliases at 1 ± f from observing at night, half and double periods: 39,544 local peaks for one real star."],
], "Recap, part two: the distribution we sampled. One sample is one frequency. The model is a repeating wave plus noise, and everything except frequency is integrated out exactly. What is left is a one-dimensional posterior full of needle-thin peaks. Like the polymer in the course notes, it is known only up to a constant C.\n\nExplain it yourself: why does integrating out the wave heights make the sampler's job easier?",
  "p(x)  =  C · φ(x)        φ is computable,  C is not");
recap("The Metropolis–Hastings step", [
  ["Propose.", "From the current frequency f, suggest a new one f′.", "A small Gaussian step most of the time, or occasionally a long jump."],
  ["Compare.", "Compute the acceptance probability α from a ratio of posterior heights.", "Only φ(f′)/φ(f) is needed, so the unknown constant C cancels and is never computed."],
  ["Accept or stay.", "Move to f′ with probability α; otherwise stay at f.", "Uphill moves are always accepted; downhill moves are accepted in proportion to the height ratio."],
  ["Record.", "Write down the current frequency every step, even after a rejection.", "Small steps were tuned to 2.4 × the peak width, about 44% accepted: the most effective samples per step."],
], "Recap, part three: one step of Metropolis–Hastings. Propose, compare using a ratio, accept or stay, and record. Because only a ratio is used, we never need the normalising constant. The step size was tuned to 2.4 times the peak width.\n\nExplain it yourself: why must a rejected proposal be recorded as a repeat of the current frequency?",
  "General rule:   α(f → f′)  =  min{ 1,  π(f′) q(f | f′)  /  π(f) q(f′ | f) }");
recap("Why it gives the right answer", [
  ["Detailed balance.", "The flow from f to f′ equals the flow back, for every pair.", "Twice the density means twice as many visitors, but half the acceptance going back down: equal flows."],
  ["Stationarity.", "So the posterior is the stationary distribution of the chain.", "If the frequencies already follow the posterior, one more step keeps them following it."],
  ["Convergence.", "The chain can reach every frequency and has no forced cycles.", "Irreducible and aperiodic, so it converges to the posterior from any starting point, eventually."],
  ["Time = probability.", "The share of steps near a period estimates that period’s probability.", "We get the period and how sure we are, not a single guess. On the simulated star: 41% exact, 45% measured."],
], "Recap, part four: why Metropolis–Hastings is right. The acceptance rule makes probability flow equally both ways between any two frequencies. That is detailed balance, and it makes the posterior stationary. Because the chain is irreducible and aperiodic, it converges there. So counting visits estimates probabilities.\n\nExplain it yourself: what does 'eventually' hide?",
  "π(f) K(f → f′)  =  π(f′) K(f′ → f)");
recap("When it fails, and the fix", [
  ["Stationary ≠ converged.", "With small steps only, each chain gets trapped on the peak it starts near.", "Crossing a valley means proposing frequencies with almost zero posterior; those are almost always rejected."],
  ["How long is too long.", "The second eigenvalue λ₂ of the transition matrix sets the time to forget the start.", "Small steps only: about 350,000 steps. Four chains disagree, and R-hat catches it."],
  ["Aimed jumps.", "30% of moves jump to likely frequencies: periodogram peaks, ½f, 2f, aliases.", "The time to forget the start drops to about 1,000 steps."],
  ["The Hastings correction.", "The jump machine is lopsided, so we multiply by g(f)/g(f′).", "Without it the chains still agree (R-hat 1.00), but on the wrong answer: 58% vs the exact 44%."],
], "Recap, part five: the failure and the fix. A correct chain can still be useless: small steps get trapped, and the second eigenvalue says 350,000 steps to forget the start. Aimed jumps fix that, down to about 1,000 steps, and the Hastings correction keeps the answer exact. Without the correction, chains agree on the wrong answer.\n\nExplain it yourself: why doesn't agreement between chains prove correctness?",
  "α(f → f′)  =  min{ 1,  π(f′) g(f)  /  π(f) g(f′) }");
recap("How we checked, and what we found", [
  ["Several chains.", "3–4 chains per star from spread-out starts, first 20% dropped as warm-up.", "If a chain is trapped, the chains disagree."],
  ["Diagnostics.", "Split R-hat, effective sample size, and an answer computed another way.", "The exact grid for simulated stars; direct integration around each peak for real stars."],
  ["Known stars.", "93.8% of 60,000 catalogued pulsating-star periods recovered; median R-hat 1.003.", "The probabilities are overconfident (97% stated, 88% right): a limit of the model, not the sampler."],
  ["New stars.", "1.7 million stars screened, 38 candidates not in any catalogue we checked.", "Gaia DR4 flags 36 of the 38 as variable, and 16 of 17 eclipsing-binary periods agree."],
], "Recap, part six: checking and results. Several chains, R-hat, effective samples, and an independent answer. On known stars the sampler recovered 93.8% of periods. On the search, 38 candidates, and Gaia DR4 independently flags 36 of them as variable.\n\nExplain it yourself: which check would have caught a missing Hastings correction?");
{
  const s = content("References", "Sources", "Check each reference against the original before the final presentation.");
  body(s, M, 1.6, 12.1, 5.2, [
    "Metropolis, N. et al. (1953). Equation of state calculations by fast computing machines. J. Chem. Phys. 21, 1087.",
    "Hastings, W. K. (1970). Monte Carlo sampling methods using Markov chains and their applications. Biometrika 57, 97–109.",
    "Tierney, L. (1994). Markov chains for exploring posterior distributions. Annals of Statistics 22, 1701–1728.",
    "Gelman, A. & Rubin, D. B. (1992). Inference from iterative simulation using multiple sequences. Statistical Science 7, 457–472.",
    "Roberts, G. O., Gelman, A. & Gilks, W. R. (1997). Weak convergence and optimal scaling of random walk Metropolis algorithms. Ann. Appl. Prob. 7, 110–120.",
    "VanderPlas, J. T. (2018). Understanding the Lomb–Scargle periodogram. ApJS 236, 16.",
    "Levin, S. A. (1975). Topics in the theory of iteration of analytic functions of one variable and some applications. Senior thesis, Princeton University.",
    "Bellm, E. C. et al. (2019). The Zwicky Transient Facility. PASP 131, 018002.   Gaia Collaboration (2026). Gaia Data Release 4.",
  ], 13);  label(s, M, 6.3, 12.1, 0.5, "Data: ZTF (public), Gaia DR3 and DR4. Code: github.com/cognitogramma/StarSearch-. Code and analysis developed with AI assistance (Claude, ChatGPT).", { fontSize: 12, color: C.accent5 });
}

const OUT = path.join(__dirname, "StarSearch_talk_detailed.pptx");
pres.writeFile({ fileName: OUT }).then(async () => {
  if (applyTheme) await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
});
