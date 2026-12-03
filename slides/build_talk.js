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

// ============================ 3. Section: Why MH ============================
section("Why Metropolis–Hastings");
divider("Why Metropolis–Hastings?", "The intuition first, then the maths",
  "This section is the heart of the talk: the problem has a shape that makes simple methods fail, and MH is the tool built for that shape.");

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

// ============================ 4. Landscape ============================
{
  const s = content("What does the posterior look like for a real star?", "The posterior",
    "Each point on the left represents a possible frequency for this star. Taller peaks mark frequencies that better explain the measurements. The right panel zooms in on the tallest peak. The bars count how often the chain visited small frequency ranges within that peak. Their shape agrees with the smooth curve calculated directly from the model.");
  img(s, "landscape.png", M, 1.55, 12.1, aspectOf("landscape.png"), "Posterior over frequency for a real star with a zoom on the top peak");
  label(s, M, 5.75, 12.1, 0.9, `Real star AKDH J184333.95−010809.1: ${k(L.n_local_maxima)} local peaks, one winner. Near the tallest peak, the sampled frequencies (blue) follow the directly calculated density (black).`, { fontSize: 15, color: C.accent5 });
}

// ============================ 5. Three options ============================
{
  const s = content("Three ways to find the period", "Why not something simpler?",
    `Option 1: just take the tallest periodogram peak. Fast, but it gives one answer with no 'how sure', and alias peaks are often almost as tall. Option 2: check every period on a fine grid. That is exact in principle, but the peaks are so narrow that you need hundreds of thousands to millions of points per star. For this star a grid of ${k(L.grid_points)} points took ${L.grid_seconds} seconds and was still too coarse to resolve the peak. Option 3: MH. It spends its evaluations where the probability is. About ${k(L.mh_evaluations)} evaluations, ${L.mh_seconds} seconds, and it gives probabilities and diagnostics. Times eleven thousand stars, that is the difference between weeks and hours.`);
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

// ============================ 7. Stuck ============================
{
  const s = content("Why does the chain get stuck near one frequency?", "When MH fails",
    "Left: four chains with only small steps, on a simulated star whose true frequency is the dashed line. Each chain gets trapped on whichever peak it started near, for tens of thousands of steps. They disagree, which is exactly what R-hat detects. Every chain is still a valid MH chain: the posterior is still its stationary distribution. But stationary is not converged: it would take far too long to get there. Writing the chain out as a matrix and computing its second eigenvalue gives the relaxation time: about 350,000 steps for the plain walk, about 1,000 with occasional long jumps. Right: with 5% long jumps the chains mix and agree.");
  img(s, "regII_traces.png", M, 1.5, 8.3, aspectOf("regII_traces.png"), "Trace plots: random walk stuck vs random walk with jumps mixing");
  stat(s, 9.3, 1.7, 3.4, "≈350,000", "steps to forget the start: small steps only");
  stat(s, 9.3, 3.4, 3.4, "≈1,000", "steps with 5% long jumps (second eigenvalue of the chain)", C.accent2);
  label(s, 9.3, 5.1, 3.4, 1.3, "Stationary ≠ converged: a correct chain can still be useless if it can't cross the valleys.", { fontSize: 14, color: C.accent5 });
}

// ============================ 8. Smart jumps ============================
{
  const s = content("The fix: smart jumps, kept fair", "Our sampler",
    "Instead of jumping anywhere at random, the chain sometimes teleports to a candidate peak: the periodogram's best peaks, their harmonics (half and double), and the daily aliases. Those are exactly the places where the competing answers live. But teleporting to favourite spots would bias the chain: it would over-visit them. The Hastings correction fixes that: it multiplies by g of the old spot over g of the new one, where g is how likely the jump machine is to propose each spot. If the machine loves a spot, moves there are discounted. With that correction, the chain still samples exactly the posterior.");
  body(s, M, 1.6, 6.2, 4.5, [
    "70% of moves: small step (explore the peak)",
    "30% of moves: teleport to a candidate peak: periodogram peaks, half and double the period, daily aliases",
    "Teleporting to favourite spots would over-visit them…",
    { text: "…so the Hastings correction discounts spots the jump machine favours", options: { bold: true } },
    "3–4 chains from different starts; they must agree (R-hat ≈ 1)",
  ], 17);
  eq(s, 7.1, 1.7, 5.6, 1.5, "α = min(1, π(f′) g(f) / π(f) g(f′))", 24);
  label(s, 7.1, 3.35, 5.6, 1.2, "g = how likely the jump machine is to propose a spot. The extra ratio g(f) / g(f′) is the Hastings correction.", { fontSize: 15, color: C.accent5 });
}

// ============================ 9. Does it work ============================
{
  const s = content("Does it work on real stars?", "Validation on 60,000 known stars",
    "We ran the sampler on 60,000 stars that already have catalogued periods. It recovered 93.8 percent of the pulsating stars' periods, and the chains agreed (median R-hat 1.003). But the probabilities are overconfident. This plot groups stars by the probability the posterior gave the top period, and checks how often it matched the catalogue. Perfect honesty is the diagonal. Our points sit below it: when the posterior says 97 percent, it's right about 88 percent of the time. That is not the sampler's fault: the sampler faithfully reports the posterior. It's the model: a smooth three-harmonic wave with Gaussian noise is too simple for real stars.");
  img(s, "survey_calibration.png", 7.5, 1.45, 4.9, aspectOf("survey_calibration.png"), "Calibration: posterior probability vs fraction correct");
  stat(s, M, 1.7, 3.2, "93.8%", "of pulsating-star periods recovered");
  stat(s, 3.9, 1.7, 3.2, "1.003", "median R-hat: chains agree");
  stat(s, M, 3.5, 3.2, "97% → 88%", "stated vs actual: overconfident", C.accent3);
  label(s, M, 5.3, 6.5, 1.2, "The sampler reports the posterior faithfully; the model is too simple. Honest uncertainty needs a better model, not a better chain.", { fontSize: 15, color: C.accent5 });
}

// ============================ 10. Section: search ============================
section("Searching for new stars");
divider("Searching for new stars", "1.7 million stars → 38 candidates",
  "Once the method was validated, we used it to search for variable stars nobody has catalogued.");

// ============================ 11. Funnel ============================
{
  const s = content("From 1.7 million stars to 38", "The pipeline",
    "Step one is a fast screen: a Lomb–Scargle periodogram, a fraction of a second per star, keeps only strong repeating signals. That's about eleven thousand stars. Step two is MH on each of those, for the period and how sure we are. Step three throws out fakes: the daily cycle, the Moon, the seasons, light from neighbouring stars, then requires the same period in both halves of the data and checks every light curve by eye. Step four checks the survivors against the catalogues of known variables. Known stars came back with the same period as ours, which validates the method. 38 were not in any catalogue we checked.");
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

// ============================ 12. Fakes ============================
{
  const s = content("Ruling out fake signals", "Vetting",
    "Every fake leaves a fingerprint, usually a period tied to the calendar rather than the star. A ground telescope only observes at night, so a one-day rhythm can appear. Moonlight brightens the sky every 29.5 days. Each field is only visible part of the year. And in crowded fields a neighbouring variable star's light can leak in: we used Gaia to check every neighbour within 4 arcseconds could not cause the dips. On top: the same period must appear independently in both halves of the data.");
  const rows = [
    ["Source", "Why it fakes a signal", "What we removed"],
    ["Daily cycle", "Telescope only observes at night", "Periods near 1, ½, ⅓ day"],
    ["Moon", "Moonlit sky every 29.5 d", "29.5 d, 27.3 d and their day combinations; very faint stars"],
    ["Seasons", "Each field visible part of the year", "Periods over ~4 months"],
    ["Neighbours", "A nearby variable's light leaks in", "Any star where a Gaia neighbour within 4″ could cause the dips"],
    ["Chance", "One bad season can mimic a cycle", "Required the period in both halves of the data"],
  ];
  s.addTable(rows.map((r, i) => r.map((c) => ({ text: c, options: i === 0 ? { bold: true, color: "FFFFFF", fill: { color: HEX.navy } } : {} }))),
    { x: M, y: 1.6, w: 12.1, colW: [2.0, 4.3, 5.8], fontSize: 15, color: HEX.ink, border: { type: "solid", color: HEX.grid, pt: 1 }, rowH: 0.62, valign: "middle", objectName: "fake signals table" });
}

// ============================ 13. Gallery ============================
{
  const s = content("38 candidate new variable stars", "Results",
    "Six of the 38, each folded at the period MH found: all the snapshots stacked on one cycle. Top row: eclipsing binaries, two stars orbiting each other, dipping when one passes in front. Bottom right two: shorter, smoother cycles, either contact binaries or pulsating stars. The names are IAU-style: our catalogue acronym AKDH, then J and the star's position in the sky.");
  img(s, "gallery.png", M + 0.9, 1.4, 10.3, aspectOf("gallery.png"), "Six candidate variable stars folded at their periods");
  label(s, M, 6.38, 12.1, 0.4, "24 eclipsing binaries · 14 contact binaries or pulsators · named AKDH J<position>", { fontSize: 14, color: C.accent5, align: "center" });
}

// ============================ 14. Limits ============================
{
  const s = content("What we can and can't claim", "Honest limits",
    "Be upfront. The posterior is overconfident. 'Not listed' means not in the catalogues we searched; 37 still need a check on the live VSX site, and Gaia's new data release could list some. For eclipsing binaries the true orbital period can be twice what we report. These are candidates until a VSX moderator accepts them.");
  body(s, M, 1.6, 12.1, 4.8, [
    "Probabilities are overconfident: a stated 97% was right ≈88% of the time",
    "“Not listed” = not in the catalogues we searched (VSX copy, Gaia, ZTF, ATLAS, WISE, Catalina, TESS, OGLE, SIMBAD); 37 still need the live VSX search, and Gaia DR4 may list some",
    "For eclipsing binaries, the orbital period may be 2× the reported period",
    "They are candidates until a VSX moderator verifies them",
  ], 19);
}

// ============================ 15. Takeaways ============================
{
  const s = content("What Metropolis–Hastings bought us", "Takeaways",
    "Three things to remember. One: MH estimates the probability of a frequency range by counting visits to it. Two: the posterior's shape decides whether a chain works. Needle-thin peaks separated by deep valleys trap a plain random walk; smart jumps with the Hastings correction fix it. Three: check your chains and your model. Chains that agree aren't enough if the model is too simple.");
  const items = [
    ["From a guess to a probability", "The share of steps in a frequency range estimates its posterior probability."],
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

// ============================ 16. Next ============================
{
  const s = content("Next steps", "",
    "Next: score the blind predictions we committed before Gaia DR4, check all 38 against Gaia DR4, finish the live VSX search, and submit to VSX. Then thank the audience. The acknowledgement line about AI assistance is accurate: say it as written.");
  body(s, M, 1.6, 12.1, 3.6, [
    "Score our 3,085 blind period predictions, committed before Gaia DR4 (Dec 2026)",
    "Check the 38 candidates against Gaia DR4 and the live VSX site",
    "Submit to VSX, the international variable star index, starting with AKDH J184333.95−010809.1",
    "Publish the AKDH catalogue with a permanent DOI",
  ], 19);
  label(s, M, 5.6, 12.1, 1.0, "Data: Zwicky Transient Facility (public), Gaia DR3. Code: github.com/cognitogramma/StarSearch-. Code and analysis developed with AI assistance (Claude, ChatGPT).", { fontSize: 13, color: C.accent5 });
}

const OUT = path.join(__dirname, "StarSearch_talk.pptx");
pres.writeFile({ fileName: OUT }).then(async () => {
  if (applyTheme) await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
});
