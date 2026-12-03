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
pres.title = "StarSearch: finding variable stars with Metropolis–Hastings";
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
const RJ = R;
const SIM = fs.readFileSync(path.join(ROOT, "data/regime_II.csv"), "utf8").trim().split("\n").slice(1).map((l) => l.split(",").map(Number));

// ---------------- scheme helpers (see slides/STYLE.md) ----------------
// The bold sentence under the title that answers the slide's question.
function lead(s, text, h, size) {
  label(s, M, 1.52, 12.05, h || 0.8, text, { fontSize: size || 22, bold: true });
}
// Term and definition rows: blue bold term on the left, plain sentence on the right.
function terms(s, y0, rows, opts) {
  const o = Object.assign({ gap: 1.04, tw: 2.95, x: M, right: 12.4, size: 18, tsize: 19 }, opts || {});
  rows.forEach(([term, definition], i) => {
    const y = y0 + o.gap * i;
    label(s, o.x, y, o.tw, 0.65, term, { fontSize: o.tsize, bold: true, color: C.accent2 });
    label(s, o.x + o.tw, y, o.right - o.x - o.tw, o.gap - 0.08, definition, { fontSize: o.size });
  });
}
// A big number with a readable label (label 16 pt, never below 15 pt).
function bigstat(s, x, y, w, big, small, color) {
  s.addText(big, { x, y, w, h: 0.8, fontFace: "Cambria", fontSize: 38, bold: true, color: color || C.text2, margin: 0, isTextBox: true, objectName: "stat value" });
  s.addText(small, { x, y: y + 0.82, w, h: 0.75, fontSize: 16, color: C.accent5, margin: 0, valign: "top", isTextBox: true, objectName: "stat label" });
}
function caption(s, y, text, h) {
  label(s, M, y, 12.05, h || 0.5, text, { fontSize: 15, color: C.accent5 });
}
function table(s, rows, opts) {
  s.addTable(rows.map((r, i) => r.map((c, j) => ({ text: c, options: i === 0 ? { bold: true, color: "FFFFFF", fill: { color: HEX.navy } } : (j === 0 ? { bold: true, color: HEX.blue } : {}) }))),
    Object.assign({ x: M, w: 12.05, fontSize: 16, color: HEX.ink, border: { type: "solid", color: HEX.grid, pt: 1 }, valign: "middle" }, opts));
}
function gif(s, file, x, y, w, alt) {
  const b = fs.readFileSync(FIG(file)); const asp = b.readUInt16LE(6) / b.readUInt16LE(8);   // GIF header: little-endian width, height
  s.addImage({ path: FIG(file), x, y, w, h: w / asp, altText: alt, objectName: file });
}

// ============================ 1. Title ============================
section("Intro");
{
  const s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: curSection });
  s.addText("StarSearch: finding variable stars with Metropolis–Hastings", { placeholder: "title" });
  s.addText("Stochastic Processes final project", { placeholder: "body" });
  s.addNotes("One sentence: I used a Markov chain, Metropolis–Hastings, to measure how stars blink, how sure we can be, and to search 1.7 million stars for new variable stars.");
}

// ============================ 2. Question ============================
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
  stat(s, 10.3, 3.6, 2.4, "38", "candidate new variable stars", C.accent3);
}


// The course writes the target as p(x) = C·φ(x). Map each symbol onto the star problem.
{
  const s = content("How does my project fit the course notes?", "Course framing",
    "The course notes say Metropolis–Hastings can sample any distribution written as p of x equals C times phi of x, as long as I can compute phi and simulate a random step. I never need C. In the polymer example, phi is e to the minus beta times the energy, and C is one over the partition function, which is infeasible to compute. My project has the same structure. One sample x is one frequency of the star. Phi is the prior times the likelihood of the measurements at that frequency, which I can compute for any frequency. C is one over the evidence, the integral of phi over all frequencies, which I never compute.\n\nSource: Sampling.pdf (course notes, polymer example) and log_posterior in stellar_mh.py.");
  lead(s, "The course samples p(x) = C·φ(x) when φ can be computed but C cannot. My star problem has the same structure.", 0.95);
  terms(s, 2.72, [
    ["One sample x", "One frequency f of the star, in cycles per day. (Polymer: one shape of the chain.)"],
    ["φ(x), computable", "Prior × likelihood of the 40 measurements at frequency f. (Polymer: exp(−β · energy).)"],
    ["C, not computable", "One over the evidence: the integral of φ over every frequency. (Polymer: one over the partition function.)"],
  ]);
  eq(s, M, 5.91, 12.05, 0.68, "p(f | D)  =  C · prior(f) · likelihood(D | f)        C is never needed", 18);
}

// ============================ Part 1: the target ============================
section("What am I sampling?");
divider("What am I sampling?", "The sample space, the target, and each modelling choice",
  "Before any Markov chain, I need two things: what one sample is, and which distribution I want samples from.");

// One simulated star, observed on 40 nights. Keep its measurements fixed during MH.
{
  const s = content("What am I sampling?", "One simulated star",
    "Imagine the telescope takes one snapshot on each of 40 nights. Each dot is one brightness measurement. Between those snapshots the star might have completed part of a cycle, or even a whole extra cycle. I keep every dot fixed. What changes from one step of my computer program to the next is my guess for how often this one star repeats. A sample is the frequency I record at the end of one step. If I stay at the same frequency twice, I record it twice.\n\nSource: data/regime_II.csv and the metropolis_hastings function in stellar_mh.py.");
  const observations = fs.readFileSync(path.join(ROOT, "data", "regime_II.csv"), "utf8")
    .trim().split(/\r?\n/).slice(1).map(row => row.split(",").map(Number));
  label(s, M, 1.52, 12.05, 0.7, "One sample is one possible frequency for this star. Frequency counts brightness cycles per day.", { fontSize: 21 });
  label(s, M, 2.52, 6.4, 0.5, "The same 40 measurements at every step", { fontSize: 17, bold: true });
  s.addChart(pres.ChartType.scatter, [
    { name: "Time (days)", values: observations.map(row => row[0]) },
    { name: "Brightness", values: observations.map(row => row[1]) },
  ], { x: M, y: 3.10, w: 6.2, h: 2.92, showLegend: false, chartColors: [HEX.blue],
    lineSize: 0, lineDataSymbol: "circle", lineDataSymbolSize: 4,
    catAxisMinVal: 0, catAxisMaxVal: 90, catAxisMajorUnit: 30,
    valAxisMinVal: 8, valAxisMaxVal: 12, valAxisMajorUnit: 1,
    showCatName: false, showCatAxisTitle: true, catAxisTitle: "Time (days)",
    showValAxisTitle: true, valAxisTitle: "Brightness (simulation units)",
    catAxisTitleFontSize: 12, valAxisTitleFontSize: 12, valAxisLabelFontSize: 12, catAxisLabelFontSize: 12,
    valGridLine: { color: HEX.grid, size: 0.5 }, catGridLine: { style: "none" }
  });
  label(s, 7.15, 2.52, 5.45, 0.5, "Two possible readings of those dots", { fontSize: 17, bold: true });
  label(s, 7.15, 3.24, 5.45, 0.55, "0.37 cycles per day", { fontSize: 25, bold: true, color: C.accent2 });
  label(s, 7.15, 3.87, 5.45, 0.48, "One cycle about every 2.70 days", { fontSize: 18 });
  label(s, 7.15, 4.65, 5.45, 0.55, "0.63 cycles per day", { fontSize: 25, bold: true, color: C.accent2 });
  label(s, 7.15, 5.28, 5.45, 0.48, "One cycle about every 1.59 days", { fontSize: 18 });
}

{
  const s = content("What is my target distribution?", "The same simulated star",
    "Here, posterior means after seeing the measurements. Before seeing them, I give equal weight to equal-width frequency ranges inside my search limits. Then I ask how well a repeating wave at each frequency could explain the observed brightness. I allow the wave to be taller or shorter, to start at another point in its cycle, and to have a different average brightness. I combine these possibilities so that only frequency remains. This is why the full name is the marginal posterior distribution of frequency. The vertical bar means given: p of f given D.\n\nSource: log_posterior in stellar_mh.py and the simulated frequency limits in experiments.py.");
  label(s, M, 1.55, 12, 0.80, "I want the probability of each possible frequency range, given this star’s brightness measurements.", { fontSize: 22, bold: true });
  const rows = [
    ["Before observing", "My prior gives equal weight to equal-width ranges from 0.02 to 1.5 cycles per day."],
    ["Using the data", "At each frequency I compare repeating waves with the dots, allowing for noise and uncertainty in the wave’s shape."],
    ["After observing", "The posterior tells me how much probability to assign to each frequency range."]
  ];
  rows.forEach(([term, definition], i) => {
    const y = 2.72 + 1.04 * i;
    label(s, M, y, 2.95, 0.65, term, { fontSize: 19, bold: true, color: C.accent2 });
    label(s, 3.55, y, 8.85, 0.93, definition, { fontSize: 18 });
  });
  eq(s, M, 5.91, 12.05, 0.68, "Marginal posterior   p(f | D)   =   distribution of frequency f given the observed data D", 18);
}


// Choice 1. The model that turns a trial frequency into a score.
{
  const s = content("What model scores each frequency?", "Modelling choice 1",
    "To score a frequency I need a model of what the measurements would look like at that frequency. I chose the simplest one that captures a repeating signal: sine and cosine waves at the trial frequency and its multiples, plus an average brightness, plus Gaussian noise that uses each measurement's error bar. For the simulated star one wave is enough. For real stars I use three, because an eclipse is a narrow dip, not a smooth sine wave. Survey error bars are usually too small, so I multiply them by a noise scale chosen so the best fit has reduced chi-square equal to one. Each ZTF field and camera chip also gets its own brightness offset.\n\nSource: log_posterior in stellar_mh.py (simulated star) and LightCurve in starsearch/model.py (real stars).");
  lead(s, "At each trial frequency I fit a repeating wave plus noise to the measurements.", 0.7);
  eq(s, M, 2.35, 12.05, 0.8, "y_{i} = c + Σ_{k=1..K} [ a_{k} sin(2πk f t_{i}) + b_{k} cos(2πk f t_{i}) ] + noise_{i}", 18);
  terms(s, 3.45, [
    ["Number of waves K", "K = 1 for the simulated star. K = 3 for real stars, so the curve can take the shape of an eclipse."],
    ["Noise", "Each point uses its own error bar, scaled up by s so the best fit has reduced χ² = 1."],
    ["Camera offsets", "ZTF fields and chips differ slightly in calibration, so each one gets its own average brightness c."],
  ]);
}

// Choice 2. Integrate out everything except frequency.
{
  const s = content("Why does my chain only move along frequency?", "Modelling choice 2",
    "The model has many other numbers: the wave heights, the average brightness, and on real data one offset per camera chip. I only care about frequency. These numbers enter the model linearly, and I give them Gaussian or flat priors, so I can integrate them out exactly with a Gaussian integral. That leaves a formula for phi of f alone. This is the most important design choice for the sampler: the chain moves along one axis instead of up to a hundred. It also means I can calculate the exact posterior on a fine grid for the simulated star and use it to check the chain.\n\nSource: log_posterior in stellar_mh.py and LightCurve.log_post in starsearch/model.py.");
  lead(s, "I integrate out the wave heights and offsets exactly, so only frequency remains.", 0.7);
  terms(s, 2.45, [
    ["Why it is exact", "These numbers enter the model linearly, so with Gaussian or flat priors the integral has a closed form."],
    ["What it gives", "The chain moves along one axis, f, instead of 3 to more than 100 dimensions."],
    ["A check for free", "In one dimension I can calculate the exact posterior on a fine grid and compare the chain with it."],
  ]);
  eq(s, M, 5.75, 12.05, 0.85, "log φ(f)  =  −½ yᵀWy  +  ½ rᵀA⁻¹r  −  ½ log det A", 20);
}

// Choice 3. The prior and the frequency range.
{
  const s = content("Which frequencies do I allow, and with what prior?", "Modelling choice 3",
    "My prior gives equal weight to equal-width frequency ranges, not period ranges. Every peak in the posterior is about one over the time span wide in frequency, so frequency is the natural scale, and periodograms make the same assumption. For the simulated star I search from 0.02 to 1.5 cycles per day, which is periods from 0.67 to 50 days. For real stars I search from two cycles over the whole time span up to 10 cycles per day, which is a period of 2.4 hours. A longer time span makes every peak narrower: the answer gets more precise, and the sampler's job gets harder.\n\nSource: the simulated frequency limits in experiments.py and the frequency limits in LightCurve in starsearch/model.py.");
  lead(s, "Equal prior weight per frequency range, over a range that covers 2.4 hours to years.", 0.7);
  terms(s, 2.45, [
    ["Prior", "Uniform in frequency, not period. Every peak is about 1/T wide in frequency, where T is the time span."],
    ["Simulated star", "0.02 to 1.5 cycles per day: periods from 0.67 to 50 days."],
    ["Real stars", "2/T up to 10 cycles per day: periods from 2.4 hours to years."],
  ]);
  eq(s, M, 5.75, 12.05, 0.85, "peak width ≈ 1/T:    T = 90 days → 0.011 c/d        T = 2,750 days → 0.0004 c/d", 18);
}

// ============================ 4. Landscape ============================
{
  const s = content("What does the posterior look like for a real star?", "The posterior",
    "Each point on the left represents a possible frequency for this star. Taller peaks mark frequencies that better explain the measurements. The right panel zooms in on the tallest peak. The bars count how often the chain visited small frequency ranges within that peak. Their shape agrees with the smooth curve calculated directly from the model.");
  img(s, "landscape.png", M, 1.55, 12.1, aspectOf("landscape.png"), "Posterior over frequency for a real star with a zoom on the top peak");
  label(s, M, 5.75, 12.1, 0.9, `Real star AKDH J184333.95−010809.1: ${k(L.n_local_maxima)} local peaks, one winner. Near the tallest peak, the sampled frequencies (blue) follow the directly calculated density (black).`, { fontSize: 15, color: C.accent5 });
}


// Grid search vs MH on the same real star, with the timings measured in talk_figures.py.
{
  const s = content("Why not take the tallest peak, or check every frequency?", "Why not something simpler?",
    `I compared three ways of finding the period of the same real star. Taking the tallest periodogram peak is fast, but it gives one guess with no measure of how sure I am, and alias peaks are often nearly as tall. Scoring every frequency on a grid is exact in principle, but the peaks are so narrow that a grid of ${k(L.grid_points)} points took ${L.grid_seconds} seconds and still missed the shape of the tallest peak. Metropolis–Hastings spent about ${k(L.mh_evaluations)} evaluations, in ${L.mh_seconds} seconds, mostly near the likely frequencies. Over eleven thousand stars that is the difference between weeks and hours.\n\nSource: results/talk_landscape.json, written by scripts/talk_figures.py.`);
  lead(s, "Metropolis–Hastings spends its effort where the probability is, and still tells me how sure to be.", 0.95);
  const cols = [
    ["Tallest periodogram peak", "Fast", "One guess and no “how sure”. Alias peaks are often nearly as tall.", C.accent5],
    ["Score every frequency", `${k(L.grid_points)} points · ${L.grid_seconds} s`, "Exact in principle, but this grid still missed the shape of the tallest peak.", C.accent5],
    ["Metropolis–Hastings", `${k(L.mh_evaluations)} points · ${L.mh_seconds} s`, "Evaluations go to likely frequencies. Gives probabilities and checks.", C.accent2],
  ];
  cols.forEach(([h, num, txt, col], i) => {
    const x = M + i * 4.1;
    card(s, x, 2.6, 3.85, 3.65);
    label(s, x + 0.25, 2.75, 3.4, 0.5, h, { fontSize: 19, bold: true, color: col });
    label(s, x + 0.25, 3.3, 3.4, 0.6, num, { fontSize: 24, fontFace: "Cambria", bold: true, color: C.text2 });
    label(s, x + 0.25, 4.05, 3.4, 2.1, txt, { fontSize: 17 });
  });
  caption(s, 6.35, "The same real star for all three. Over ≈11,000 stars: weeks for the grid, hours for MH.");
}

// ============================ Part 2: how MH works ============================
section("How does Metropolis–Hastings work?");
divider("How does Metropolis–Hastings work?", "The rule, why it is right, and how to tune it",
  "Now the Markov chain itself: one step, why the rule gives the right distribution, and how big a step to take.");

// ============================ 6. Hiker ============================
{
  const s = content("How does one Metropolis–Hastings step work?", "The simulation",
    "Suppose I am at a frequency that fits fairly well. I propose a different frequency. In this simulation the proposal rule is symmetric: it is equally easy to propose either direction between two allowed frequencies. If the new frequency has a higher posterior density, I accept it. If its density is half as high, I flip a fair coin. On a rejection I stay where I am. Either way I write down my current frequency. This produces a sequence of samples. The ratio works even when I know the density only up to a constant, because the constant cancels.\n\nSource: metropolis_hastings in stellar_mh.py.");
  const steps = [
    ["1", "Start at a frequency f."],
    ["2", "Propose a new frequency f′."],
    ["3", "If its posterior density is higher, move."],
    ["4", "If its density is half as high, move half the time."],
    ["5", "Record the current frequency, even after a rejection."],
  ];
  steps.forEach(([n, t], i) => {
    const y = 1.6 + i * 0.85;
    s.addShape(pres.shapes.OVAL, { x: M, y, w: 0.55, h: 0.55, fill: { color: C.accent2 }, line: { color: C.accent2 }, objectName: "step number" });
    s.addText(n, { x: M, y, w: 0.55, h: 0.55, align: "center", valign: "middle", fontSize: 16, bold: true, color: C.background1, margin: 0 });
    label(s, M + 0.8, y + 0.05, 5.6, 0.6, t, { fontSize: 18, valign: "middle" });
  });
  eq(s, 7.1, 1.6, 5.6, 1.3, "α = min(1, π(f′) / π(f))", 26);
  card(s, 7.1, 3.15, 5.6, 2.95);
  label(s, 7.35, 3.3, 5.1, 2.7, "Here π(f) is the posterior density at the current frequency. α is the chance I accept the proposal. I only need a ratio, so the unknown normalizing constant cancels.", { fontSize: 16 });
}


// Animation of one chain on the simulated star: slow steps, then fast-forward with the running histogram.
{
  const s = content("What does a chain look like while it runs?", "Animation",
    "This is one chain on the simulated star. The first twelve steps are shown one at a time on the tallest peak. Each time, I propose a frequency, compare posterior densities, and either move or stay. Either way I record where I am. Then the animation speeds up: the chain takes thousands of steps, with an occasional long jump, and the bars count where it has been. The bars fill in the directly calculated curve. The panel on the right compares the share of steps near each of the three main peaks with the exact probability of that peak. The share of steps estimates the probability; it gets closer as the run gets longer.\n\nSource: figs/anim_hiker.gif, made by scripts/make_animations.py from data/regime_II.csv.");
  lead(s, "Each recorded step adds one count. Over many steps the counts settle onto the posterior.", 0.7);
  gif(s, "anim_hiker.gif", M, 2.4, 7.0, "Animation: one Metropolis–Hastings chain on the simulated star, with the histogram of recorded steps filling in");
  terms(s, 2.45, [
    ["Higher", "Always move."],
    ["Lower", "Move with probability equal to the density ratio."],
    ["Rejected", "Stay, and record the same frequency again."],
    ["Many steps", "The share near each peak estimates its probability."],
  ], { x: 7.85, tw: 1.75, right: 12.75, gap: 1.02, size: 17, tsize: 17 });
}

// Detailed balance with the "twice as high" example from the step slide.
{
  const s = content("Why does this rule give the right distribution?", "Detailed balance",
    "Imagine many copies of the chain, spread out according to the posterior. Take two frequencies, f and f prime, where f prime has twice the posterior density. Then there are twice as many copies at f prime. Moving from f to f prime is uphill, so every proposal is accepted: 100 copies times the proposal chance q. Moving back is downhill by a factor of two, so half are accepted: 200 copies times q times one half, which is also 100 q. The two flows are equal. When this holds for every pair of frequencies, the overall distribution never changes. That is detailed balance, and it makes the posterior a stationary distribution of the chain.\n\nSource: metropolis_hastings in stellar_mh.py; the course notes, Sampling.pdf.");
  lead(s, "With this rule, probability flows equally in both directions between any two frequencies.", 0.7);
  eq(s, M, 2.35, 12.05, 0.8, "π(f) · q(f′ | f) · α(f → f′)   =   π(f′) · q(f | f′) · α(f′ → f)", 20);
  const bx = (x, lab, sub, col) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 3.5, w: 2.4, h: 1.3, rectRadius: 0.1, fill: { color: col }, line: { color: col }, objectName: "state" });
    s.addText([{ text: lab, options: { fontSize: 22, bold: true, breakLine: true } }, { text: sub, options: { fontSize: 16 } }], { x, y: 3.5, w: 2.4, h: 1.3, align: "center", valign: "middle", color: "FFFFFF", margin: 0 });
  };
  bx(M, "f", "100 copies", HEX.blue); bx(M + 4.9, "f′", "200 copies (2× density)", HEX.navy);
  s.addShape(pres.shapes.RIGHT_ARROW, { x: M + 2.5, y: 3.55, w: 2.3, h: 0.5, fill: { color: C.accent1 }, line: { color: C.accent1 }, objectName: "flow right" });
  s.addShape(pres.shapes.LEFT_ARROW, { x: M + 2.5, y: 4.25, w: 2.3, h: 0.5, fill: { color: C.accent3 }, line: { color: C.accent3 }, objectName: "flow left" });
  label(s, M, 5.05, 7.4, 1.5, "Uphill:  100 × q × 1  =  100q\nDownhill:  200 × q × ½  =  100q", { fontSize: 18 });
  card(s, 8.15, 3.5, 4.5, 2.95);
  label(s, 8.4, 3.65, 4.0, 2.7, "Equal flows for every pair means the distribution never changes. So the posterior is a stationary distribution of the chain.", { fontSize: 18 });
}

// Compare interval probabilities to the time the simulated chains spent there.
{
  const s = content("What does a stationary distribution mean here?", "Checking the sampler",
    "Suppose I draw a starting frequency from the posterior, then take one Metropolis–Hastings step. My new frequency could be different, but it still follows the same posterior distribution. That is stationarity. A real chain starts at a frequency I choose, so I still need to check that it has explored enough. On a fine grid I calculated that about 41 percent of the posterior probability sits in the range around 0.37 cycles per day. Over a long, well-explored run, I would therefore expect about 41 out of every 100 recorded steps in that range, on average. In the saved run, four chains with occasional long jumps spent about 45 percent of their retained steps there. The difference shows that a finite run gives an estimate.\n\nSources: results.json, II_masses.grid and II_masses.mix. The interval is 1/2.7 plus or minus 0.02 cycles per day. The estimate pools 440,000 recorded steps after warm-up across four chains.");
  label(s, M, 1.52, 12.0, 0.95, "If my starting frequency follows the posterior, one more MH step preserves that distribution.", { fontSize: 22, bold: true });
  label(s, M, 2.63, 12.0, 0.60, "For the 40-night simulation, look between 0.35 and 0.39 cycles per day, around the true 2.7-day period.", { fontSize: 18 });
  const target = pct(R.II_masses.grid[0]), measured = pct(R.II_masses.mix[0]);
  stat(s, M, 3.52, 5.6, target, "of the model’s probability lies in this frequency range (fine grid).", C.text2);
  stat(s, 6.9, 3.52, 5.55, measured, "of recorded MH steps fell in the same range after warm-up.", C.accent2);
  label(s, M, 5.65, 12.0, 0.92, "Over a long run, I expect about 41 of every 100 steps in this range if the chain explores the whole distribution.", { fontSize: 19 });
}


// Step-size study on the simulated star: effective samples per 1,000 steps.
{
  const s = content("How big should each small step be?", "Tuning the proposal",
    "The small-step size is the main tuning choice. If the step is too small, almost every proposal is accepted but the chain crawls, so neighbouring samples are nearly the same. If it is too big, most proposals land in a valley and are rejected, so the chain stands still. I measured the effective sample size, the number of independent draws the chain is worth, per thousand steps, on the simulated star. It is highest at a step about 2.4 times the width of the peak, where about 44 percent of proposals are accepted. In the real sampler the step is 2.4 times the median width of the candidate peaks.\n\nSource: results.json, step_study, made by experiments.py.");
  lead(s, "A step about 2.4 times the peak width gave the most independent information per step.", 0.7);
  const st = RJ.step_study;
  s.addChart(pres.charts.BAR, [{ name: "Effective samples per 1,000 steps", labels: st.map((r) => r.mult + "×"), values: st.map((r) => Math.round(r.ess_per_1000)) }],
    { x: M, y: 2.4, w: 7.0, h: 3.9, barDir: "col", chartColors: [HEX.blue], showValue: true, dataLabelFontSize: 12, dataLabelFormatCode: "0",
      showCatAxisTitle: true, catAxisTitle: "Step size ÷ peak width", showValAxisTitle: true, valAxisTitle: "Effective samples per 1,000 steps",
      catAxisTitleFontSize: 12, valAxisTitleFontSize: 12, catAxisLabelFontSize: 12, valAxisLabelFontSize: 12,
      valGridLine: { color: HEX.grid, size: 0.5 }, showLegend: false, objectName: "step size ESS chart" });
  const tbl = [["Step ÷ width", "Accepted", "ESS / 1000"]].concat(st.map((r) => [r.mult + "×", pct(r.acceptance), String(Math.round(r.ess_per_1000))]));
  s.addTable(tbl.map((r, i) => r.map((c) => ({ text: c, options: i === 0 ? { bold: true, color: "FFFFFF", fill: { color: HEX.navy } } : (r[0] === "2.4×" ? { bold: true, fill: { color: "FDEBD0" } } : {}) }))),
    { x: 7.95, y: 2.45, w: 4.7, colW: [1.6, 1.4, 1.7], fontSize: 15, color: HEX.ink, border: { type: "solid", color: HEX.grid, pt: 1 }, rowH: 0.4, align: "center", objectName: "step size table" });
  caption(s, 6.35, "Too small: accepted but crawling. Too big: mostly rejected. Best near 2.4× the peak width, with about 44% accepted.");
}

// ============================ Part 3: when MH fails ============================
section("When does Metropolis–Hastings fail?");
divider("When does Metropolis–Hastings fail?", "A chain can be correct and still too slow",
  "This is my research question: when does the chain fail to explore the whole distribution?");

// ============================ 7. Stuck ============================
{
  const s = content("Why does the chain get stuck near one frequency?", "When MH fails",
    "Left: four chains with only small steps, on a simulated star whose true frequency is the dashed line. Each chain gets trapped on whichever peak it started near, for tens of thousands of steps. They disagree, which is exactly what R-hat detects. Every chain is still a valid MH chain: the posterior is still its stationary distribution. But stationary is not converged: it would take far too long to get there. Writing the chain out as a matrix and computing its second eigenvalue gives the relaxation time: about 350,000 steps for the plain walk, about 1,000 with occasional long jumps. Right: with 5% long jumps the chains mix and agree.");
  img(s, "regII_traces.png", M, 1.5, 8.3, aspectOf("regII_traces.png"), "Trace plots: random walk stuck vs random walk with jumps mixing");
  stat(s, 9.3, 1.7, 3.4, "≈350,000", "steps to forget the start: small steps only");
  stat(s, 9.3, 3.4, 3.4, "≈1,000", "steps with 5% long jumps (second eigenvalue of the chain)", C.accent2);
  label(s, 9.3, 5.1, 3.4, 1.3, "Stationary ≠ converged: a correct chain can still be useless if it can't cross the valleys.", { fontSize: 14, color: C.accent5 });
}


// Animation: four chains, small steps only (left) vs 5% long jumps (right).
{
  const s = content("What does getting stuck look like while it happens?", "Animation",
    "Four chains start at different frequencies on the 40-night simulated star. On the left they only take small steps. Each chain climbs onto the nearest peak and stays there, because reaching another peak means proposing a frequency in a valley where the posterior density is almost zero, and those proposals are almost always rejected. R-hat compares the chains; values near one mean they agree. On the left it stays far above one. On the right, the same chains also make a long jump to a random frequency five percent of the time. They move between peaks, and R-hat falls toward one.\n\nSource: figs/anim_stuck_vs_jumps.gif, made by scripts/make_animations.py.");
  lead(s, "With small steps only, each chain stays on the peak it starts near. Occasional long jumps let them move between peaks.", 0.95);
  gif(s, "anim_stuck_vs_jumps.gif", M, 2.6, 9.0, "Animation: four chains with small steps stay on separate peaks; with 5% long jumps they move between peaks");
  bigstat(s, 9.95, 2.7, 2.75, "≈350,000", "steps to forget the start: small steps only");
  bigstat(s, 9.95, 4.5, 2.75, "≈1,000", "steps with 5% long jumps", C.accent2);
}

// Second eigenvalue of the MH transition matrix and the basins of attraction.
{
  const s = content("How many steps does the chain need to forget its start?", "Measuring convergence",
    "On a fine grid of frequencies, the Metropolis–Hastings chain is a large matrix of transition probabilities, K. The posterior is its fixed point: pi times K equals pi. The distance between the chain's distribution and the posterior shrinks like the second-largest eigenvalue, lambda two, to the power n. So one over one minus lambda two is the number of steps needed to shrink that distance by a factor of e. With small steps only, that is about 350,000 steps. With five percent long jumps, about 1,000. The left panel shows basins of attraction: if the chain only moved uphill, every starting frequency in a shaded region would end at that region's peak. This is the same idea as Levin's thesis on iterated maps: fixed points, how fast iterates approach them, and their basins.\n\nSource: results/basins.json, made by starsearch/basins.py (mh_kernel, spectrum, relaxation_time, basins).");
  lead(s, "The second eigenvalue of the transition matrix gives the number of steps needed to forget the start.", 0.95);
  img(s, "basins.png", M + 0.6, 2.55, 10.85, aspectOf("basins.png"), "Basins of attraction and convergence rates");
  eq(s, M, 6.0, 12.05, 0.7, "π K = π        distance to π  ∝  λ₂ⁿ        steps to forget the start ≈ 1 / (1 − λ₂)", 18);
}

// ============================ Part 4: the fix ============================
section("How do I fix it?");
divider("How do I fix it without biasing the answer?", "Long jumps aimed at likely frequencies, plus the Hastings correction",
  "Uniform jumps fix the simulated star. On real stars the peaks are about a thousand times narrower, so a uniform jump almost never lands on one. So I aim the jumps at likely frequencies, and then I have to correct for that.");

// Choice 5a. The jump rule g compared with the posterior on the simulated star.
{
  const s = content("Where should the long jumps land on a real star?", "Sampler choice 5",
    "On real stars a uniform jump almost never lands on a peak, because each peak is a few millionths of a cycle per day wide. So I built a jump rule, g, that proposes likely frequencies more often. The picture compares g with the posterior. Notice that g proposes the peak near 0.63 much more often than the posterior deserves. That imbalance is fine as long as I correct for it, which is the next slide but one.\n\nSource: figs/proposal_g.png, made by scripts/proposal_figure.py using Proposal in starsearch/sampler.py.");
  lead(s, "I aim long jumps at likely frequencies, so the jump rule g is not shaped like the posterior.", 0.7);
  img(s, "proposal_g.png", M + 1.25, 2.3, 9.55, aspectOf("proposal_g.png"), "Posterior compared with the jump rule g");
  caption(s, 6.5, "g proposes the 0.63 peak far more often than its posterior probability.", 0.4);
}

// Choice 5b. How the jump rule is built (expand_candidates, refine, Proposal in sampler.py).
{
  const s = content("How is the jump rule built?", "Sampler choice 5",
    "Thirty percent of moves are long jumps drawn from g. I start from the six tallest periodogram peaks. For each I add half and double the frequency, because an eclipsing binary often shows half its true period, and the daily aliases at plus and minus one and two cycles per day, because a ground telescope only observes at night. A small exact grid around each candidate gives its width and height. Then g is a mixture of bumps at those places, a bit wider than the peaks, with weights flattened so small peaks still get visited. Five percent of g is spread evenly over the whole range, so no frequency is ever impossible.\n\nSource: periodogram_peaks, expand_candidates, refine and Proposal in starsearch/sampler.py.");
  lead(s, "30% of moves are long jumps drawn from a mixture of bumps placed at likely frequencies.", 0.7);
  terms(s, 2.45, [
    ["Starting places", "The six tallest periodogram peaks."],
    ["Related places", "Half and double each one (eclipsing binaries), and ±1 and ±2 cycles per day (night-only observing)."],
    ["Bump shape", "Each bump is 1.5 times its peak’s width. Weights are flattened so small peaks still get visited."],
    ["Safety floor", "5% of g is spread evenly, so no frequency is ever impossible."],
  ]);
}

// The Hastings correction for an asymmetric proposal.
{
  const s = content("Why does a lopsided jump rule need a correction?", "Keeping the jumps fair",
    "The jump rule proposes some frequencies much more often than others. With the plain acceptance rule, the chain would visit those favourite frequencies too often and the shares of steps would be wrong. Hastings added one ratio in 1970: g at the current frequency over g at the proposed one. If g proposes frequency B ten times as often as A, then moves into B are accepted ten times less readily and moves into A ten times more readily. The bias cancels and detailed balance holds again. Small steps are symmetric, so they keep the plain rule; only the long jumps get the extra term.\n\nSource: mh_chain in starsearch/sampler.py.");
  lead(s, "One extra ratio, g(f) / g(f′), cancels the jump rule’s favourites.", 0.7);
  eq(s, M, 2.35, 12.05, 0.95, "α = min( 1,  [π(f′) · g(f)]  /  [π(f) · g(f′)] )", 24);
  terms(s, 3.6, [
    ["Without it", "The chain visits the frequencies g favours too often."],
    ["With it", "If g proposes B ten times as often as A, moves into B are accepted ten times less readily."],
    ["In the code", "log α = log π(f′) − log π(f) + log g(f) − log g(f′), for long jumps only."],
  ]);
}

// Live-demo numbers: shares of steps near the two main peaks, with and without the correction.
{
  const s = content("What goes wrong if I leave the correction out?", "From the live demo",
    "These numbers come from the live demo notebook. The exact shares of probability near the two main peaks are 44 and 42 percent. With the Hastings correction, the chains spent 46 and 40 percent of their steps there. Without it, 58 and 35 percent: the chain over-visits the peak the jump rule favours. R-hat is 1.00 in both runs. The chains agree with each other even when they agree on the wrong answer, so agreement alone does not prove correctness.\n\nSource: demo/MH_live_demo.ipynb (SEED = 12, 20,000 steps per chain, 4,000 warm-up).");
  lead(s, "Both runs report R-hat = 1.00, but only the corrected run matches the exact answer.", 0.7);
  table(s, [
    ["", "Exact", "With correction", "Without correction"],
    ["Share near f ≈ 0.37", "44%", "46%", "58%"],
    ["Share near f ≈ 0.63", "42%", "40%", "35%"],
    ["R-hat", "—", "1.00", "1.00"],
  ], { y: 2.5, colW: [3.65, 2.4, 3.0, 3.0], fontSize: 19, rowH: 0.7, align: "center" });
  label(s, M, 5.55, 12.05, 0.9, "Chains that agree can still agree on the wrong answer.", { fontSize: 19 });
}

// Choice 6. Chains, starting points, length and warm-up (analyse in sampler.py).
{
  const s = content("How do I run the chains?", "Sampler choice 6",
    "Every star gets several independent chains: three in the survey, four for the candidates. They start in different places on purpose: one at the best candidate peak, one at a random candidate, and one anywhere in the range. If they still agree at the end, that is evidence none of them is stuck. Each chain runs two to four thousand steps, and I drop the first 20 percent as warm-up because the start is arbitrary. Then I group the pooled samples into peaks, splitting wherever there is a gap wider than one over the time span, and report the top three peaks with the share of samples in each.\n\nSource: analyse and modes_from_samples in starsearch/sampler.py.");
  lead(s, "Several chains from spread-out starts, so a stuck chain shows up as disagreement.", 0.7);
  terms(s, 2.45, [
    ["Number of chains", "Three per star in the survey, four for the candidates."],
    ["Starting points", "The best candidate peak, a random candidate, and anywhere in the range."],
    ["Length and warm-up", "2,000 to 4,000 steps per chain. The first 20% is dropped because the start is arbitrary."],
    ["What I report", "The top three peaks and the share of samples in each, e.g. P = 2.4156 days with share 1.00."],
  ]);
}

// Choice 7. The checks applied to every chain.
{
  const s = content("How do I check the chains?", "Sampler choice 7",
    "I never trust a single chain. Split R-hat compares the spread within each chain, and within each half of a chain, to the spread between them; near one means they agree. Effective sample size says how many independent draws the correlated chain is worth. For every star I also calculate the probability of each candidate peak a second way, by direct numerical integration on the small grids around each peak, and compare it with the chain. On the simulated star I compare with the exact grid answer. On real stars the last check is outside data: known catalogues and Gaia DR4.\n\nSource: split_rhat and effective_sample_size in stellar_mh.py; split_rhat in starsearch/sampler.py; results/survey_summary.json; results/dr4/README.md.");
  lead(s, "I check that the chains agree and that a second calculation gives the same answer.", 0.7);
  terms(s, 2.45, [
    ["Split R-hat", "Do the chains, and both halves of each chain, agree? Survey median 1.003."],
    ["Effective samples", "How many independent draws is the correlated chain worth? I want hundreds or more."],
    ["Second calculation", "Direct integration around each candidate peak must pick the same top peak."],
    ["Outside data", "Exact grid for the simulated star. Known catalogues and Gaia DR4 for real stars."],
  ]);
}

// Summary of every choice, split in two so the text stays large.
{
  const s = content("Which modelling choices did I make, and why?", "Summary 1 of 2",
    "This is the summary of the modelling choices. For each one, the right column says why I chose it.\n\nSource: stellar_mh.py and starsearch/model.py.");
  table(s, [
    ["Choice", "What I chose", "Why"],
    ["Sample space", "Frequency f only", "Everything else is integrated out exactly, so the chain is one-dimensional"],
    ["Model", "1 wave (simulated) or 3 waves (real), plus Gaussian noise", "The simplest model that can draw an eclipse"],
    ["Noise", "Error bars × fitted scale s; an offset per camera chip", "Survey error bars are too small, and chips differ"],
    ["Prior", "Uniform in frequency, 2/T to 10 cycles per day", "Peaks are equally wide in frequency; covers 2.4 hours to years"],
  ], { y: 1.6, colW: [2.3, 4.85, 4.9], fontSize: 17, rowH: [0.6, 1.0, 1.0, 1.0, 1.0] });
}
{
  const s = content("Which sampler choices did I make, and why?", "Summary 2 of 2",
    "This is the summary of the sampler choices. For each one, the right column says why I chose it.\n\nSource: starsearch/sampler.py and results.json, step_study.");
  table(s, [
    ["Choice", "What I chose", "Why"],
    ["Small step", "Gaussian, 2.4 × peak width", "The most effective samples per step (about 44% accepted)"],
    ["Long jumps", "30% of moves, aimed at likely frequencies, plus a 5% even floor", "Peaks are too narrow for small steps to cross"],
    ["Correction", "Hastings ratio g(f) / g(f′)", "The jump rule is lopsided; this keeps the target exact"],
    ["Chains", "3–4 chains, spread-out starts, 20% warm-up", "Disagreement exposes stuck chains"],
    ["Checks", "R-hat, effective samples, direct integration, Gaia", "A correct chain can still be stuck"],
  ], { y: 1.6, colW: [2.3, 4.85, 4.9], fontSize: 17, rowH: [0.6, 0.9, 0.9, 0.9, 0.9, 0.9] });
}

// ============================ Live demo ============================
divider("Can you watch it work on a synthetic star?", "Live demo: demo/MH_live_demo.ipynb",
  "I switch to the notebook and run Kernel, Restart and Run All; it takes under a minute. I walk through: the synthetic star; the exact posterior with two nearly equal peaks near 0.37 and 0.63; small steps only, with R-hat near 10; five percent uniform jumps, with R-hat about 1.2; aimed jumps with the Hastings correction, with R-hat 1.00 and peak shares close to the exact answer; the same jumps without the correction; the step-size table; and the live animation. If there is time, I change the seed or the number of nights and run it again.\n\nSource: demo/MH_live_demo.ipynb and demo/README.md.");

// ============================ Part 5: real stars ============================
section("Does it work on real stars?");
divider("Does it work on real stars?", "Validation, the search, and Gaia DR4", "Now the same sampler on real survey data.");

// Validation on stars with catalogued periods (survey_summary.json).
{
  const s = content("Does it recover periods we already know?", "Validation on 60,000 known stars",
    "I ran the sampler on about 60,000 stars that already have catalogued periods. It recovered 93.8 percent of the pulsating stars' periods, and the chains agreed, with a median R-hat of 1.003. But the probabilities are overconfident: when the posterior says 97 percent, it is right about 88 percent of the time. That is not the sampler's fault, because the sampler reports the posterior faithfully. It is the model: a smooth three-wave curve with Gaussian noise is too simple for real stars.\n\nSource: results/survey_summary.json and figs/survey_calibration.png.");
  lead(s, "The chains agree and find the right period, but the model is overconfident.", 0.7);
  bigstat(s, M, 2.5, 3.2, "93.8%", "of pulsating-star periods recovered");
  bigstat(s, 3.95, 2.5, 3.2, "1.003", "median R-hat: the chains agree");
  bigstat(s, M, 4.3, 6.4, "97% → 88%", "stated probability vs how often it was right", C.accent3);
  img(s, "survey_calibration.png", 7.75, 2.35, 4.9, aspectOf("survey_calibration.png"), "Calibration: posterior probability against fraction correct");
}

// The search funnel.
{
  const s = content("How did 1.7 million stars become 38?", "The search",
    "Step one is a fast screen: a Lomb–Scargle periodogram keeps only stars with a strong repeating signal, about eleven thousand. Step two is Metropolis–Hastings on each one, for the period and how sure I am. Step three removes fake signals from the daily cycle, the Moon, the seasons and nearby stars, and checks that both halves of the data agree. Step four compares the survivors with catalogues of known variable stars. 38 were not in any catalogue I checked.\n\nSource: results/bulk_final_candidates.csv, results/bulk_north_final_candidates.csv and catalogue/AKDH_candidates_v1.csv.");
  const rows = [
    ["1,680,000", "stars searched (ZTF)", "fast periodogram screen", 12.05],
    ["≈11,000", "strong repeating signals", "Metropolis–Hastings: period and how sure", 9.6],
    ["survivors", "real, not fakes", "day, Moon, seasons, neighbours, both halves", 7.2],
    ["38", "not in any catalogue I checked", "24 eclipsing · 14 contact binary or pulsator", 5.4],
  ];
  rows.forEach(([big, sub, how, w], i) => {
    const y = 1.55 + i * 1.28, x = M + (12.05 - w) / 2;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 1.12, rectRadius: 0.08, fill: { color: i === 3 ? C.accent3 : C.text2 }, line: { color: i === 3 ? C.accent3 : C.text2 }, objectName: "funnel stage" });
    s.addText([{ text: big + "  ", options: { fontFace: "Cambria", fontSize: 24, bold: true } }, { text: sub, options: { fontSize: 17 } }],
      { x: x + 0.2, y, w: w - 0.4, h: 0.6, color: C.background1, align: "center", valign: "bottom", margin: 0 });
    s.addText(how, { x: x + 0.2, y: y + 0.62, w: w - 0.4, h: 0.45, fontSize: 15, color: i === 3 ? C.background1 : C.accent1, align: "center", valign: "top", margin: 0 });
  });
}

// Six of the 38, folded at the MH period.
{
  const s = content("What do the 38 candidates look like?", "Results",
    "These are six of the 38, each folded at the period Metropolis–Hastings found. The top row are eclipsing binaries. The bottom right two have shorter, smoother cycles: contact binaries or pulsating stars. The names follow the IAU style: our catalogue acronym AKDH, then J and the star's position.\n\nSource: figs/gallery.png, made by scripts/talk_figures.py; catalogue/AKDH_candidates_v1.csv.");
  img(s, "gallery.png", M + 1.35, 1.45, 9.4, aspectOf("gallery.png"), "Six candidate variable stars folded at their periods");
  caption(s, 6.0, "24 eclipsing binaries · 14 contact binaries or pulsators · named AKDH J<position>", 0.5);
}

// Gaia DR4 comparison (results/dr4).
{
  const s = content("Did Gaia DR4 confirm them?", "Independent confirmation",
    "Gaia Data Release 4 came out on 2 December 2026, after my candidate lists were committed to GitHub on 27 November, 28 November and 1 December. Gaia is a space telescope, so there are no nights, no Moon and no seasons. It flags 36 of the 38 stars as variable. For 17 it publishes an eclipsing-binary period: 7 match mine and 9 are exactly twice mine, which is expected when the two eclipses look alike and the pattern repeats twice per orbit. One disagrees. Because Gaia now catalogues many of them too, the honest claim is: identified independently before Gaia DR4, and confirmed by it.\n\nSource: results/dr4/README.md and results/dr4/dr4_comparison.csv.");
  lead(s, "Gaia, a space telescope, flags 36 of my 38 candidates as variable.", 0.7);
  bigstat(s, M, 2.45, 3.8, "36 / 38", "flagged variable by Gaia DR4", C.accent2);
  bigstat(s, 4.75, 2.45, 3.8, "16 / 17", "eclipsing-binary periods agree with mine");
  bigstat(s, 8.9, 2.45, 3.75, "7 + 9", "the same period · exactly twice mine");
  terms(s, 4.3, [
    ["Timing", "My lists were on GitHub on 27 Nov, 28 Nov and 1 Dec, before DR4 on 2 Dec."],
    ["Not confirmed", "2 stars Gaia calls non-variable; 1 star whose period disagrees."],
  ]);
}

// Honest limits.
{
  const s = content("What can’t I claim?", "Honest limits",
    "I want to be upfront about the limits. The posterior is overconfident. For eclipsing binaries the true orbital period is often twice what the sampler reports, because the model measures the repeating brightness pattern. Gaia DR4 catalogues many of these stars too, so they are independent identifications, not sole discoveries. And they are candidates until a VSX moderator verifies them.\n\nSource: results/survey_summary.json and results/dr4/README.md.");
  lead(s, "The sampler is sound; the model and the discovery claim have limits.", 0.7);
  terms(s, 2.45, [
    ["Overconfident", "A stated 97% was right about 88% of the time."],
    ["Pattern, not orbit", "For eclipsing binaries the orbit is often twice the period the model reports."],
    ["Not sole discoveries", "Gaia DR4 also catalogues many of the 38. I found them independently, before DR4."],
    ["Still candidates", "They stay candidates until a VSX moderator verifies them."],
  ]);
}

// Takeaways.
{
  const s = content("What did Metropolis–Hastings give me?", "Takeaways",
    "Three things to remember. First, Metropolis–Hastings estimates the probability of a frequency range by counting visits to it, without ever computing the normalizing constant. Second, the shape of the posterior decides whether a chain works: narrow peaks separated by deep valleys trap small steps, and aimed jumps with the Hastings correction fix that. Third, check both the chains and the model: chains that agree are not enough if the model is too simple.\n\nSource: the slides above.");
  lead(s, "A probability for each period, from ratios alone, as long as the chain can explore.", 0.7);
  terms(s, 2.45, [
    ["Counting visits", "The share of steps in a frequency range estimates its posterior probability. Only ratios are needed."],
    ["Shape decides", "Narrow peaks and deep valleys trap small steps. Aimed jumps with the Hastings correction fix it."],
    ["Check both", "R-hat says the chains agree. Calibration says whether the model is honest. Mine: chains fine, model overconfident."],
  ], { gap: 1.2 });
}

// Next steps and credits.
{
  const s = content("What comes next?", "Next steps",
    "Next, I will score the blind predictions committed before Gaia DR4, finish the search of the live VSX site, and submit the candidates. The acknowledgement about AI assistance is accurate, and I say it as written.\n\nSource: predictions/, catalogue/README.md and results/vsx_submission.");
  lead(s, "Score the blind predictions, submit to VSX, and improve the model.", 0.7);
  terms(s, 2.45, [
    ["Blind predictions", "Score my 3,085 period predictions, committed before Gaia DR4."],
    ["VSX", "Search the live VSX site for the rest, then submit, starting with AKDH J184333.95−010809.1 (P = 4.831 d)."],
    ["Catalogue", "Register the AKDH acronym with the IAU dictionary and archive the catalogue with a DOI."],
    ["Better model", "A better noise model, to fix the overconfidence."],
  ]);
  caption(s, 6.3, "Data: Zwicky Transient Facility (public), Gaia DR3 and DR4. Code: github.com/cognitogramma/StarSearch-. Code and analysis developed with AI assistance (Claude, ChatGPT).", 0.6);
}

const OUT = path.join(__dirname, "StarSearch_talk_detailed.pptx");
pres.writeFile({ fileName: OUT }).then(async () => {
  if (applyTheme) await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
});
