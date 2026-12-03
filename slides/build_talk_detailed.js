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
pres.title = "StarSearch: Metropolis–Hastings for variable stars";
const C = pres.SchemeColor;
const W = 13.333, M = 0.6;
const HEX = { navy: "0E1A2B", amber: "F2A33A", blue: "2A78D6", orange: "EB6834", aqua: "1BAF7A", ink: "1B1B1B", muted: "5C5B57", grid: "E4E3DF", tint: "F2F4F8" };

// ---------------- layouts ----------------
pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.3, w: 11.5, h: 1.6, fontFace: "Cambria", fontSize: 44, bold: true, color: C.background1, valign: "bottom", align: "left" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 4.1, w: 11.5, h: 1.2, fontSize: 20, color: C.accent1, valign: "top" }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "SECTION_DARK",
  background: { color: C.text2 },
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
    { text: { text: "StarSearch · Metropolis–Hastings for variable stars", options: { x: M, y: 6.95, w: 8, h: 0.35, fontSize: 10, color: C.accent5, margin: 0 } } },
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
function eq(s, x, y, w, h, text, size) {
  card(s, x, y, w, h, "equation card");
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
const SJ = (f) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, f))); } catch (e) { return null; } };
const aspectOf = (f) => { const b = fs.readFileSync(FIG(f)); return b.readUInt32BE(16) / b.readUInt32BE(20); };
const k = (n) => Math.round(n).toLocaleString("en-US");
const L = SJ("results/talk_landscape.json");
const RJ = SJ("results.json");
const SIM = fs.readFileSync(path.join(ROOT, "data/regime_II.csv"), "utf8").trim().split("\n").slice(1).map((l) => l.split(",").map(Number));
function gif(s, file, x, y, w, alt) {
  const b = fs.readFileSync(FIG(file)); const asp = b.readUInt16LE(6) / b.readUInt16LE(8);   // GIF header: little-endian width, height
  s.addImage({ path: FIG(file), x, y, w, h: w / asp, altText: alt, objectName: file });
}
function rows3(s, y0, rows, opts) {
  rows.forEach(([h, t], i) => {
    const y = y0 + i * ((opts && opts.gap) || 0.95);
    label(s, M, y, 2.6, 0.8, h, { fontSize: 17, bold: true, color: C.accent2 });
    label(s, M + 2.8, y, 9.3, 0.9, t, { fontSize: 17 });
  });
}
function choice(s, x, y, w, h, title, txt) {
  card(s, x, y, w, h);
  label(s, x + 0.25, y + 0.15, w - 0.5, 0.45, title, { fontSize: 15, bold: true, color: C.accent2 });
  label(s, x + 0.25, y + 0.62, w - 0.5, h - 0.7, txt, { fontSize: 14 });
}

// =====================================================================
section("Intro");
{
  const s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: curSection });
  s.addText("StarSearch: finding variable stars with Metropolis–Hastings", { placeholder: "title" });
  s.addText("Stochastic Processes final project", { placeholder: "body" });
  s.addNotes("One sentence: I used a Markov chain, Metropolis–Hastings, to measure how fast stars blink and how sure I can be, then searched 1.7 million stars with it.");
}
{
  const s = content("Some stars blink. How fast?", "The question",
    "A variable star changes brightness in a repeating cycle. The length of that cycle, the period, is its fingerprint: it tells you what kind of star it is, and for some stars how far away it is. The problem: a telescope gives you snapshots on random nights, not a movie. So the question is: when can a Markov chain recover the period from snapshots, and when does it fail?");
  body(s, M, 1.6, 6.4, 4.6, [
    "Variable stars repeat a brightness cycle: eclipses, pulsations",
    "The period is a fingerprint: what kind of star, how big, how far",
    "We only get snapshots on random nights over 7 years, not a movie",
    { text: "Question: when can a Metropolis–Hastings chain recover the period, and when does it fail to explore?", options: { bold: true } },
  ], 18);
  stat(s, 7.6, 1.7, 2.4, "1.68 M", "stars searched (ZTF survey)");
  stat(s, 10.3, 1.7, 2.4, "~1,000", "snapshots per star");
  stat(s, 7.6, 3.6, 2.4, "7 yr", "of data, 2018–2025");
  stat(s, 10.3, 3.6, 2.4, "36 / 38", "candidates confirmed variable by Gaia DR4", C.accent3);
}
{
  const s = content("The assignment: sample something", "Course framing",
    "The course notes say: Metropolis–Hastings lets us sample any probability distribution p of x equals C times phi of x, as long as we can simulate random steps and compute phi. We never need C. In the polymer example, phi is e to the minus beta times the energy, and C is one over the partition function, which is infeasible to compute. My project is the same structure. x is a star's frequency. phi is prior times likelihood, which I can compute for any frequency. C is one over the evidence, the integral of phi over all frequencies, which I never compute.");
  eq(s, M, 1.6, 12.1, 1.0, "p(x) = C · φ(x)     we can compute φ(x), but not C", 24);
  const rows = [["", "Course example: polymer", "My project: a variable star"],
    ["x (a sample)", "one polymer configuration", "one frequency f of the star (cycles per day)"],
    ["φ(x)", "exp(−βΦ(x)), Φ = spring + joint energy", "prior(f) × likelihood(data | f)"],
    ["C (unknown)", "1/Z, Z = partition function", "1/p(data), the evidence"],
    ["Proposal", "nudge a joint", "nudge f, or jump to a likely f"],
    ["What we learn", "typical shapes", "the period, and how sure we are"]];
  s.addTable(rows.map((r, i) => r.map((c, j) => ({ text: plain(c).replace("^", ""), options: i === 0 ? { bold: true, color: "FFFFFF", fill: { color: HEX.navy } } : (j === 0 ? { bold: true } : {}) }))),
    { x: M, y: 2.9, w: 12.1, colW: [2.4, 4.6, 5.1], fontSize: 15, color: HEX.ink, border: { type: "solid", color: HEX.grid, pt: 1 }, rowH: 0.52, valign: "middle", objectName: "course mapping table" });
}

// =====================================================================
section("The target");
divider("Part 1 · What am I sampling?", "The sample space, the target, and every modelling choice",
  "Before any Markov chain, I need two things: what one sample is, and which distribution I want samples from.");
{
  const s = content("What am I sampling?", "One simulated star",
    "Imagine the telescope takes one snapshot on each of 40 nights. Each dot is one brightness measurement. Between those snapshots the star might have completed part of a cycle, or even a whole extra cycle. I keep every dot fixed. What changes from one step of my computer program to the next is my guess for how often this one star repeats. A sample is the frequency I record at the end of one step. If I stay at the same frequency twice, I record it twice.\n\nSource: data/regime_II.csv and the metropolis_hastings function in stellar_mh.py.");
  label(s, M, 1.5, 12.1, 0.6, "One sample is one possible frequency for this star. Frequency counts brightness cycles per day.", { fontSize: 18 });
  label(s, M, 2.35, 6.5, 0.4, "The same 40 measurements at every step", { fontSize: 14, bold: true });
  s.addChart(pres.charts.SCATTER, [{ name: "t", values: SIM.map((r) => r[0]) }, { name: "brightness", values: SIM.map((r) => r[1]) }],
    { x: M, y: 2.75, w: 6.6, h: 3.6, lineSize: 0, lineDataSymbol: "circle", lineDataSymbolSize: 6, chartColors: ["2A78D6"],
      valAxisMinVal: 8, valAxisMaxVal: 12, catAxisMinVal: 0, catAxisMaxVal: 90, showValAxisTitle: true, valAxisTitle: "Brightness (simulation units)",
      showCatAxisTitle: true, catAxisTitle: "Time (days)", valAxisTitleFontSize: 11, catAxisTitleFontSize: 11, valAxisLabelFontSize: 10, catAxisLabelFontSize: 10,
      valGridLine: { color: "E4E3DF", size: 0.5 }, catGridLine: { style: "none" }, showLegend: false, objectName: "40 measurements" });
  label(s, 7.7, 2.35, 5, 0.4, "Two possible readings of those dots", { fontSize: 14, bold: true });
  label(s, 7.7, 3.0, 5, 0.5, "0.37 cycles per day", { fontSize: 22, color: C.accent2 });
  label(s, 7.7, 3.55, 5, 0.4, "One cycle about every 2.70 days", { fontSize: 15 });
  label(s, 7.7, 4.4, 5, 0.5, "0.63 cycles per day", { fontSize: 22, color: C.accent2 });
  label(s, 7.7, 4.95, 5, 0.4, "One cycle about every 1.59 days", { fontSize: 15 });
}
{
  const s = content("What is my target distribution?", "The same simulated star",
    "Here, posterior means after seeing the measurements. Before seeing them, I give equal weight to equal-width frequency ranges inside my search limits. Then I ask how well a repeating wave at each frequency could explain the observed brightness. I allow the wave to be taller or shorter, to start at another point in its cycle, and to have a different average brightness. I combine these possibilities so that only frequency remains. This is why the full name is the marginal posterior distribution of frequency. The vertical bar means given: p of f given D.\n\nSource: log_posterior in stellar_mh.py and the simulated frequency limits in experiments.py.");
  label(s, M, 1.5, 12.1, 0.8, "I want the probability of each possible frequency range, given this star’s brightness measurements.", { fontSize: 18, bold: true });
  rows3(s, 2.55, [["Before observing", "My prior gives equal weight to equal-width ranges from 0.02 to 1.5 cycles per day."],
    ["Using the data", "At each frequency I compare repeating waves with the dots, allowing for noise and uncertainty in the wave’s shape."],
    ["After observing", "The posterior tells me how much probability to assign to each frequency range."]]);
  eq(s, M, 5.5, 12.1, 0.8, "Marginal posterior   p(f | D)   =   distribution of frequency f given the observed data D", 18);
}
{
  const s = content("Choice 1: the model, a wave plus noise", "Modelling choices",
    "To score a frequency I need a model of what the data would look like at that frequency. I chose the simplest one that captures a repeating signal: a sum of sine and cosine waves at the trial frequency and its multiples, plus an average brightness, plus Gaussian noise using each measurement's error bar. For the simulated star one harmonic is enough. For real stars I use three, because eclipses and pulsations are not pure sine waves: an eclipse is a narrow dip, and three harmonics can make that shape. Real survey error bars are usually too small, so I multiply them by a noise scale chosen so the best fit has reduced chi-square one. And because the ZTF camera has many fields and chips with slightly different calibration, each one gets its own offset.");
  eq(s, M, 1.55, 12.1, 1.0, "y_{i} = c + Σ_{k=1..K} [ a_{k} sin(2πk f t_{i}) + b_{k} cos(2πk f t_{i}) ] + ε_{i},     ε_{i} ~ N(0, (s·σ_{i})^{2})", 20);
  choice(s, M, 2.8, 3.9, 3.3, "Harmonics K", "K = 1 for the simulated star (a pure sine). K = 3 for real stars, so the wave can take the shape of an eclipse or a lopsided pulsation.");
  choice(s, M + 4.1, 2.8, 3.9, 3.3, "Gaussian noise", "Each point uses its own error bar σ_{i}. Real error bars are too small, so they are scaled by s, chosen so the best fit has reduced χ² = 1 (never below 1).");
  choice(s, M + 8.2, 2.8, 3.9, 3.3, "Offsets per camera chip", "Real ZTF data come from different fields and chips with slightly different calibration. Each gets its own zero-point c, also integrated out.");
}
{
  const s = content("Choice 2: integrate out everything except f", "Modelling choices",
    "The model has many parameters: the wave amplitudes, the average brightness, and on real data the camera offsets. I don't care about them; I care about the frequency. Because they enter the model linearly, and I give them Gaussian or flat priors, I can integrate them out exactly with a Gaussian integral. That leaves a formula for phi of f alone. This is the most important design choice for the sampler: it turns a many-dimensional problem into a one-dimensional one, so Metropolis-Hastings only has to move along one axis. It also means I can compute the exact answer on a grid for simulated stars, and use that to grade the chain.");
  eq(s, M, 1.55, 12.1, 1.1, "log φ(f)  =  −½ yᵀWy + ½ rᵀA⁻¹r − ½ log det A      (closed form; a, b, c integrated out)", 21);
  body(s, M, 2.95, 7.3, 3.4, [
    "Amplitudes and offsets enter linearly, so their integral is a Gaussian integral with a closed form",
    "Priors: Gaussian on wave amplitudes (τ = 1 mag) on real stars; flat on the average brightness",
    { text: "Result: the chain moves in 1 dimension, f, instead of 3 to 100+", options: { bold: true } },
    "Bonus: in 1-D I can compute the exact posterior on a grid and use it as an answer key",
  ], 16);
  card(s, 8.3, 2.95, 4.4, 3.2);
  label(s, 8.55, 3.1, 3.9, 2.9, "Why not sample everything?\n\nI could run MH over f, a, b, c and 50 offsets together. But the extra dimensions only add noise: their posterior given f is exactly Gaussian, so I can do that part by hand.", { fontSize: 14 });
}
{
  const s = content("Choice 3: the prior and the search range", "Modelling choices",
    "The prior is uniform in frequency, not in period. Two reasons. First, the posterior peaks all have about the same width in frequency, roughly one over the time span of the data, so frequency is the natural scale. Second, uniform in frequency is what periodograms do, so my results are comparable. The range sets which periods I consider. For the simulated star: 0.02 to 1.5 cycles per day, periods from 0.67 to 50 days. For real stars: from two cycles over the whole time span up to 10 cycles per day, which is a period of 2.4 hours.");
  choice(s, M, 1.6, 5.9, 2.2, "Uniform in frequency, not period", "Every peak is about 1/T wide in frequency (T = time span), so frequency is the natural scale. It also matches what periodograms assume.");
  choice(s, M + 6.2, 1.6, 5.9, 2.2, "Range", "Simulated: 0.02–1.5 cycles/day (0.67–50 days).\nReal stars: 2/T up to 10 cycles/day (2.4 hours to years).");
  eq(s, M, 4.1, 12.1, 1.0, "peak width ≈ 1/T:   T = 90 days → 0.011 c/d      T = 2,750 days → 0.0004 c/d", 20);
  label(s, M, 5.35, 12.1, 0.9, "More data over a longer time makes every peak narrower. That makes the answer more precise, and the sampler's job harder.", { fontSize: 16, color: C.accent5 });
}
{
  const s = content("What does the posterior look like for a real star?", "The posterior",
    "For one real star, this is the score of every possible frequency, given the data. Left: the whole range, on a log scale. There are about forty thousand local peaks: aliases from the daily observing rhythm, half and double periods, noise. Right: zoom into the winning spike. It is only a few millionths of a cycle per day wide. The blue histogram is where the MH chain spent its time; the black curve is the exact answer. They match.");
  img(s, "landscape.png", M, 1.55, 12.1, aspectOf("landscape.png"), "Posterior over frequency for a real star with a zoom on the top peak");
  label(s, M, 5.75, 12.1, 0.9, `Real star AKDH J184333.95−010809.1: ${k(L.n_local_maxima)} local peaks, one winner. Near the tallest peak, the sampled frequencies (blue) follow the directly calculated density (black).`, { fontSize: 15, color: C.accent5 });
}
{
  const s = content("Three ways to find the period", "Why not something simpler?",
    `Option 1: just take the tallest periodogram peak. Fast, but it gives one answer with no 'how sure', and alias peaks are often almost as tall. Option 2: check every period on a fine grid. Exact in principle, but the peaks are so narrow you need hundreds of thousands to millions of points per star. For this star a grid of ${k(L.grid_points)} points took ${L.grid_seconds} seconds and was still too coarse to resolve the peak. Option 3: MH. It spends its evaluations where the probability is: about ${k(L.mh_evaluations)} evaluations, ${L.mh_seconds} seconds.`);
  const cols = [
    ["Tallest periodogram peak", "Fast", "One guess, no “how sure”. Alias peaks are often nearly as tall.", C.accent5],
    ["Score every period on a grid", `${k(L.grid_points)} evaluations · ${L.grid_seconds} s`, "Exact in principle, but the peak is so narrow this grid still missed its shape.", C.accent5],
    ["Metropolis–Hastings", `${k(L.mh_evaluations)} evaluations · ${L.mh_seconds} s`, "Spends effort where the probability is. Gives probabilities and checks.", C.accent2],
  ];
  cols.forEach(([h, num, txt, col], i) => {
    const x = M + i * 4.1;
    card(s, x, 1.65, 3.85, 4.3);
    label(s, x + 0.25, 1.85, 3.4, 0.6, h, { fontSize: 18, bold: true, color: col });
    label(s, x + 0.25, 2.6, 3.4, 0.9, num, { fontSize: 22, fontFace: "Cambria", bold: true, color: C.text2 });
    label(s, x + 0.25, 3.6, 3.4, 2.2, txt, { fontSize: 16 });
  });
  label(s, M, 6.15, 12.1, 0.6, "Per star (the same real star). Over ≈11,000 stars: weeks for the grid, hours for MH.", { fontSize: 15, color: C.accent5 });
}

// =====================================================================
section("How MH works");
divider("Part 2 · How Metropolis–Hastings works", "The intuition, the rule, and why it is right",
  "Now the Markov chain itself.");
{
  const s = content("The intuition: a hiker in fog", "Animation",
    "Picture a hiker on a mountain range in thick fog. They can't see the map. They can only compare the height where they stand with the height of a spot they're thinking of stepping to. If the new spot is higher, they go. If it's lower, they go with probability new height over old height. Then they write down where they are, even if they didn't move. Watch the first twelve steps one at a time on the zoomed-in main peak. Then the animation fast-forwards: the chain takes thousands of steps, with an occasional long jump, and the histogram of where it has been fills in the exact posterior curve. The bar chart on the right compares the share of steps near each of the three main peaks with the exact probability. That is the whole idea: time spent at a frequency estimates its probability.");
  gif(s, "anim_hiker.gif", M, 1.45, 8.3, "Animation: an MH walker on the posterior, with the histogram of recorded steps filling in");
  card(s, 9.15, 1.45, 3.55, 4.95);
  label(s, 9.35, 1.6, 3.2, 4.7, "Watch for\n\n• Uphill: always move\n\n• Downhill: move with probability = height ratio\n\n• Rejected: stay, and record the same f again\n\n• Fast-forward: the histogram matches the curve", { fontSize: 14 });
}
{
  const s = content("How does one Metropolis–Hastings step work?", "The simulation",
    "Suppose I am at a frequency that fits fairly well. I propose a different frequency. In this simulation the proposal rule is symmetric: it is equally easy to propose either direction between two allowed frequencies. If the new frequency has a higher posterior density, I accept it. If its density is half as high, I flip a fair coin. On a rejection I stay where I am. Either way I write down my current frequency. This produces a sequence of samples. The ratio works even when I know the density only up to a constant, because the constant cancels.\n\nSource: metropolis_hastings in stellar_mh.py.");
  const steps = [["1", "Start at a frequency f."], ["2", "Propose a new frequency f′."], ["3", "If its posterior density is higher, move."], ["4", "If its density is half as high, move half the time."], ["5", "Record the current frequency, even after a rejection."]];
  steps.forEach(([n, t], i) => {
    const y = 1.6 + i * 0.85;
    s.addShape(pres.shapes.OVAL, { x: M, y, w: 0.55, h: 0.55, fill: { color: C.accent2 }, line: { color: C.accent2 }, objectName: "step number" });
    s.addText(n, { x: M, y, w: 0.55, h: 0.55, align: "center", valign: "middle", fontSize: 16, bold: true, color: C.background1, margin: 0 });
    label(s, M + 0.8, y + 0.05, 5.6, 0.6, t, { fontSize: 18, valign: "middle" });
  });
  eq(s, 7.1, 1.6, 5.6, 1.3, "α = min(1, π(f′) / π(f))", 26);
  card(s, 7.1, 3.15, 5.6, 2.95);
  label(s, 7.35, 3.3, 5.1, 2.7, "Here π(f) is the posterior density at the current frequency. α is the chance I accept the proposal. I only need a ratio, so the unknown normalizing constant cancels:\n\nπ(f′)/π(f) = C·φ(f′) / C·φ(f) = φ(f′)/φ(f)", { fontSize: 15 });
}
{
  const s = content("Why is that the right rule? Detailed balance", "The proof idea",
    "Why this particular acceptance probability? Think of many hikers spread out according to the posterior. Consider two frequencies, f and f prime, with f prime twice as high. Traffic from f to f prime: the number of hikers at f, times the chance to propose f prime, times the acceptance probability, which is one because it's uphill. Traffic back: twice as many hikers at f prime, times the same proposal chance, times one half, because downhill by a factor two. The flows are equal. When every pair of frequencies has equal flows both ways, the crowd's shape never changes. That's detailed balance, and it implies the posterior is a stationary distribution of the chain. The miracle from the course notes: the stationary distribution is p.");
  eq(s, M, 1.55, 12.1, 1.0, "π(f) · q(f′ | f) · α(f → f′)   =   π(f′) · q(f | f′) · α(f′ → f)", 22);
  // two-state diagram
  const bx = (x, lab, sub, col) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 3.0, w: 2.3, h: 1.4, rectRadius: 0.1, fill: { color: col }, line: { color: col }, objectName: "state" });
    s.addText([{ text: lab, options: { fontSize: 22, bold: true, breakLine: true } }, { text: sub, options: { fontSize: 13 } }], { x, y: 3.0, w: 2.3, h: 1.4, align: "center", valign: "middle", color: "FFFFFF", margin: 0 });
  };
  bx(M + 0.2, "f", "100 hikers", HEX.blue); bx(M + 5.1, "f′ (2× higher)", "200 hikers", HEX.navy);
  s.addShape(pres.shapes.RIGHT_ARROW, { x: M + 2.6, y: 3.05, w: 2.4, h: 0.5, fill: { color: C.accent1 }, line: { color: C.accent1 }, objectName: "flow right" });
  s.addShape(pres.shapes.LEFT_ARROW, { x: M + 2.6, y: 3.85, w: 2.4, h: 0.5, fill: { color: C.accent3 }, line: { color: C.accent3 }, objectName: "flow left" });
  label(s, M + 0.2, 4.6, 7.2, 1.4, "Uphill: 100 × q × 1 = 100q go right.\nDownhill: 200 × q × ½ = 100q go left.\nEqual flows → the crowd's shape never changes.", { fontSize: 15 });
  card(s, 8.2, 2.9, 4.5, 3.3);
  label(s, 8.45, 3.05, 4.0, 3.0, "So π is a stationary distribution: if the frequencies already follow π, one more step keeps them following π.\n\nThe course notes call this the miracle: the stationary distribution is p(x).", { fontSize: 15 });
}
{
  const s = content("What does a stationary distribution mean here?", "Checking the sampler",
    "Suppose I draw a starting frequency from the posterior, then take one Metropolis–Hastings step. My new frequency could be different, but it still follows the same posterior distribution. That is stationarity. A real chain starts at a frequency I choose, so I still need to check that it has explored enough. On a fine grid I calculated that about 41 percent of the posterior probability sits in the range around 0.37 cycles per day. Over a long, well-explored run, I would therefore expect about 41 out of every 100 recorded steps in that range, on average. In the saved run, four chains with occasional long jumps spent about 45 percent of their retained steps there. The difference shows that a finite run gives an estimate.\n\nSources: results.json, II_masses.grid and II_masses.mix. The interval is 1/2.7 plus or minus 0.02 cycles per day. The estimate pools 440,000 recorded steps after warm-up across four chains.");
  label(s, M, 1.5, 12.1, 0.6, "If my starting frequency follows the posterior, one more MH step preserves that distribution.", { fontSize: 18, bold: true });
  label(s, M, 2.3, 12.1, 0.5, "For the 40-night simulation, look between 0.35 and 0.39 cycles per day, around the true 2.7-day period.", { fontSize: 16 });
  stat(s, M, 3.1, 5.5, pct(RJ.II_masses.grid[0]), "of the model’s probability lies in this frequency range (fine grid).");
  stat(s, 6.0, 3.1, 5.5, pct(RJ.II_masses.mix[0]), "of recorded MH steps fell in the same range after warm-up.", C.accent2);
  label(s, M, 5.2, 12.1, 0.8, "Over a long run, I expect about 41 of every 100 steps in this range if the chain explores the whole distribution.", { fontSize: 16 });
}
{
  const s = content("Choice 4: the step size", "Tuning the proposal",
    "The random-walk step is the most important tuning choice. Too small, and almost every proposal is accepted but the chain crawls, so successive samples are nearly identical. Too big, and almost every proposal lands in a valley and is rejected, so the chain sits still. I measured this on the simulated star: the effective sample size, the number of independent draws the chain is worth, per thousand steps. It peaks at a step about 2.4 times the width of the peak, with an acceptance rate of about 44 percent. That matches the classical theory for Gaussian-shaped targets. So in the real sampler the step is 2.4 times the median width of the candidate peaks.");
  const st = RJ.step_study;
  s.addChart(pres.charts.BAR, [{ name: "Effective samples per 1,000 steps", labels: st.map((r) => r.mult + "×"), values: st.map((r) => Math.round(r.ess_per_1000)) }],
    { x: M, y: 1.5, w: 7.3, h: 4.6, barDir: "col", chartColors: ["2A78D6"], showValue: true, dataLabelFontSize: 12, dataLabelFormatCode: "0",
      showTitle: true, title: "Effective samples per 1,000 steps, by step size ÷ peak width", titleFontSize: 14, catAxisLabelFontSize: 12, valAxisLabelFontSize: 11,
      valGridLine: { color: "E4E3DF", size: 0.5 }, showLegend: false, objectName: "step size ESS chart" });
  const tbl = [["step ÷ width", "accepted", "ESS / 1000"]].concat(st.map((r) => [r.mult + "×", pct(r.acceptance), String(Math.round(r.ess_per_1000))]));
  s.addTable(tbl.map((r, i) => r.map((c) => ({ text: c, options: i === 0 ? { bold: true, color: "FFFFFF", fill: { color: HEX.navy } } : (r[0] === "2.4×" ? { bold: true, fill: { color: "FDEBD0" } } : {}) }))),
    { x: 8.2, y: 1.6, w: 4.5, colW: [1.5, 1.4, 1.6], fontSize: 13, color: HEX.ink, border: { type: "solid", color: HEX.grid, pt: 1 }, rowH: 0.42, align: "center", objectName: "step size table" });
  label(s, 8.2, 5.2, 4.5, 1.2, "Too small: accepted but crawling. Too big: rejected. Best: ≈2.4× the peak width (≈44% accepted).", { fontSize: 14, color: C.accent5 });
}

// =====================================================================
section("When MH fails");
divider("Part 3 · When does Metropolis–Hastings fail?", "Stationary is not the same as converged",
  "This is my research question: when does the chain fail to explore?");
{
  const s = content("Why does the chain get stuck near one frequency?", "Animation",
    "Four chains start at different frequencies on the 40-night simulated star. Left: small steps only. Each chain climbs onto the nearest peak and stays there, because to reach another peak it would have to step down into a valley where the posterior is almost zero, and those proposals are almost always rejected. The R-hat statistic compares the chains: values near 1 mean they agree. Left it stays far above 1. Right: the same chains with 5 percent long jumps to a random frequency. Now they hop between peaks and R-hat drops toward 1. Every chain on the left is still a correct MH chain, with the posterior as its stationary distribution. It just takes too long to get there.");
  gif(s, "anim_stuck_vs_jumps.gif", M, 1.5, 9.2, "Animation: four chains with small steps stay stuck; with 5% long jumps they mix");
  stat(s, 10.1, 1.6, 2.6, "≈350,000", "steps to forget the start: small steps only");
  stat(s, 10.1, 3.3, 2.6, "≈1,000", "steps with 5% long jumps", C.accent2);
  label(s, 10.1, 5.0, 2.6, 1.4, "Stationary ≠ converged: a correct chain can be useless if it can't cross the valleys.", { fontSize: 13, color: C.accent5 });
}
{
  const s = content("How long is too long? The second eigenvalue", "Measuring convergence",
    "How do I get the 350,000 number? On a fine grid, the MH chain is a big matrix of transition probabilities, K. The posterior is its fixed point: pi times K equals pi. The distance from the chain's distribution to pi shrinks like lambda two to the power n, where lambda two is the second-largest eigenvalue. So one over one minus lambda two is the number of steps to shrink the distance by a factor of e. For small steps only, lambda two is 0.999997: about 350,000 steps. With 5 percent long jumps it drops to 0.999: about 1,000 steps. The left panel shows basins of attraction: if the chain only went uphill, every starting frequency in a shaded region would end at that peak. This is the idea from Levin's thesis on iterated maps: fixed points, how fast iterates approach them, and their basins.");
  img(s, "basins.png", M, 1.5, 12.1, aspectOf("basins.png"), "Basins of attraction and convergence rates");
  eq(s, M, 5.5, 12.1, 0.85, "π K = π       distance to π  ∝  λ₂ⁿ       relaxation time = 1 / (1 − λ₂)", 20);
}

// =====================================================================
section("The fix");
divider("Part 4 · The fix: smart jumps, kept fair", "The Hastings correction",
  "Uniform jumps fix the simulated star, but on real stars the peaks are a thousand times narrower, so a uniform jump almost never lands on one. So I jump to likely places instead.");
{
  const s = content("Choice 5: a jump machine aimed at likely frequencies", "Our sampler",
    "On real stars a uniform jump almost never lands on a peak, because each peak is a few millionths of a cycle per day wide. So I built a jump machine, g, aimed at likely places. I take the six highest periodogram peaks. For each I add half and double the frequency, because eclipsing binaries often look like half their true period, and the daily aliases plus and minus one and two cycles per day, because ground telescopes only observe at night. I measure each candidate's width and size with a small exact grid, then g is a mixture of Gaussians at those spots, a bit wider than the peaks, with weights flattened so small peaks still get visited, plus 5 percent uniform anywhere so no frequency is ever impossible. Notice in the picture: the jump machine proposes the 0.63 peak much more often than the posterior deserves.");
  img(s, "proposal_g.png", M + 0.65, 1.4, 10.8, aspectOf("proposal_g.png"), "Posterior and the jump machine g");
  label(s, M, 6.2, 12.1, 0.5, "Candidates: 6 periodogram peaks, + half, double, ±1 and ±2 c/d aliases · widths 1.5× peak · weights flattened · 5% uniform floor · 30% of moves are jumps", { fontSize: 12.5, color: C.accent5 });
}
{
  const s = content("The Hastings correction keeps the jumps fair", "Why the extra ratio",
    "The jump machine is not symmetric: it proposes some places much more eagerly than others. If I used the plain rule, the chain would visit those favourite spots too often, and the histogram would be wrong. Hastings fixed this in 1970 with one extra ratio: g at the old spot over g at the new spot. Example: if the machine proposes spot B ten times more often than spot A, then moves into B are accepted ten times less readily, and moves back into A ten times more readily. The bias cancels exactly, and detailed balance holds again. The table is from the live-demo notebook. With the correction, the share of steps near the two main peaks is 46 and 40 percent against the exact 44 and 42. Without it, 58 and 35: wrong. And the scary part: R-hat is 1.00 in both cases. The chains agree with each other on the wrong answer, so agreement alone is not proof of correctness.");
  eq(s, M, 1.55, 12.1, 1.2, "α = min( 1,  [π(f′) · g(f)] / [π(f) · g(f′)] )", 28);
  choice(s, M, 3.0, 3.9, 3.3, "Intuition", "If the machine proposes B ten times as often as A, moves into B are discounted by 10 and moves into A boosted by 10. The over-eager proposals cancel.");
  choice(s, M + 4.1, 3.0, 3.9, 3.3, "In the code", "log α = log π(f′) − log π(f) + log g(f) − log g(f′)\n\nSmall steps stay symmetric, so they use the plain rule. Only jumps get the extra term.");
  const t = [["Demo star", "exact", "with", "without"], ["f ≈ 0.37", "44%", "46%", "58%"], ["f ≈ 0.63", "42%", "40%", "35%"], ["R-hat", "", "1.00", "1.00"]];
  s.addTable(t.map((r, i) => r.map((c, j) => ({ text: c, options: i === 0 ? { bold: true, color: "FFFFFF", fill: { color: HEX.navy } } : (j === 3 && i < 3 ? { color: "D64545", bold: true } : {}) }))),
    { x: M + 8.2, y: 3.0, w: 3.9, colW: [1.2, 0.85, 0.9, 0.95], fontSize: 13, color: HEX.ink, border: { type: "solid", color: HEX.grid, pt: 1 }, rowH: 0.45, align: "center", objectName: "hastings demo table" });
  label(s, M + 8.2, 4.95, 3.9, 1.3, "Without the correction the chains still agree (R-hat 1.00), on the wrong answer.", { fontSize: 13, color: C.accent3 });
}
{
  const s = content("Choice 6: chains, starts, length, warm-up", "Running the sampler",
    "Every star gets several independent chains: three in the survey, four for the candidates and predictions. They start in different places on purpose: one at the best candidate peak, one at a random candidate, one anywhere. If they end up agreeing, that's evidence they found everything. Each chain runs two to four thousand steps; I throw away the first 20 percent as warm-up, because the start is arbitrary. Then I group the pooled samples into peaks, splitting wherever there's a gap wider than one over the time span, and report the top three peaks with the share of samples in each. That share is the posterior probability of that period.");
  choice(s, M, 1.55, 3.9, 2.3, "3–4 chains", "Independent chains with different random seeds, so I can check that they agree.");
  choice(s, M + 4.1, 1.55, 3.9, 2.3, "Spread-out starts", "Best candidate peak · random candidate · anywhere in range.");
  choice(s, M + 8.2, 1.55, 3.9, 2.3, "2,000–4,000 steps", "First 20% dropped as warm-up (the start is arbitrary). 30% jumps, 70% small steps.");
  choice(s, M, 4.05, 5.9, 2.3, "Report peaks, not just a number", "Pooled samples are grouped into peaks (gap > 1/T). I report the top 3 periods and the share of samples in each, e.g. P = 2.4156 d with p = 1.00.");
  choice(s, M + 6.2, 4.05, 5.9, 2.3, "Detect, then vet", "Bayes factor (periodic vs constant brightness) says if there's a signal at all. The posterior then says which period.");
}
{
  const s = content("Choice 7: how I check the chains", "Diagnostics",
    "I never trust a single chain. Three checks. R-hat compares the spread within each chain to the spread between chains; near one means they agree. Effective sample size says how many independent draws the correlated chain is worth. And for every star I compute the probability of each candidate peak a second, independent way, by direct numerical integration over the small grids around each peak, and compare with the chain. On simulated stars I also compare with the exact grid answer. On real stars, the final check is the outside world: catalogues and Gaia.");
  const rows = [["Check", "What it asks", "Pass"], ["Split R-hat", "Do the chains, and the two halves of each chain, agree?", "≈ 1.00 (survey median 1.003)"],
    ["Effective sample size", "How many independent draws is the chain worth?", "Hundreds or more"],
    ["Quadrature cross-check", "Does the chain's peak probability match direct integration around each candidate?", "Same top peak"],
    ["Answer key (simulated only)", "Does the histogram match the exact grid posterior?", "Peak shares within a few %"],
    ["The outside world (real stars)", "Do catalogues and Gaia DR4 agree with the period?", "93.8% recovered; 16 of 17 Gaia periods agree"]];
  s.addTable(rows.map((r, i) => r.map((c) => ({ text: c, options: i === 0 ? { bold: true, color: "FFFFFF", fill: { color: HEX.navy } } : {} }))),
    { x: M, y: 1.6, w: 12.1, colW: [3.0, 5.6, 3.5], fontSize: 15, color: HEX.ink, border: { type: "solid", color: HEX.grid, pt: 1 }, rowH: 0.7, valign: "middle", objectName: "diagnostics table" });
}
{
  const s = content("Every choice, and why", "Summary",
    "This slide is the summary of every design decision. Read down the left column; for each, the right column says why.");
  const rows = [["Choice", "What I chose", "Why"],
    ["Sample space", "Frequency f only", "Everything else integrated out exactly → 1-D chain"],
    ["Model", "1 (simulated) or 3 (real) harmonics + Gaussian noise", "Simplest model that can draw an eclipse"],
    ["Noise", "Error bars × fitted scale s; offset per camera chip", "Survey error bars are too small; chips differ"],
    ["Prior", "Uniform in frequency; 2/T to 10 cycles/day", "Peaks equally wide in f; covers 2.4 h to years"],
    ["Small step", "Gaussian, 2.4 × peak width", "Maximises effective samples (≈44% accepted)"],
    ["Jumps", "30%: mixture at periodogram peaks, ½×, 2×, daily aliases, +5% uniform", "Peaks are too narrow for a random walk to cross"],
    ["Correction", "Hastings ratio g(f)/g(f′)", "Jump machine isn't symmetric; keeps π exact"],
    ["Chains", "3–4 chains, spread-out starts, 20% warm-up", "Disagreement exposes trapped chains"],
    ["Checks", "R-hat, ESS, quadrature, answer key, Gaia", "A correct chain can still be stuck"]];
  s.addTable(rows.map((r, i) => r.map((c, j) => ({ text: c, options: i === 0 ? { bold: true, color: "FFFFFF", fill: { color: HEX.navy } } : (j === 0 ? { bold: true } : {}) }))),
    { x: M, y: 1.5, w: 12.1, colW: [2.0, 5.3, 4.8], fontSize: 13, color: HEX.ink, border: { type: "solid", color: HEX.grid, pt: 1 }, rowH: 0.48, valign: "middle", objectName: "choices table" });
}
{
  const s = divider("Live demo", "Jupyter notebook: demo/MH_live_demo.ipynb",
    "Switch to the notebook. Kernel, Restart and Run All; it takes under a minute. Walk through: the synthetic star; the exact posterior with two nearly equal peaks at 0.37 and 0.63; small steps only, R-hat near 10; five percent uniform jumps, R-hat about 1.2; smart jumps with the Hastings correction, R-hat 1.00 and peak shares matching the exact answer; the step-size table; the live animation. If there's time, change the number of nights or the seed and rerun.");
}

// =====================================================================
section("Real stars");
divider("Part 5 · Real stars", "Validation, search, and Gaia DR4", "Now the same sampler on real data.");
{
  const s = content("Does it work on real stars?", "Validation on 60,000 known stars",
    "We ran the sampler on 60,000 stars that already have catalogued periods. It recovered 93.8 percent of the pulsating stars' periods, and the chains agreed (median R-hat 1.003). But the probabilities are overconfident: when the posterior says 97 percent, it's right about 88 percent of the time. That is not the sampler's fault: the sampler faithfully reports the posterior. It's the model: a smooth three-harmonic wave with Gaussian noise is too simple for real stars.");
  img(s, "survey_calibration.png", 7.5, 1.45, 4.9, aspectOf("survey_calibration.png"), "Calibration: posterior probability vs fraction correct");
  stat(s, M, 1.7, 3.2, "93.8%", "of pulsating-star periods recovered");
  stat(s, 3.9, 1.7, 3.2, "1.003", "median R-hat: chains agree");
  stat(s, M, 3.5, 3.2, "97% → 88%", "stated vs actual: overconfident", C.accent3);
  label(s, M, 5.3, 6.5, 1.2, "The sampler reports the posterior faithfully; the model is too simple. Honest uncertainty needs a better model, not a better chain.", { fontSize: 15, color: C.accent5 });
}
{
  const s = content("From 1.7 million stars to 38", "The pipeline",
    "Step one is a fast screen: a Lomb–Scargle periodogram keeps only strong repeating signals, about eleven thousand stars. Step two is MH on each, for the period and how sure we are. Step three throws out fakes. Step four checks the survivors against the catalogues of known variables. 38 were not in any catalogue we checked.");
  const rows = [
    ["1,680,000", "stars searched (ZTF, Palomar)", "fast periodogram screen", 12.1],
    ["≈11,000", "strong repeating signals", "Metropolis–Hastings: period + how sure", 9.0],
    ["survivors", "real, not fakes", "day, Moon, seasons, neighbours, both halves, by eye", 6.4],
    ["38", "not in any catalogue we checked", "24 eclipsing · 14 contact binary or pulsator", 4.0],
  ];
  rows.forEach(([big, sub, how, w], i) => {
    const y = 1.55 + i * 1.25, x = M + (12.1 - w) / 2;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 1.05, rectRadius: 0.08, fill: { color: i === 3 ? C.accent3 : C.text2 }, line: { color: i === 3 ? C.accent3 : C.text2 }, objectName: "funnel stage" });
    s.addText([{ text: big + "  ", options: { fontFace: "Cambria", fontSize: 24, bold: true } }, { text: sub, options: { fontSize: 15 } }],
      { x: x + 0.2, y, w: w - 0.4, h: 0.6, color: C.background1, align: "center", valign: "bottom", margin: 0 });
    s.addText(how, { x: x + 0.2, y: y + 0.6, w: w - 0.4, h: 0.4, fontSize: 13, color: i === 3 ? C.background1 : C.accent1, align: "center", valign: "top", margin: 0 });
  });
}
{
  const s = content("38 candidate variable stars", "Results",
    "Six of the 38, each folded at the period MH found. Top row: eclipsing binaries. Bottom right two: shorter, smoother cycles, contact binaries or pulsating stars. The names are IAU-style: our catalogue acronym AKDH, then J and the star's position.");
  img(s, "gallery.png", M + 0.9, 1.4, 10.3, aspectOf("gallery.png"), "Six candidate variable stars folded at their periods");
  label(s, M, 6.38, 12.1, 0.4, "24 eclipsing binaries · 14 contact binaries or pulsators · named AKDH J<position>", { fontSize: 14, color: C.accent5, align: "center" });
}
{
  const s = content("Gaia DR4 checked them the next day", "Independent confirmation",
    "Gaia Data Release 4 came out on 2 December 2026, after our candidate lists were committed to GitHub. Gaia is a space telescope: no nights, no Moon, no seasons. It flags 36 of our 38 stars as variable. For 17 it publishes an eclipsing-binary period: 7 match ours exactly and 9 are exactly twice ours, which is expected for eclipsing binaries with two similar eclipses, where the brightness pattern repeats twice per orbit. Only one disagrees. Because Gaia now catalogues many of them too, the right claim is independently identified before Gaia DR4 and confirmed by it.");
  stat(s, M, 1.6, 3.8, "36 / 38", "flagged variable by Gaia DR4", C.accent2);
  stat(s, 4.6, 1.6, 3.8, "16 / 17", "eclipsing-binary periods agree with ours");
  stat(s, 8.6, 1.6, 3.8, "7 + 9", "same period · exactly twice ours (two similar eclipses per orbit)");
  body(s, M, 3.7, 12.1, 2.6, [
    "Gaia is a space telescope: none of our ground-based fakes (day, Moon, seasons) can apply",
    "Our lists were committed to GitHub on 27 Nov, 28 Nov and 1 Dec, before DR4 (2 Dec)",
    "Honest claim: independently identified before Gaia DR4, and confirmed by it",
    "3 stars stay unconfirmed: 2 Gaia calls non-variable, 1 period disagrees",
  ], 17);
}
{
  const s = content("What we can and can't claim", "Honest limits",
    "Be upfront. The posterior is overconfident. For eclipsing binaries the true orbital period is often twice what the sampler reports, because it measures the repeating brightness pattern. Gaia DR4 catalogues many of these stars too, so they're independent identifications, not sole discoveries. And they're candidates until a VSX moderator verifies them.");
  body(s, M, 1.6, 12.1, 4.8, [
    "Probabilities are overconfident: a stated 97% was right ≈88% of the time",
    "The model measures the repeating pattern: for eclipsing binaries the orbit is often 2× that",
    "Gaia DR4 also catalogues many of the 38: we identified them independently, before DR4 was released",
    "They are candidates until a VSX moderator verifies them",
  ], 19);
}
{
  const s = content("What Metropolis–Hastings bought us", "Takeaways",
    "Three things to remember. One: MH estimates the probability of a frequency range by counting visits to it, without ever computing the normalizing constant. Two: the posterior's shape decides whether a chain works. Needle-thin peaks separated by deep valleys trap a plain random walk; smart jumps with the Hastings correction fix it. Three: check your chains and your model. Chains that agree aren't enough if the model is too simple.");
  const items = [
    ["From a guess to a probability", "The share of steps in a frequency range estimates its posterior probability. Only ratios are needed."],
    ["Shape decides success", "Needle peaks + deep valleys trap a random walk. Smart jumps + Hastings correction fix it (350× faster)."],
    ["Check chains and model", "R-hat tells you chains agree; calibration tells you the model is honest. Ours: chains fine, model overconfident."],
  ];
  items.forEach(([h, t], i) => {
    const x = M + i * 4.1;
    card(s, x, 1.7, 3.85, 4.2);
    label(s, x + 0.25, 1.95, 3.4, 0.9, h, { fontSize: 20, bold: true, fontFace: "Cambria", color: C.text2 });
    label(s, x + 0.25, 3.0, 3.4, 2.7, t, { fontSize: 16 });
  });
}
{
  const s = content("Next steps", "",
    "Next: score the blind predictions committed before Gaia DR4, finish the live VSX search, and submit to VSX. The acknowledgement line about AI assistance is accurate: say it as written.");
  body(s, M, 1.6, 12.1, 3.6, [
    "Score our 3,085 blind period predictions, committed before Gaia DR4",
    "Search the live VSX site for the remaining candidates, then submit, starting with AKDH J184333.95−010809.1 (P = 4.831 d)",
    "Register the AKDH acronym with the IAU dictionary; archive the catalogue with a DOI",
    "A better noise model, to fix the overconfidence",
  ], 19);
  label(s, M, 5.6, 12.1, 1.0, "Data: Zwicky Transient Facility (public), Gaia DR3 and DR4. Code: github.com/cognitogramma/StarSearch-. Code and analysis developed with AI assistance (Claude, ChatGPT).", { fontSize: 13, color: C.accent5 });
}

const OUT = path.join(__dirname, "StarSearch_talk_detailed.pptx");
pres.writeFile({ fileName: OUT }).then(async () => {
  if (applyTheme) await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
});
