// StarSearch: the detailed talk.
// Look: Century Gothic, never bold; light slides for content, plain dark slides for the title,
// section openers, animations and the recap; few words on the slide, detail in the speaker notes.
// Equations are typeset images from scripts/make_slide_art.py.
//
//   cd slides && NODE_PATH=node_modules node build_talk_detailed.js
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const FIG = (n) => path.join(ROOT, "figs", n);
const ART = (n) => path.join(__dirname, "art", n);
const R = JSON.parse(fs.readFileSync(path.join(ROOT, "results.json")));
const L = JSON.parse(fs.readFileSync(path.join(ROOT, "results", "talk_landscape.json")));
const EQ = JSON.parse(fs.readFileSync(ART("equations.json"), "utf8"));
const SIM = fs.readFileSync(path.join(ROOT, "data", "regime_II.csv"), "utf8").trim().split(/\r?\n/).slice(1).map((l) => l.split(",").map(Number));

const FONT = "Century Gothic";
const INK = "0B1020", PAPER = "FFFFFF", MUTED = "6B6A66", RULE = "D8D5CE", GOLD = "E8962A", BLUE = "2A78D6", WHITE = "FFFFFF", SOFT = "C9D1DE", DIM = "8A93A6";
const M = 0.75, CW = 11.83;   // margin and content width (13.33 in slide)

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
pres.title = "StarSearch: reading the rhythm of variable stars with Metropolis–Hastings";

// ---------------------------------------------------------------- helpers
let n = 0;
const k = (v) => Math.round(v).toLocaleString("en-US");
const pct = (v) => Math.round(v * 100) + "%";
const pngAspect = (f) => { const b = fs.readFileSync(f); return b.readUInt32BE(16) / b.readUInt32BE(20); };
const gifAspect = (f) => { const b = fs.readFileSync(f); return b.readUInt16LE(6) / b.readUInt16LE(8); };

function text(s, t, o) {
  s.addText(t, Object.assign({ fontFace: FONT, bold: false, margin: 0, isTextBox: true, valign: "top", color: INK }, o));
}
function footer(s, dark) {
  n += 1;
  text(s, "StarSearch", { x: M, y: 7.0, w: 3, h: 0.3, fontSize: 10, color: dark ? DIM : MUTED, charSpacing: 3 });
  text(s, String(n), { x: 12.0, y: 7.0, w: 0.6, h: 0.3, fontSize: 10, color: dark ? DIM : MUTED, align: "right" });
}
// A light content slide: a plain statement as the title, an optional grey line under it.
function slide(title, sub, notes) {
  const s = pres.addSlide();
  s.background = { color: PAPER };
  text(s, title, { x: M, y: 0.55, w: CW, h: 0.8, fontSize: 29, fit: "shrink" });
  if (sub) text(s, sub, { x: M, y: 1.4, w: CW, h: 0.5, fontSize: 16, color: MUTED });
  if (notes) s.addNotes(notes);
  footer(s, false);
  return s;
}
// A plain dark slide.
function dark(title, notes, kicker) {
  const s = pres.addSlide();
  s.background = { color: INK };
  if (kicker) text(s, kicker, { x: M, y: 0.6, w: 8, h: 0.35, fontSize: 12, color: GOLD, charSpacing: 6 });
  if (title) text(s, title, { x: M, y: kicker ? 0.95 : 0.55, w: CW, h: 0.85, fontSize: 30, color: WHITE });
  if (notes) s.addNotes(notes);
  footer(s, true);
  return s;
}
function opener(part, title, sub, notes) {
  const s = pres.addSlide();
  s.background = { color: INK };
  text(s, part, { x: M, y: 2.6, w: 8, h: 0.35, fontSize: 13, color: GOLD, charSpacing: 8 });
  text(s, title, { x: M, y: 3.0, w: 11, h: 1.0, fontSize: 46, color: WHITE });
  text(s, sub, { x: M, y: 4.1, w: 9, h: 0.8, fontSize: 18, color: SOFT });
  s.addShape(pres.shapes.LINE, { x: M, y: 5.1, w: 1.2, h: 0, line: { color: GOLD, width: 1.5 } });
  if (notes) s.addNotes(notes);
  footer(s, true);
  return s;
}
// A typeset equation centred at (cx, cy), at about `pt` points, never larger than maxW x maxH.
function eq(s, key, cx, cy, maxW, maxH, pt, onDark) {
  const e = EQ[key];
  if (!e) throw new Error("no typeset equation for: " + key);
  const sc = Math.min((pt || 26) / e.pt, maxW / e.w, maxH / e.h);
  const w = e.w * sc, h = e.h * sc;
  s.addImage({ path: ART(onDark ? e.white : e.file), x: cx - w / 2, y: cy - h / 2, w, h, altText: key, objectName: "equation" });
}
// Items under a thin rule, side by side: [term, description]; `hi` marks one in gold.
function row(s, y, items, hi, o) {
  o = Object.assign({ term: 21, desc: 14, h: 1.3, onDark: false }, o);
  const gap = 0.35, w = (CW - gap * (items.length - 1)) / items.length;
  items.forEach(([t, d], i) => {
    const x = M + i * (w + gap);
    s.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color: i === hi ? GOLD : (o.onDark ? "3A4358" : RULE), width: 2 } });
    text(s, t, { x, y: y + 0.15, w, h: 0.5, fontSize: o.term, color: o.onDark ? WHITE : INK });
    text(s, d, { x, y: y + 0.15 + o.term / 40, w, h: o.h, fontSize: o.desc, color: o.onDark ? SOFT : MUTED });
  });
}
// Items stacked down the page: term on the left, description on the right.
function list(s, y, items, o) {
  o = Object.assign({ gap: 0.85, tw: 3.2, term: 19, desc: 15, onDark: false, x: M, w: CW }, o);
  items.forEach(([t, d], i) => {
    const yy = y + i * o.gap;
    s.addShape(pres.shapes.LINE, { x: o.x, y: yy, w: o.w, h: 0, line: { color: o.onDark ? "3A4358" : RULE, width: 1 } });
    text(s, t, { x: o.x, y: yy + 0.14, w: o.tw - 0.2, h: o.gap - 0.2, fontSize: o.term, color: o.onDark ? GOLD : INK });
    text(s, d, { x: o.x + o.tw, y: yy + 0.17, w: o.w - o.tw, h: o.gap - 0.2, fontSize: o.desc, color: o.onDark ? WHITE : MUTED });
  });
}
function big(s, x, y, w, value, caption, color, onDark) {
  text(s, value, { x, y, w, h: 0.75, fontSize: 36, color: color || (onDark ? WHITE : INK) });
  text(s, caption, { x, y: y + 0.78, w, h: 0.7, fontSize: 13, color: onDark ? SOFT : MUTED });
}
function img(s, file, x, y, w, alt) {
  const f = FIG(file), h = w / pngAspect(f);
  s.addImage({ path: f, x, y, w, h, altText: alt, objectName: file });
  return h;
}
function gif(s, file, x, y, w, alt) {
  const f = FIG(file), h = w / gifAspect(f);
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: WHITE }, line: { color: WHITE } });
  s.addImage({ path: f, x, y, w, h, altText: alt, objectName: file });
  return h;
}
function caption(s, y, t, o) {
  text(s, t, Object.assign({ x: M, y, w: CW, h: 0.5, fontSize: 14, color: MUTED }, o));
}
// A quiet table: grey header, thin rules, no fills.
function table(s, rows, o) {
  const cell = (c, i, j) => ({
    text: String(c),
    options: Object.assign({ fontFace: FONT, bold: false, color: i === 0 ? MUTED : (j === 0 ? INK : "3C3B38"), fontSize: i === 0 ? 12 : (o.fontSize || 15),
      border: [{ type: "none" }, { type: "none" }, { type: "solid", pt: i === 0 ? 1.25 : 0.75, color: i === 0 ? INK : RULE }, { type: "none" }] },
      i === 0 ? { charSpacing: 2 } : {}, (o.hiRow && o.hiRow(i)) ? { color: GOLD } : {}),
  });
  s.addTable(rows.map((r, i) => r.map((c, j) => cell(i === 0 ? String(c).toUpperCase() : c, i, j))),
    Object.assign({ x: M, w: CW, valign: "middle", margin: [0.04, 0.1, 0.04, 0] }, o, { fontSize: undefined }));
}
const chartFont = { catAxisLabelFontFace: FONT, valAxisLabelFontFace: FONT, titleFontFace: FONT, dataLabelFontFace: FONT, legendFontFace: FONT,
  catAxisLabelColor: MUTED, valAxisLabelColor: MUTED, catAxisLabelFontSize: 12, valAxisLabelFontSize: 12, catGridLine: { style: "none" }, valGridLine: { color: "E9E7E2", size: 0.75 } };

// ================================================================ Title
{
  const s = pres.addSlide();
  s.background = { color: INK };
  text(s, "STOCHASTIC PROCESSES  ·  FINAL PROJECT", { x: M, y: 1.8, w: 9, h: 0.35, fontSize: 12, color: GOLD, charSpacing: 6 });
  text(s, "StarSearch", { x: M, y: 2.3, w: 9, h: 1.3, fontSize: 66, color: WHITE });
  text(s, "Reading the rhythm of variable stars\nwith Metropolis–Hastings", { x: M, y: 3.7, w: 9, h: 1.2, fontSize: 24, color: SOFT, lineSpacingMultiple: 1.1 });
  s.addShape(pres.shapes.LINE, { x: M, y: 5.25, w: 1.2, h: 0, line: { color: GOLD, width: 1.5 } });
  text(s, "1.7 million stars  ·  38 candidates  ·  36 confirmed variable by Gaia DR4", { x: M, y: 5.45, w: 10, h: 0.4, fontSize: 14, color: DIM });
  s.addNotes("A star that brightens and dims on a schedule is a clock, but we only see it through a few noisy glimpses. This talk is about how a random walk, Metropolis–Hastings, can read that clock, when it gets lost, and what happened when we pointed it at 1.7 million real stars.");
  n += 1;
}

// ================================================================ The question
{
  const s = slide("Some stars blink. How fast?", "A telescope gives us snapshots on scattered nights, not a movie.",
    "A variable star changes brightness in a repeating cycle. The length of the cycle, the period, tells you what kind of star it is. The difficulty is that a survey telescope visits each star on scattered nights. ZTF gives us about a thousand snapshots per star over seven years, for 1.7 million stars.\n\nExplain it yourself: why can't we just connect the dots to read off the period?");
  big(s, M, 2.6, 3.6, "1.7 million", "stars in the Zwicky Transient Facility survey");
  big(s, M + 4.1, 2.6, 3.6, "≈ 1,000", "brightness snapshots per star");
  big(s, M + 8.2, 2.6, 3.6, "7 years", "of observations, 2018–2025");
  row(s, 4.6, [["Is it periodic?", "A repeating pattern, or just noise?"], ["What is the period?", "How long is one full cycle?"], ["How sure are we?", "A range of plausible periods, not one number."]], 2);
}
{
  const s = slide("Two questions, one chain of cause and effect", null,
    "The two questions are linked. The observing conditions determine the shape of the posterior, and the shape of the posterior determines whether the Markov chain can explore it. Our experiments change the left box and measure the right one.\n\nExplain it yourself: give one observing condition and say how it changes the posterior's shape.");
  text(s, "ASTRONOMY", { x: M, y: 1.65, w: 5.6, h: 0.3, fontSize: 12, color: MUTED, charSpacing: 4 });
  text(s, "How reliably can we recover a star’s period from noisy, irregular observations?", { x: M, y: 2.0, w: 5.5, h: 1.2, fontSize: 20 });
  text(s, "STOCHASTIC PROCESSES", { x: 6.95, y: 1.65, w: 5.6, h: 0.3, fontSize: 12, color: MUTED, charSpacing: 4 });
  text(s, "How does the shape of a posterior decide whether a Metropolis–Hastings chain explores it?", { x: 6.95, y: 2.0, w: 5.6, h: 1.2, fontSize: 20 });
  row(s, 4.3, [["Observing conditions", "noise · number of nights · gaps · time span"], ["→  Shape of the posterior", "one sharp peak, or several competing peaks"], ["→  Behaviour of the chain", "finds the peak · hops between peaks · gets stuck"]], 2, { term: 19 });
}
{
  const s = slide("The same structure as the polymer in our notes", "We can compute φ, but not the constant C. Metropolis–Hastings never needs C.",
    "The course notes say Metropolis–Hastings samples any p of x equal to C times phi of x, as long as we can compute phi and simulate a random step. In the polymer example phi is e to the minus beta times the energy and C is one over the partition function, which is infeasible. Our problem is the same: one sample is a frequency, phi is prior times likelihood, and C is one over the evidence.\n\nExplain it yourself: why does C cancel in the acceptance ratio?");
  eq(s, "p(x)  =  C · φ(x)        φ is computable,  C is not", 6.67, 2.55, 10, 0.9, 28);
  table(s, [["", "Polymer (course notes)", "Variable star (this project)"],
    ["One sample x", "one shape of the chain", "one frequency f, in cycles per day"],
    ["φ(x)", "exp(−βΦ), Φ = spring + joint energy", "prior(f) × likelihood(data | f)"],
    ["C", "1 / partition function", "1 / evidence"],
    ["What we learn", "typical shapes", "the period, and how sure we are"]],
    { y: 3.45, colW: [2.6, 4.4, 4.83], rowH: 0.62 });
}

// ================================================================ Part one
opener("PART ONE", "What we sample", "From noisy measurements to a probability for every period.",
  "Before any Markov chain we need two things: what one sample is, and which distribution we want samples from.");
{
  const s = slide("Two simulated stars with the same 2.7-day period", "Because we know the answer, we can grade the chain.",
    "Both light curves were simulated with a true period of 2.7 days. Regime I: 120 observations over 90 days, amplitude 1.0, noise 0.3, a strong signal. Regime II: 40 nights out of 90, one visit per night, amplitude 0.45, noise 0.5, a weak ground-based signal. The bottom row folds the data at the true period: brightness against phase. At the right period the points line up into one wave.\n\nExplain it yourself: what would the folded plot look like at a wrong period?");
  const h = img(s, "lightcurves.png", M, 2.05, 6.9, "Raw light curves for the two simulated stars");
  img(s, "folded.png", M, 2.05 + h + 0.05, 6.9, "Both light curves folded at the true 2.7-day period");
  list(s, 2.15, [["Regime I", "120 points over 90 days, a strong signal."], ["Regime II", "40 nights, one visit each, a weak signal."], ["Bottom row", "Folded at the true period, the points line up into one wave."]], { x: 8.0, w: 4.6, tw: 1.8, gap: 1.2, term: 17, desc: 14 });
}
{
  const s = slide("One sample is one possible frequency", "The 40 measurements stay fixed. Only our guess for the frequency moves.",
    "Each dot is one brightness measurement of the simulated Regime II star. We keep every dot fixed. What changes from one step of the program to the next is our guess for how often this star repeats. A sample is the frequency we record at the end of one step; if we stay at the same frequency twice, we record it twice. Two readings of these dots compete: 0.37 cycles per day, the truth, and 0.63, an alias.\n\nSource: data/regime_II.csv.");
  s.addChart(pres.charts.SCATTER, [{ name: "t", values: SIM.map((r) => r[0]) }, { name: "brightness", values: SIM.map((r) => r[1]) }],
    Object.assign({}, chartFont, { x: M - 0.1, y: 2.1, w: 7.0, h: 4.4, lineSize: 0, lineDataSymbol: "circle", lineDataSymbolSize: 6, chartColors: [BLUE],
      valAxisMinVal: 8, valAxisMaxVal: 12, valAxisMajorUnit: 1, catAxisMinVal: 0, catAxisMaxVal: 90, catAxisMajorUnit: 30,
      showValAxisTitle: true, valAxisTitle: "brightness", showCatAxisTitle: true, catAxisTitle: "time (days)", valAxisTitleFontSize: 12, catAxisTitleFontSize: 12,
      valAxisTitleColor: MUTED, catAxisTitleColor: MUTED, showLegend: false, objectName: "40 measurements" }));
  big(s, 8.2, 2.4, 4.4, "0.37 cycles / day", "one cycle about every 2.70 days: the true period", GOLD);
  big(s, 8.2, 4.1, 4.4, "0.63 cycles / day", "one cycle about every 1.59 days: an alias");
}
{
  const s = slide("The model: a repeating wave plus noise", "Writing a·sin + b·cos instead of A·sin(2πft + φ) makes a, b and c enter linearly.",
    "a sin plus b cos is the same curve as A sin of 2 pi f t plus phi, with A equal to the square root of a squared plus b squared. Written this way, a, b and c enter linearly, which is what lets us integrate them out exactly later. Assumptions to revisit: a single sinusoid, a constant period, Gaussian independent noise, known error bars.\n\nExplain it yourself: show that A sin(x + φ) = (A cos φ) sin x + (A sin φ) cos x.");
  eq(s, "yᵢ  =  a sin(2πf tᵢ)  +  b cos(2πf tᵢ)  +  c  +  εᵢ ,      εᵢ ~ N(0, σᵢ²)", 6.67, 2.85, 11.3, 1.1, 28);
  row(s, 4.4, [["f", "frequency in cycles per day; the period is 1/f"], ["a, b", "amplitude and phase of the wave"], ["c", "the star’s average brightness"], ["εᵢ", "measurement noise, with known size σᵢ"]], 0, { term: 24 });
}
{
  const s = slide("Real stars: three harmonics and honest error bars", "Every extra parameter still enters linearly, so it can still be integrated out.",
    "Real stars are not sinusoidal: an eclipse is a narrow dip. So for real stars we use three harmonics. Survey error bars are too small, so each is multiplied by a noise scale s chosen so the best fit has reduced chi-squared equal to 1. ZTF observes each star through several fields and camera chips with slightly different calibration, so each gets its own zero point.\n\nSource: LightCurve in starsearch/model.py.");
  eq(s, "yᵢ  =  c_{g(i)}  +  Σ_{k=1..K} [ a_{k} sin(2πk f tᵢ) + b_{k} cos(2πk f tᵢ) ]  +  εᵢ ,     εᵢ ~ N(0, s²σᵢ²)", 6.67, 2.85, 11.6, 1.25, 26);
  row(s, 4.4, [["K = 3 harmonics", "so the curve can take the shape of an eclipse or a lopsided pulsation"], ["Noise scale s", "survey error bars are too small; scale them until the best fit has reduced χ² = 1"], ["A zero point per chip", "each ZTF field and camera chip is calibrated slightly differently"]], 0);
}
{
  const s = slide("Likelihood: how well does a wave explain the data?", "Maximising the likelihood is minimising χ², weighted least squares.",
    "Each observation contributes a Gaussian factor; independence turns the joint density into a product, and the log turns the product into a sum, chi-squared.\n\nExplain it yourself: why does independence of the errors let us multiply?");
  eq(s, "p(y | f, a, b, c)  =  ∏ᵢ  (2πσᵢ²)^{−1/2}  exp( −(yᵢ − mᵢ)² / 2σᵢ² )   ∝   exp( −χ² / 2 )", 6.67, 2.85, 11.6, 1.4, 26);
  eq(s, "χ²(f, a, b, c)  =  Σᵢ (yᵢ − mᵢ)² / σᵢ² ,      mᵢ = a sin(2πf tᵢ) + b cos(2πf tᵢ) + c", 6.67, 4.75, 11.6, 1.3, 24);
}
{
  const s = slide("Bayes’ theorem turns a fit into a probability", null,
    "The prior for f is uniform on 0.02 to 1.5 cycles per day: periods from 0.67 to 50 days. We sample frequency rather than period because the posterior peaks all have about the same width in frequency, about one over the time span. A prior uniform in f is not uniform in P: changing variables gives p of P proportional to one over P squared.\n\nExplain it yourself: where does the 1/P² come from?");
  eq(s, "p(f, a, b, c | y)   ∝   p(y | f, a, b, c)  ·  p(f)  ·  p(a, b, c)", 6.67, 2.2, 11.3, 1.1, 30);
  row(s, 3.55, [["Posterior", "what we believe after seeing the data"], ["Likelihood", "how well each wave explains the data"], ["Prior", "what we allow before seeing the data"]], 0);
  list(s, 5.3, [["Our prior", "Uniform in f on 0.02–1.5 cycles per day (periods 0.67–50 days); flat on a, b, c."]], { tw: 2.3, term: 17, desc: 15 });
}
{
  const s = slide("Integrate out everything except the frequency", "What is left is one dimension: we can sample it, and check it on a grid.",
    "Because the model is linear in a, b and c, chi-squared is a quadratic bowl in them, and integrating exp of minus the bowl over two is a Gaussian integral we can do exactly. What remains depends only on f. The determinant term is a small Occam correction: how tightly the data pin down a, b and c at this frequency.\n\nExplain it yourself: what does the determinant term reward or penalise?");
  eq(s, "p(f | y)  =  ∫ p(f, a, b, c | y) da db dc", 6.67, 2.55, 10, 1.0, 28);
  eq(s, "log p(f | y)  =  const  −  ½ χ²_{min}(f)  −  ½ log det(X^{T} W X)  +  log p(f)", 6.67, 3.95, 11.6, 1.2, 28);
  row(s, 5.05, [["χ²_min(f)", "the best possible misfit at frequency f"], ["det(XᵀWX)", "how well the data pin down a, b, c: a small Occam correction"], ["Result", "a one-dimensional target we can evaluate in microseconds"]], 2, { term: 19 });
}
{
  const s = slide("The posterior: one needle, or three competing peaks", null,
    `Computed exactly on an 80,000-point grid. Regime I: all the probability sits in one peak about ${(2.355 * R.peak_sd_I).toFixed(4)} cycles per day wide, about 1 part in 2,400 of the range. Regime II: three peaks. The true one holds ${pct(R.II_masses.grid[0])}, the alias at 1 + f holds ${pct(R.II_masses.grid[2])}, the alias at 1 − f holds ${pct(R.II_masses.grid[1])}.\n\nExplain it yourself: why is a strong signal's peak so narrow?`);
  img(s, "posteriors.png", M + 0.4, 1.5, 11.0, "Exact posteriors for the two regimes");
  caption(s, 6.3, `Regime I: a needle about 1/2,400 of the range.  Regime II: ${pct(R.II_masses.grid[0])} true · ${pct(R.II_masses.grid[2])} at 1 + f · ${pct(R.II_masses.grid[1])} at 1 − f.`);
}
{
  const s = slide("Where the extra peaks come from", "Observing once a night makes f, 1 − f and 1 + f look alike.",
    "The spectral window is the periodogram of the sampling pattern alone. Observing once per night puts a strong echo at one cycle per day, so a signal at f also looks like signals at 1 − f and 1 + f. With f = 0.370, the aliases are at 0.630 (1.59 days) and 1.370 (0.73 days), exactly where the extra peaks are.\n\nExplain it yourself: if we observed every 12 hours, where would the echo move?");
  img(s, "window.png", M + 0.4, 2.0, 11.0, "Spectral window of the two sampling patterns");
}
{
  const s = slide(`A real star: ${k(L.n_local_maxima)} peaks`, "AKDH J184333.95−010809.1, about 2,750 days of ZTF data.",
    `The posterior for one real ZTF star. Left: every frequency up to 10 cycles per day, on a log scale; there are ${k(L.n_local_maxima)} local peaks from daily aliases, half and double periods, and noise. Right: a zoom on the winning spike, only a few millionths of a cycle per day wide. The histogram is where the chain spent its time; the black curve is the exact posterior on a fine local grid. They match.\n\nExplain it yourself: why are these peaks so much narrower than in the simulation?`);
  img(s, "landscape.png", M, 2.0, CW, "Posterior over frequency for a real star with a zoom on the top peak");
  caption(s, 6.1, "Peak width ≈ 1/T: 0.011 cycles per day for 90 days of data, 0.0004 for 2,750 days.");
}
{
  const s = slide("Why not just check every frequency?", "Metropolis–Hastings spends its effort where the probability is.",
    `On the simulated stars a grid is feasible and gives the exact answer, which is why we use it: it grades the chain. On real stars the peaks are so narrow that a grid of ${k(L.grid_points)} points took ${L.grid_seconds} seconds for one star and still missed the winning peak's shape. MH used ${k(L.mh_evaluations)} evaluations in ${L.mh_seconds} seconds and gives probabilities plus diagnostics. Over eleven thousand stars, that is weeks against hours.\n\nSource: results/talk_landscape.json.`);
  big(s, M, 2.5, 3.6, "1 guess", "tallest periodogram peak: fast, but no “how sure”");
  big(s, M + 4.1, 2.5, 3.6, `${k(L.grid_points)}`, `grid evaluations, ${L.grid_seconds} s, and still missed the peak’s shape`);
  big(s, M + 8.2, 2.5, 3.6, `${k(L.mh_evaluations)}`, `Metropolis–Hastings evaluations, ${L.mh_seconds} s, with probabilities`, GOLD);
  caption(s, 5.2, "One real star. Over about 11,000 stars: weeks for the grid, hours for Metropolis–Hastings.", { fontSize: 16 });
}

// ================================================================ Part two
opener("PART TWO", "The Markov chain", "A random walk whose long-run behaviour is the posterior.",
  "Now the Markov chain itself: one step, why the rule gives the right distribution, and how big a step to take.");
{
  const s = slide("One step of Metropolis–Hastings", "Only a ratio of posterior heights is ever needed, so the unknown constant cancels.",
    "Start at a frequency. Propose a new one: a small Gaussian step, or five percent of the time a jump anywhere. Compute alpha from the ratio of posterior heights. Move with probability alpha; otherwise stay. Either way, record the current frequency. The proposal here is symmetric, so the q terms cancel; the normalising constant cancels too.\n\nExplain it yourself: why must a rejected proposal be recorded as a repeat?");
  eq(s, "α = min{1, π(f′)/π(f)}", 6.67, 3.1, 8, 1.6, 36);
  row(s, 4.75, [["propose", "a new frequency f′"], ["compare", "the heights, with α"], ["accept or stay", "move with probability α"], ["record", "the current f, even after a rejection"]], 2, { term: 22 });
}
{
  const s = dark("Watching one chain run",
    "One chain on the Regime II star. The first twelve steps are slow, on the zoomed main peak: propose, compare heights, move or stay, record. Then it fast-forwards through thousands of steps with an occasional long jump. The histogram of recorded steps fills in the exact curve, and the bar panel compares the share of steps near each peak with that peak's exact probability.\n\nExplain it yourself: why does the share of steps near a peak estimate its probability?");
  gif(s, "anim_hiker.gif", M, 1.75, 7.6, "Animation: one Metropolis–Hastings chain with its histogram filling in");
  list(s, 1.85, [["Uphill", "always move"], ["Downhill", "move with probability π(f′)/π(f)"], ["Rejected", "stay, and record f again"], ["Many steps", "the histogram fills in the curve"]], { onDark: true, x: 8.75, w: 3.85, tw: 1.6, gap: 1.05, term: 17, desc: 14 });
}
{
  const s = slide("Why the chain settles on the posterior", "Detailed balance: the flow each way between any two frequencies is equal.",
    "Let K be the transition density. For f not equal to f prime, K is q times alpha, and pi(f) q(f'|f) alpha(f, f') equals the minimum of pi(f) q(f'|f) and pi(f') q(f|f'), which is symmetric in f and f prime: detailed balance. Integrate both sides over f and the right side becomes pi(f'): one step maps pi to pi.\n\nExplain it yourself: what happens to the rejection part of K in this proof?");
  eq(s, "π(f) K(f → f′)  =  π(f′) K(f′ → f)", 3.55, 2.6, 5.6, 0.9, 26);
  eq(s, "π(f) q(f′|f) α(f, f′)\n=  min{ π(f) q(f′|f),  π(f′) q(f|f′) }", 3.55, 4.25, 5.6, 1.5, 22);
  s.addShape(pres.shapes.LINE, { x: 6.85, y: 2.0, w: 0, h: 4.2, line: { color: RULE, width: 1 } });
  text(s, "INTEGRATE OVER f", { x: 7.25, y: 2.1, w: 5, h: 0.3, fontSize: 12, color: MUTED, charSpacing: 3 });
  eq(s, "∫ π(f) K(f → f′) df  =  π(f′)", 9.9, 3.1, 5.2, 0.9, 26);
  text(s, "If the frequencies already follow π, one more step keeps them following π.", { x: 7.25, y: 4.1, w: 5.3, h: 1.2, fontSize: 18 });
}
{
  const s = slide("Detailed balance, with numbers", "Twice the density means twice the visitors, but half the acceptance on the way back.",
    "Picture many copies of the chain spread out according to pi. Take two frequencies where f prime has twice the density of f, so twice as many copies sit there. Uphill traffic: 100 copies times q times 1. Downhill traffic: 200 copies times q times one half. Both are 100 q. When every pair balances like this, the distribution never changes.\n\nExplain it yourself: what goes wrong if the downhill acceptance were one quarter?");
  big(s, M, 2.3, 5.5, "100 copies at f", "lower density");
  big(s, M + 6.2, 2.3, 5.5, "200 copies at f′", "twice the density", GOLD);
  eq(s, "uphill:  100 × q × 1  =  100q", 3.5, 4.4, 5.5, 0.9, 26);
  eq(s, "downhill:  200 × q × ½  =  100q", 9.7, 4.4, 5.5, 1.1, 26);
  caption(s, 5.6, "Equal flows for every pair, so the distribution never changes, and we never needed C.", { fontSize: 18, color: INK });
}
{
  const s = slide("Stationary is not the same as converged", "The theorems guarantee the destination, not the travel time. Our experiments measure the travel time.",
    "Ergodic theorem for MH (Tierney 1994): if the chain is irreducible and aperiodic, it converges to pi and averages along the chain converge to posterior expectations. Our chain satisfies both. But the theorem says nothing about how fast. That gap is our project.\n\nExplain it yourself: why can a chain satisfy every condition and still be useless after a million steps?");
  row(s, 2.6, [["Detailed balance", "PROVED\n\nπ is stationary: once there, the chain stays there."], ["Irreducible and aperiodic", "TRUE FOR OUR CHAIN\n\nEvery region can be reached, with no forced cycles, so the chain converges to π eventually."], ["Mixing speed", "THE OPEN QUESTION\n\nHow many steps is “eventually”? Narrow or separated peaks can make it astronomically long."]], 2, { term: 22, desc: 15, h: 2.6 });
}
{
  const s = slide("Tuning the step size", "Too small crawls, too big is always rejected. About 2.4 × the peak width is best.",
    `Chains started at the peak, 20,000 steps each, step equal to a multiple of the peak width. Tiny steps are almost always accepted but barely move; huge steps are almost always rejected. Efficiency peaks near 2.4 sigma with about 45 percent acceptance, as theory predicts for one-dimensional random-walk Metropolis. Recovered period: ${R.I_P_q[1].toFixed(4)} days, 95% interval ${R.I_P_q[0].toFixed(4)}–${R.I_P_q[2].toFixed(4)} (truth 2.7000).\n\nSource: results.json, step_study.`);
  const st = R.step_study, labels = st.map((x) => x.mult + "σ");
  const common = Object.assign({}, chartFont, { y: 2.1, w: 5.85, h: 3.6, showLegend: false, showTitle: true, titleFontSize: 14, titleColor: INK, lineSize: 2, lineDataSymbolSize: 7,
    showValue: true, dataLabelFontSize: 11, dataLabelColor: INK, dataLabelPosition: "t", dataLabelFormatCode: "0", showCatAxisTitle: true, catAxisTitle: "step size (× peak width)", catAxisTitleFontSize: 12, catAxisTitleColor: MUTED });
  s.addChart(pres.charts.LINE, [{ name: "Acceptance (%)", labels, values: st.map((x) => Math.round(x.acceptance * 100)) }], Object.assign({}, common, { x: M - 0.1, title: "Accepted (%)", chartColors: [BLUE], valAxisMinVal: 0, valAxisMaxVal: 100 }));
  s.addChart(pres.charts.LINE, [{ name: "ESS per 1,000", labels, values: st.map((x) => Math.round(x.ess_per_1000)) }], Object.assign({}, common, { x: 6.85, title: "Effective samples per 1,000 steps", chartColors: [GOLD], valAxisMinVal: 0 }));
  caption(s, 6.05, `Recovered period  ${R.I_P_q[1].toFixed(4)} d,  95% interval ${R.I_P_q[0].toFixed(4)}–${R.I_P_q[2].toFixed(4)} d   (truth 2.7000 d)`, { fontSize: 16, color: INK });
}

// ================================================================ Part three
opener("PART THREE", "When the chain fails", "Two regimes, two proposals, graded against the exact answer.",
  "This is the research question: when does the chain fail to explore?");
{
  const s = slide("The experiment", "Four chains per run, started at f = 0.1, 0.5, 0.9 and 1.4 on purpose.",
    "Each configuration: four chains started across the range. Regime I: 40,000 steps, first 5,000 dropped. Regime II: 120,000 steps, first 10,000 dropped. Diagnostics: R-hat compares the chains (near 1.00 means they agree); ESS says how many independent samples the chain is worth; mode masses compare time in each peak with the exact grid.");
  table(s, [["", "Regime I: strong", "Regime II: weak"],
    ["Observations", "120 over 90 days", "40 nights, one visit each"],
    ["Amplitude / noise", "1.0 / 0.3", "0.45 / 0.5"],
    ["Posterior shape", "one needle-thin peak", "three alias peaks"],
    ["Chains × steps", "4 × 40,000", "4 × 120,000"],
    ["Proposals", "random walk  ·  random walk + 5% jumps", "random walk  ·  random walk + 5% jumps"]],
    { y: 2.2, colW: [3.0, 4.4, 4.43], rowH: 0.6 });
}
{
  const s = slide("Regime I: the strong signal is the hard one", "Each stuck chain looks healthy on its own. Only comparing chains shows the failure.",
    `With the plain random walk, none of the four chains found the peak in 40,000 steps (R-hat ${R.I_rw.rhat.toFixed(0)}). The peak is about 1/2,400 of the range and the posterior is nearly flat elsewhere, so the walk drifts with nothing pointing it toward the peak. Each stuck chain looks healthy (acceptance ${pct(R.I_rw.acceptance)}). With 5% jumps every chain lands in the peak within about 3,000 steps.\n\nExplain it yourself: why would a single-chain diagnostic miss this?`);
  img(s, "regI_traces.png", M, 2.05, 8.5, "Trace plots for Regime I");
  big(s, 9.75, 2.2, 2.9, R.I_rw.rhat.toFixed(0), "R-hat, random walk only (should be ≈ 1)", GOLD);
  big(s, 9.75, 3.9, 2.9, R.I_mix.rhat.toFixed(3), "R-hat with 5% jumps");
}
{
  const s = slide("Regime II: chains get trapped in aliases", "One trapped chain would confidently report the wrong period.",
    `Random walk only: each chain settles in whichever peak it reaches first; one sticks near 1 + f (0.73 days) and one near 1 − f (1.59 days). R-hat ${R.II_rw.rhat.toFixed(1)}. With jumps the chains visit all three peaks and agree (R-hat ${R.II_mix.rhat.toFixed(3)}), though they still spend long stretches in one peak.\n\nExplain it yourself: why are there horizontal bands at exactly three heights?`);
  img(s, "regII_traces.png", M, 2.05, 8.5, "Trace plots for Regime II");
  big(s, 9.75, 2.2, 2.9, R.II_rw.rhat.toFixed(1), "R-hat, random walk only", GOLD);
  big(s, 9.75, 3.9, 2.9, R.II_mix.rhat.toFixed(3), "R-hat with 5% jumps");
}
{
  const s = dark("Small steps get trapped. Long jumps escape.",
    "Four chains on the Regime II star. Left: small steps only; each climbs the nearest peak and stays, because crossing a valley means proposing frequencies with almost zero posterior. R-hat, in the title, stays far above 1. Right: the same chains with 5% uniform jumps hop between peaks and R-hat falls toward 1.\n\nExplain it yourself: every chain on the left still has π as its stationary distribution. Why is that no comfort?");
  gif(s, "anim_stuck_vs_jumps.gif", M, 1.75, 8.9, "Animation: chains trapped with small steps, mixing with jumps");
  big(s, 10.0, 1.9, 2.7, "≈ 350,000", "steps to forget the start, small steps only", GOLD, true);
  big(s, 10.0, 3.75, 2.7, "≈ 1,000", "steps with 5% long jumps", null, true);
}
{
  const s = slide("How long is too long? The second eigenvalue", "1 / (1 − λ₂) steps to forget the start: about 350,000 with small steps, about 1,000 with jumps.",
    "On a fine grid the chain is a transition matrix K, and pi is its fixed point. The distance to pi shrinks like lambda two to the n, so one over one minus lambda two is the number of steps to shrink it by a factor e. Left: basins of attraction; if the chain only went uphill, every start in a shaded region would end at that peak. This is the idea from Levin's thesis on iterated maps: fixed points, how fast iterates approach them, and their basins.\n\nSource: starsearch/basins.py and results/basins.json.");
  img(s, "basins.png", M, 2.0, CW, "Basins of attraction and convergence rates");
  eq(s, "π K = π        ‖ μKⁿ − π ‖  ∝  λ₂ⁿ        relaxation time  =  1 / (1 − λ₂)", 6.67, 6.05, 11, 0.75, 22);
}
{
  const s = slide("Does the chain get the proportions right?", `Close, but only ≈ ${Math.round(R.II_mix.ess_total)} effective samples: jumps between peaks are rare.`,
    `Fraction of probability in each peak. Exact grid: ${pct(R.II_masses.grid[0])} / ${pct(R.II_masses.grid[2])} / ${pct(R.II_masses.grid[1])}. MH with jumps, four chains pooled: ${pct(R.II_masses.mix[0])} / ${pct(R.II_masses.mix[2])} / ${pct(R.II_masses.mix[1])}. Close but not exact, because a uniform jump lands inside a narrow peak only occasionally.\n\nExplain it yourself: what single change would most improve the agreement?`);
  img(s, "regII_hist.png", M, 2.05, 6.2, "Histogram of MH samples over the exact posterior");
  const names = ["true f (2.70 d)", "1 + f (0.73 d)", "1 − f (1.59 d)"], order = [0, 2, 1];
  s.addChart(pres.charts.BAR, [
    { name: "Exact (grid)", labels: names, values: order.map((i) => Math.round(R.II_masses.grid[i] * 100)) },
    { name: "MH with jumps", labels: names, values: order.map((i) => Math.round(R.II_masses.mix[i] * 100)) },
  ], Object.assign({}, chartFont, { x: 7.2, y: 2.0, w: 5.4, h: 4.2, barDir: "col", barGapWidthPct: 60, chartColors: [INK, GOLD], showTitle: true, title: "Probability in each peak (%)", titleFontSize: 14, titleColor: INK,
    valAxisMinVal: 0, valAxisMaxVal: 60, showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 11, dataLabelColor: INK, dataLabelFormatCode: "0", showLegend: true, legendPos: "b", legendFontSize: 12, legendColor: INK }));
}

// ================================================================ Part four
opener("PART FOUR", "Smart jumps, kept fair", "Jumps aimed at likely frequencies, and the Hastings correction.",
  "Uniform jumps fix the simulated star. On real stars the peaks are about a thousand times narrower, so a uniform jump almost never lands on one. So we aim the jumps, and then correct for aiming.");
{
  const s = slide("Aim the jumps at likely frequencies", "70% small steps, 30% jumps drawn from a jump machine g.",
    "On real stars each peak is a few millionths of a cycle per day wide. So 30 percent of moves are jumps from a machine g aimed at likely places. Start from the six highest periodogram peaks. Add half and double each frequency, because eclipsing binaries often show half their period, and the daily aliases plus and minus one and two cycles per day. A 31-point exact grid around each candidate measures its width and height. g is a mixture of Gaussians at those spots, 1.5 times wider than the peaks, with weights flattened so small peaks still get visited, plus a 5 percent uniform floor.\n\nSource: periodogram_peaks, expand_candidates, refine and Proposal in starsearch/sampler.py.");
  row(s, 2.4, [["1  Periodogram", "the six highest Lomb–Scargle peaks"], ["2  Relatives", "½f and 2f for eclipsing binaries; f ± 1 and f ± 2 cycles per day for daily aliases"], ["3  Refine", "a 31-point exact grid around each candidate: its width and height"], ["4  Mixture g", "Gaussians 1.5 × the peak width, flattened weights, plus a 5% uniform floor"]], 3, { term: 20, h: 2.0 });
  table(s, [["Move", "Share", "Accepted with probability"],
    ["Small Gaussian step, 2.4 × peak width", "70%", "min{1, π(f′) / π(f)}"],
    ["Jump drawn from g", "30%", "min{1, π(f′) g(f) / π(f) g(f′)}"]],
    { y: 4.8, colW: [5.2, 1.6, 5.03], rowH: 0.55 });
}
{
  const s = slide("The jump machine is lopsided on purpose", "It proposes the 0.63 peak far more often than the posterior deserves.",
    "Top: the exact posterior for the Regime II star. Bottom: the jump machine g, each orange line a candidate from the periodogram, its halves, doubles and daily aliases. g over-proposes the 0.63 peak. That is fine, as long as we correct for it.\n\nExplain it yourself: what would the histogram look like with no correction?");
  img(s, "proposal_g.png", M + 0.9, 2.0, 10.0, "The posterior compared with the jump machine g");
}
{
  const s = slide("The Hastings correction keeps the jumps fair", "Multiply by g(f) / g(f′): favourite destinations are accepted less readily.",
    "The plain Metropolis rule assumes the proposal is symmetric. Our jump machine is not. Hastings added one ratio. If g proposes B ten times as often as A, moves into B are accepted ten times less readily and moves into A ten times more readily, the bias cancels, and detailed balance holds again. Small steps stay symmetric, so they keep the plain rule.\n\nExplain it yourself: put q(f′|f) = g(f′) into the general rule and derive this ratio.");
  eq(s, "α(f → f′)  =  min{ 1,  π(f′) g(f)  /  π(f) g(f′) }", 6.67, 2.85, 10, 1.4, 36);
  row(s, 4.4, [["Intuition", "if g proposes B ten times as often as A, moves into B are discounted ten times"], ["In the code", "log α = log π(f′) − log π(f) + log g(f) − log g(f′), for jumps only"], ["The trap", "without it the chains still agree (R-hat 1.00), on the wrong answer"]], 2);
}
{
  const s = slide("Drop the correction: the chains agree, and are wrong", "From the live demo notebook, against the exact answer.",
    "With the correction, the share of steps near the two main peaks is 46 and 40 percent against the exact 44 and 42. Without it, 58 and 35: the chain over-visits the peak g favours. R-hat is 1.00 in both runs.\n\nSource: demo/MH_live_demo.ipynb.\n\nExplain it yourself: which check would catch this, if R-hat can't?");
  table(s, [["Run on the demo star", "Near f ≈ 0.37", "Near f ≈ 0.63", "R-hat", "Verdict"],
    ["Exact (grid)", "44%", "42%", "—", "the answer key"],
    ["Small steps only", "one peak", "or the other", "9.82", "trapped"],
    ["+ 5% uniform jumps", "", "", "1.16", "better, still slow"],
    ["+ aimed jumps, with Hastings", "46%", "40%", "1.00", "right"],
    ["+ aimed jumps, without Hastings", "58%", "35%", "1.00", "wrong, but the chains agree"]],
    { y: 2.15, colW: [3.8, 1.9, 1.9, 1.2, 3.03], rowH: 0.62, fontSize: 16, hiRow: (i) => i === 5 });
}
{
  const s = slide("Running the chains", "Spread-out starts make a trapped chain show up as disagreement.",
    "Every star gets several chains with deliberately spread-out starts: the best candidate peak, a random candidate, and a uniform draw. Each runs 2,000 to 4,000 steps; the first 20 percent is warm-up. Pooled samples are grouped into peaks wherever there is a gap wider than one over the time span, and we report the top three with the share of samples in each.\n\nSource: analyse and modes_from_samples in starsearch/sampler.py.");
  list(s, 2.2, [["Chains", "3 per star in the survey, 4 for candidates"], ["Starts", "the best peak, a random candidate, and a uniform draw"], ["Length", "2,000–4,000 steps; the first 20% is dropped as warm-up"], ["Report", "the top 3 peaks and the share of samples in each"]], { gap: 1.0, term: 20, desc: 17 });
}
{
  const s = slide("Checking the chains", "Agreement between chains, enough independent draws, and an answer computed another way.",
    "Split R-hat compares within-chain and between-chain spread; near one means they agree. ESS says how many independent draws the correlated chain is worth. For every star a quadrature cross-check integrates each candidate peak directly. On simulated stars we compare with the exact grid; on real stars, with catalogues and Gaia DR4.\n\nSource: split_rhat in starsearch/sampler.py; results/survey_summary.json.");
  list(s, 2.2, [["Split R-hat", "do the chains agree? Survey median 1.003"], ["Effective samples", "how many independent draws is the chain worth?"], ["Quadrature", "direct integration around each peak picks the same winner"], ["Answer key", "the exact grid for simulated stars"], ["Outside data", "catalogues of known stars, and Gaia DR4"]], { gap: 0.88, term: 20, desc: 17 });
}
{
  const s = slide("Every choice, and why", null, "One line per decision. Read down the left column; the right column says why.");
  table(s, [["Choice", "What we chose", "Why"],
    ["Sample space", "frequency f only", "everything else integrated out exactly: a one-dimensional chain"],
    ["Model", "1 (simulated) or 3 (real) harmonics + Gaussian noise", "the simplest model that can draw an eclipse"],
    ["Noise", "error bars × fitted s; a zero point per chip", "survey error bars are too small; chips differ"],
    ["Prior", "uniform in f", "peaks are equally wide in frequency"],
    ["Small step", "Gaussian, 2.4 × peak width", "the most effective samples, about 44% accepted"],
    ["Jumps", "30% from g, aimed at likely frequencies", "peaks are too narrow for a random walk to cross"],
    ["Correction", "Hastings ratio g(f) / g(f′)", "g is lopsided; this keeps π exact"],
    ["Chains", "3–4, spread-out starts, 20% warm-up", "disagreement exposes trapped chains"],
    ["Checks", "R-hat, ESS, quadrature, answer key, Gaia", "a correct chain can still be stuck"]],
    { y: 1.5, colW: [2.2, 4.8, 4.83], rowH: 0.5, fontSize: 14 });
}
{
  const s = slide("Live demo", "demo/MH_live_demo.ipynb  ·  Kernel → Restart & Run All, under a minute",
    "Open the notebook and run everything; it takes under a minute. Walk through each cell. If there is time, change SEED or the number of nights and rerun. Keep the rendered notebook open as a fallback.");
  list(s, 2.2, [["01  The data", "a synthetic star: 40 nights, no visible wave"], ["02  Exact posterior", "two nearly equal peaks near 0.37 and 0.63"], ["03  Small steps", "four chains trapped; R-hat ≈ 10"], ["04  Add jumps", "uniform: 1.16 · aimed + Hastings: 1.00, right shares"], ["05  Drop the correction", "chains agree on the wrong answer"]], { gap: 0.88, tw: 3.2, w: 7.4, term: 18, desc: 15 });
  text(s, "CODE", { x: 8.75, y: 2.3, w: 3.8, h: 0.3, fontSize: 12, color: MUTED, charSpacing: 4 });
  s.addText([
    { text: "demo/MH_live_demo.ipynb", options: { breakLine: true } }, { text: "stellar_mh.py", options: { breakLine: true } },
    { text: "starsearch/sampler.py", options: { breakLine: true } }, { text: "starsearch/basins.py" },
  ], { x: 8.75, y: 2.7, w: 3.9, h: 2.0, fontFace: "Courier New", fontSize: 14, color: INK, paraSpaceAfter: 8, margin: 0, valign: "top" });
}

{
  const QA = JSON.parse(fs.readFileSync(path.join(ROOT, "demo", "live_demo_qa.json"), "utf8"));
  const notes = "Questions people ask during the demo. Full answers:\n\n" + QA.map((q, i) => `${i + 1}. ${q[0]}\n${q[2]}`).join("\n\n") +
    "\n\nOne sentence to remember: we sample the frequency, and the target is prior times likelihood over frequency, known only up to a constant, which is exactly what MH can handle.";
  for (const [part, rows] of [["1 of 2", QA.slice(0, 5)], ["2 of 2", QA.slice(5)]]) {
    const s = slide("Questions during the demo", part, notes);
    list(s, 2.1, rows.map((q) => [q[0], q[1]]), { gap: 0.9, tw: 5.6, term: 18, desc: 18 });
  }
}

// ================================================================ Part five
opener("PART FIVE", "Real stars", "Known periods, a search of 1.7 million stars, and Gaia DR4.", "Now the same sampler on real survey data.");
{
  const s = slide("93.8% of known periods recovered", "The chains agree. The probabilities are overconfident: that is the model, not the sampler.",
    "We ran the sampler on about 60,000 ZTF stars with catalogued periods. It recovered 93.8 percent of the pulsating stars' periods, and the chains agreed (median R-hat 1.003). But when the posterior says 97 percent, it is right about 88 percent of the time. The sampler reports the posterior faithfully; a smooth three-harmonic wave with Gaussian noise is too simple for real stars.\n\nSource: results/survey_summary.json.");
  big(s, M, 2.3, 3.2, "93.8%", "of pulsating-star periods recovered");
  big(s, M + 3.5, 2.3, 3.2, "1.003", "median R-hat: the chains agree");
  big(s, M, 4.2, 6.5, "97% → 88%", "stated probability vs how often it was right", GOLD);
  img(s, "survey_calibration.png", 7.75, 1.95, 4.85, "Calibration: stated probability against fraction correct");
}
{
  const s = slide("From 1.7 million stars to 38", null,
    "Step one is a fast screen: a Lomb–Scargle periodogram keeps only strong repeating signals, about eleven thousand stars. Step two is MH on each, for the period and how sure we are. Step three removes fake signals from the day, the Moon, the seasons and bright neighbours, and checks that both halves of the data agree. Step four compares the survivors with catalogues of known variables: 38 were not in any catalogue we checked.\n\nSource: catalogue/AKDH_candidates_v1.csv.");
  row(s, 1.75, [["1,680,000", "ZTF stars screened with a periodogram"], ["≈ 11,000", "strong signals, each sampled with Metropolis–Hastings"], ["vetted", "day, Moon, season and neighbour fakes removed; both halves agree"], ["38", "not in any catalogue we checked"]], 3, { term: 30, h: 1.4 });
  big(s, M, 4.6, 3.6, "24", "eclipsing binaries");
  big(s, M + 4.1, 4.6, 3.6, "14", "contact binaries or pulsating stars");
  big(s, M + 8.2, 4.6, 3.6, "AKDH", "our catalogue name: AKDH J + position");
}
{
  const s = slide("Six of the 38", "Each folded at the period Metropolis–Hastings found.",
    "Top row: eclipsing binaries. Bottom right two: shorter, smoother cycles, contact binaries or pulsating stars. The names are IAU-style: our catalogue acronym AKDH, then J and the star's position.");
  img(s, "gallery.png", M + 0.9, 1.95, 10.0, "Six candidate variable stars folded at their periods");
}
{
  const s = slide("Gaia DR4 confirmed them the next day", "A space telescope: no nights, no Moon, no seasons.",
    "Gaia Data Release 4 came out on 2 December 2026, after our candidate lists were committed to GitHub on 27 November, 28 November and 1 December. It flags 36 of the 38 as variable. For 17 it publishes an eclipsing-binary period: 7 match ours and 9 are exactly twice ours, which is expected when the two eclipses look alike. One disagrees. The honest claim: identified independently before Gaia DR4, and confirmed by it.\n\nSource: results/dr4/README.md.");
  big(s, M, 2.3, 3.6, "36 of 38", "flagged variable by Gaia DR4", GOLD);
  big(s, M + 4.1, 2.3, 3.6, "16 of 17", "eclipsing-binary periods agree with ours");
  big(s, M + 8.2, 2.3, 3.6, "7 + 9", "the same period · exactly twice ours");
  list(s, 4.3, [["Timing", "our lists were on GitHub on 27 Nov, 28 Nov and 1 Dec; DR4 came out on 2 Dec"], ["Not yet confirmed", "2 stars Gaia calls non-variable; 1 with a period that disagrees"]], { gap: 0.9, tw: 3.0, term: 18, desc: 16 });
}
{
  const s = slide("What we can and can’t claim", null,
    "Be upfront. The posterior is overconfident. For eclipsing binaries the true orbital period is often twice what the sampler reports. Gaia DR4 also catalogues many of these stars, so they are independent identifications, not sole discoveries. They remain candidates until a VSX moderator verifies them.");
  table(s, [["Claim", "Status", "Why"],
    ["The sampler finds the right period", "supported", "93.8% recovered; 16 of 17 Gaia periods agree"],
    ["The probabilities are calibrated", "not yet", "a stated 97% was right about 88% of the time"],
    ["The period is the orbital period", "often 2×", "eclipsing binaries repeat their pattern twice per orbit"],
    ["These are new discoveries", "independent", "found before DR4, but Gaia catalogues many of them too"],
    ["These are confirmed variables", "candidates", "until a VSX moderator verifies them"]],
    { y: 1.6, colW: [4.2, 1.9, 5.73], rowH: 0.72, fontSize: 16 });
}

// ================================================================ Recap
function recap(i, title, items, notes, key) {
  const s = dark(title, notes, `RECAP  ·  ${i} OF 6`);
  list(s, 2.1, items, { onDark: true, gap: key ? 0.82 : 1.0, tw: 3.3, term: 19, desc: 16 });
  if (key) eq(s, key, 6.67, 6.1, 11, 0.85, 26, true);
}
recap(1, "Our problem", [
  ["The question", "When can a Markov chain find a star’s period, and when does it get lost?"],
  ["The data", "Noisy snapshots on scattered nights, never a continuous movie."],
  ["The test bed", "Two simulated stars with a known 2.7-day period, so we can grade the chain."],
  ["The real thing", "ZTF: 1.7 million stars, about 1,000 snapshots each."],
], "A variable star is a clock we only see through scattered, noisy snapshots. We asked when a Markov chain can read it, and when it gets lost, first on simulated stars where we know the answer, then on 1.7 million real stars.");
recap(2, "What we sampled", [
  ["One sample", "one frequency f; the measurements never move"],
  ["The model", "a repeating wave plus Gaussian noise"],
  ["The target", "the posterior over f; everything else integrated out exactly"],
  ["Its shape", "needle-thin peaks and aliases: 39,544 peaks for one real star"],
], "One sample is one frequency. The model is a wave plus noise, and everything except frequency is integrated out, leaving a one-dimensional posterior full of narrow peaks, known only up to a constant C.",
  "p(x)  =  C · φ(x)        φ is computable,  C is not");
recap(3, "The Metropolis–Hastings step", [
  ["Propose", "a new frequency f′: a small step, or a long jump"],
  ["Compare", "a ratio of posterior heights, so C cancels"],
  ["Accept or stay", "move with probability α, otherwise stay"],
  ["Record", "the current frequency, every step; steps tuned to 2.4 × the peak width"],
], "Propose, compare with a ratio, accept or stay, and record. Because only a ratio is used, the constant never matters.",
  "General rule:   α(f → f′)  =  min{ 1,  π(f′) q(f | f′)  /  π(f) q(f′ | f) }");
recap(4, "Why it gives the right answer", [
  ["Detailed balance", "equal flow both ways between any two frequencies"],
  ["Stationarity", "so the posterior is the chain’s stationary distribution"],
  ["Convergence", "irreducible and aperiodic: it gets there from any start, eventually"],
  ["Time = probability", "the share of steps near a period estimates its probability"],
], "The acceptance rule makes probability flow equally both ways, so the posterior is stationary, and the chain converges to it. Counting visits estimates probabilities.",
  "π(f) K(f → f′)  =  π(f′) K(f′ → f)");
recap(5, "When it fails, and the fix", [
  ["Stationary ≠ converged", "small steps get trapped on the peak they start near"],
  ["How long", "the second eigenvalue: about 350,000 steps to forget the start"],
  ["Aimed jumps", "30% of moves jump to likely frequencies: about 1,000 steps"],
  ["Hastings", "the ratio g(f) / g(f′); without it, chains agree on the wrong answer"],
], "A correct chain can still be useless: small steps get trapped. Aimed jumps fix that, and the Hastings correction keeps the answer exact.",
  "α(f → f′)  =  min{ 1,  π(f′) g(f)  /  π(f) g(f′) }");
recap(6, "How we checked, and what we found", [
  ["Several chains", "spread-out starts, so a trapped chain shows up as disagreement"],
  ["Diagnostics", "R-hat, effective samples, and an answer computed another way"],
  ["Known stars", "93.8% of catalogued periods recovered; median R-hat 1.003"],
  ["New stars", "38 candidates; Gaia DR4 flags 36 as variable, 16 of 17 periods agree"],
], "Several chains, R-hat, effective samples, and an independent answer. On known stars, 93.8 percent recovered; in the search, 38 candidates, 36 confirmed variable by Gaia DR4.");

// ================================================================ References
{
  const s = slide("References", null, "Check each reference against the original before the presentation.");
  const refs = [
    "Metropolis, N. et al. (1953). Equation of state calculations by fast computing machines. J. Chem. Phys. 21, 1087.",
    "Hastings, W. K. (1970). Monte Carlo sampling methods using Markov chains and their applications. Biometrika 57, 97–109.",
    "Tierney, L. (1994). Markov chains for exploring posterior distributions. Annals of Statistics 22, 1701–1728.",
    "Gelman, A. & Rubin, D. B. (1992). Inference from iterative simulation using multiple sequences. Statistical Science 7, 457–472.",
    "Roberts, G. O., Gelman, A. & Gilks, W. R. (1997). Weak convergence and optimal scaling of random walk Metropolis algorithms. Ann. Appl. Prob. 7, 110–120.",
    "VanderPlas, J. T. (2018). Understanding the Lomb–Scargle periodogram. ApJS 236, 16.",
    "Levin, S. A. (1975). Topics in the theory of iteration of analytic functions of one variable and some applications. Senior thesis, Princeton.",
    "Bellm, E. C. et al. (2019). The Zwicky Transient Facility. PASP 131, 018002.  ·  Gaia Collaboration (2026). Gaia Data Release 4.",
  ];
  s.addText(refs.map((r, i) => ({ text: r, options: { breakLine: i < refs.length - 1, paraSpaceAfter: 9 } })), { x: M, y: 1.55, w: CW, h: 4.8, fontFace: FONT, fontSize: 13, color: "3C3B38", valign: "top", margin: 0 });
  caption(s, 6.35, "Data: ZTF (public), Gaia DR3 and DR4. Code: github.com/cognitogramma/StarSearch-. Code and analysis developed with AI assistance (Claude, ChatGPT).", { fontSize: 11 });
}

const OUT = path.join(__dirname, "StarSearch_talk_detailed.pptx");
pres.writeFile({ fileName: OUT }).then(() => console.log("wrote", OUT, "with", pres.slides.length, "slides"));
