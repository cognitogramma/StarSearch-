// Five sample slides in the proposed new look, for approval before the whole talk is redone.
// Century Gothic throughout, never bold; space pictures on dark slides; few words, one idea per slide.
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const ART = (n) => path.join(__dirname, "art", n);
const FIG = (n) => path.join(ROOT, "figs", n);
const EQ = JSON.parse(fs.readFileSync(ART("equations.json"), "utf8"));
const FONT = "Century Gothic";
const INK = "0B1020", PAPER = "F7F5F0", MUTED = "6B6A66", GOLD = "F2A33A", WHITE = "FFFFFF", SOFT = "C9D1DE";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
pres.title = "StarSearch: style sample";
const M = 0.75;

function text(s, t, o) {
  s.addText(t, Object.assign({ fontFace: FONT, bold: false, margin: 0, isTextBox: true, valign: "top" }, o));
}
function eqImage(s, key, cx, cy, maxW, maxH, pt, light) {
  const e = EQ[key]; let sc = Math.min(pt / e.pt, maxW / e.w, maxH / e.h);
  const w = e.w * sc, h = e.h * sc;
  s.addImage({ path: ART(e.file), x: cx - w / 2, y: cy - h / 2, w, h, altText: key });
}
function gifSize(f) { const b = fs.readFileSync(FIG(f)); return b.readUInt16LE(6) / b.readUInt16LE(8); }
function footer(s, n, dark) {
  text(s, "StarSearch", { x: M, y: 7.0, w: 3, h: 0.3, fontSize: 10, color: dark ? "8A93A6" : MUTED, charSpacing: 3 });
  text(s, String(n), { x: 12.0, y: 7.0, w: 0.6, h: 0.3, fontSize: 10, color: dark ? "8A93A6" : MUTED, align: "right" });
}

// 1. Title: the black hole
{
  const s = pres.addSlide();
  s.background = { path: ART("space_blackhole.png") };
  text(s, "STOCHASTIC PROCESSES  ·  FINAL PROJECT", { x: M, y: 1.55, w: 7, h: 0.35, fontSize: 12, color: GOLD, charSpacing: 6 });
  text(s, "StarSearch", { x: M, y: 2.05, w: 7.5, h: 1.3, fontSize: 66, color: WHITE });
  text(s, "Reading the rhythm of variable stars\nwith Metropolis–Hastings", { x: M, y: 3.45, w: 5.6, h: 1.2, fontSize: 24, color: SOFT, lineSpacingMultiple: 1.1 });
  s.addShape(pres.shapes.LINE, { x: M, y: 5.0, w: 1.2, h: 0, line: { color: GOLD, width: 1.5 } });
  text(s, "1.7 million stars  ·  38 new candidates  ·  36 confirmed by Gaia", { x: M, y: 5.2, w: 8, h: 0.4, fontSize: 14, color: "9AA4B5" });
  s.addNotes("Sample of the new look: title slide over the black-hole artwork.");
}

// 2. Section divider: the galaxy
{
  const s = pres.addSlide();
  s.background = { path: ART("space_galaxy.png") };
  text(s, "PART TWO", { x: M, y: 2.6, w: 6, h: 0.35, fontSize: 13, color: GOLD, charSpacing: 8 });
  text(s, "The Markov chain", { x: M, y: 3.0, w: 7, h: 1.0, fontSize: 48, color: WHITE });
  text(s, "A random walk whose long-run behaviour is the posterior.", { x: M, y: 4.1, w: 6.5, h: 0.8, fontSize: 18, color: SOFT });
  footer(s, 2, true);
}

// 3. Content: one MH step, the equation as the hero
{
  const s = pres.addSlide();
  s.background = { color: PAPER };
  text(s, "One step of Metropolis–Hastings", { x: M, y: 0.6, w: 11.8, h: 0.8, fontSize: 32, color: INK });
  text(s, "Only a ratio of posterior heights is ever needed, so the unknown constant cancels.", { x: M, y: 1.45, w: 11.5, h: 0.5, fontSize: 17, color: MUTED });
  eqImage(s, "α(f → f′)  =  min{ 1,  π(f′) g(f)  /  π(f) g(f′) }", 6.67, 3.25, 9.5, 1.5, 34);
  const words = [["propose", "a new frequency f′"], ["compare", "heights with α"], ["accept or stay", "flip a biased coin"], ["record", "even after a rejection"]];
  words.forEach(([w, d], i) => {
    const x = M + i * 2.98;
    s.addShape(pres.shapes.LINE, { x, y: 4.85, w: 2.6, h: 0, line: { color: i === 2 ? GOLD : "D8D5CE", width: 2 } });
    text(s, w, { x, y: 5.0, w: 2.7, h: 0.5, fontSize: 22, color: INK });
    text(s, d, { x, y: 5.5, w: 2.7, h: 0.5, fontSize: 14, color: MUTED });
  });
  footer(s, 3, false);
}

// 4. Content: the animation, one claim as the title
{
  const s = pres.addSlide();
  s.background = { color: INK };
  text(s, "Small steps get trapped. Aimed jumps escape.", { x: M, y: 0.55, w: 11.8, h: 0.8, fontSize: 30, color: WHITE });
  const asp = gifSize("anim_stuck_vs_jumps.gif"), w = 8.9, h = w / asp;
  s.addShape(pres.shapes.RECTANGLE, { x: M, y: 1.75, w, h, fill: { color: WHITE }, line: { color: WHITE } });
  s.addImage({ path: FIG("anim_stuck_vs_jumps.gif"), x: M, y: 1.75, w, h, altText: "Four chains with small steps stay trapped; with jumps they mix" });
  text(s, "≈ 350,000", { x: 10.0, y: 1.9, w: 3, h: 0.7, fontSize: 34, color: GOLD });
  text(s, "steps to forget the start, small steps only", { x: 10.0, y: 2.6, w: 2.7, h: 0.7, fontSize: 13, color: SOFT });
  text(s, "≈ 1,000", { x: 10.0, y: 3.75, w: 3, h: 0.7, fontSize: 34, color: WHITE });
  text(s, "steps with 5% long jumps", { x: 10.0, y: 4.45, w: 2.7, h: 0.5, fontSize: 13, color: SOFT });
  footer(s, 4, true);
}

// 5. Recap: the nebula
{
  const s = pres.addSlide();
  s.background = { path: ART("space_nebula.png") };
  text(s, "RECAP  ·  3 OF 6", { x: M, y: 0.7, w: 6, h: 0.35, fontSize: 12, color: GOLD, charSpacing: 6 });
  text(s, "Why the answer is right", { x: M, y: 1.1, w: 7, h: 0.9, fontSize: 40, color: WHITE });
  const lines = [
    ["Detailed balance", "Probability flows equally both ways between any two frequencies."],
    ["Stationarity", "So the posterior is the chain’s stationary distribution."],
    ["Time = probability", "The share of steps near a period estimates its probability."],
  ];
  lines.forEach(([h, d], i) => {
    const y = 2.55 + i * 1.3;
    text(s, h, { x: M, y, w: 6.2, h: 0.5, fontSize: 22, color: GOLD });
    text(s, d, { x: M, y: y + 0.5, w: 6.0, h: 0.6, fontSize: 16, color: WHITE });
  });
  footer(s, 5, true);
}

const OUT = path.join(__dirname, "StarSearch_style_sample.pptx");
pres.writeFile({ fileName: OUT }).then(() => console.log("wrote", OUT));
