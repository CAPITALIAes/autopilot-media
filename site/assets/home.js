/* CAPITALIA — portada: escena 3D principal, capítulos, ruta, máquina del tiempo, inflación y carrusel */
import { stage, models, MAT, Bars3D, Infl3D, RM, clamp, ease, nf, eur, short } from "./kit3d.js";

const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const progressOf = el => { const r = el.getBoundingClientRect(); const d = el.offsetHeight - innerHeight; return d > 0 ? clamp(-r.top / d) : 0; };

/* ---------- preloader ---------- */
const pre = $("#pre");
if (pre && !RM) {
  const n = $(".pre-n", pre), t0 = performance.now(), D = 1300;
  const tick = now => { const p = clamp((now - t0) / D); n.textContent = Math.round(ease(p) * 100); if (p < 1) requestAnimationFrame(tick); else { pre.classList.add("done"); setTimeout(() => pre.remove(), 1100); } };
  requestAnimationFrame(tick);
} else if (pre) pre.remove();

/* ---------- capítulos ---------- */
const story = $("#story"), chs = $$("#story .ch"), hudN = $(".hud-n"), hudBar = $(".hud-bar i");
let storyP = 0, chapter = 0;
function updStory() {
  if (!story) return;
  storyP = progressOf(story);
  const c = Math.min(chs.length - 1, Math.floor(storyP * chs.length * .999));
  if (c !== chapter) { chapter = c; chs.forEach((e, i) => { e.classList.toggle("on", i === c); e.setAttribute("aria-hidden", i === c ? "false" : "true"); }); }
  if (hudN) hudN.textContent = String(c + 1).padStart(2, "0");
  if (hudBar) hudBar.style.transform = `scaleY(${storyP})`;
}

/* ---------- escena principal: secuencia renderizada en Blender (Cycles) ---------- */
const SEQ = 120, frames = new Array(SEQ + 1);
function heroSeq() {
  const cv = $("#gl"); if (!cv) return;
  const ctx = cv.getContext("2d"); let W = 0, H = 0, cur = -1, want = 1, mx = 0, my = 0, tx = 0, ty = 0;
  const url = f => `assets/seq/f${String(f).padStart(3, "0")}.webp`;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 1.5); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); cur = -1; };
  size(); addEventListener("resize", size);
  const load = f => new Promise(res => { if (frames[f]) return res(frames[f]); const im = new Image(); im.decoding = "async"; im.onload = () => { frames[f] = im; res(im); }; im.onerror = () => res(null); im.src = url(f); });
  load(1).then(() => { cv.classList.add("ready"); cur = -1; });
  // carga progresiva: primero fotogramas clave, luego el resto
  const order = []; for (let st = 16; st >= 1; st = st / 2 | 0) { for (let f = 1; f <= SEQ; f += st) if (!order.includes(f)) order.push(f); if (st === 1) break; }
  let qi = 0; const worker = () => { if (qi >= order.length) return; const f = order[qi++]; load(f).then(worker); };
  setTimeout(() => { for (let k = 0; k < 6; k++) worker(); }, 300);
  addEventListener("pointermove", e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
  // progreso del scroll -> fotograma (cada capítulo se detiene en su forma)
  const K = [[0, 1], [.125, 8], [.3, 38], [.375, 44], [.55, 72], [.625, 80], [.8, 110], [.875, 116], [1, 120]];
  const toFrame = p => { for (let i = 1; i < K.length; i++) if (p <= K[i][0]) { const [a, fa] = K[i - 1], [b, fb] = K[i]; return fa + (fb - fa) * (p - a) / (b - a); } return SEQ; };
  let sm = 1;
  let vis = true, run = false; const start = () => { if (!run) { run = true; requestAnimationFrame(draw); } };
  new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) start(); }).observe(cv);
  const draw = () => {
    if (!vis) { run = false; return; } requestAnimationFrame(draw);
    const target = toFrame(storyP); sm += (target - sm) * (RM ? 1 : .14);
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    let f = Math.max(1, Math.min(SEQ, Math.round(sm)));
    if (!frames[f]) { let k = 1; while (k < SEQ && !frames[f - k] && !frames[f + k]) k++; f = frames[f - k] ? f - k : f + k; }
    const im = frames[f]; if (!im) return;
    const key = f + ":" + mx.toFixed(3) + ":" + my.toFixed(3);
    if (key === cur) return; cur = key;
    const mob = W < 800;
    const sc = mob ? (W * 1.75) / im.width : Math.max(W / im.width, H / im.height) * 1.02;
    const dw = im.width * sc, dh = im.height * sc;
    const x = (W - dw) / 2 + (mob ? 0 : W * .17) - mx * 24, y = (mob ? H * .3 - dh / 2 : (H - dh) / 2) - my * 16;
    ctx.clearRect(0, 0, W, H); ctx.drawImage(im, x, y, dw, dh);
  };
  start();
}

/* ---------- máquina del tiempo (pilas de monedas 3D) ---------- */
const tm = { m: $("#tm-m"), r: $("#tm-r"), y: $("#tm-y") }, viz = $("#tm-viz");
let tmChart = null;
function calcTM() {
  if (!viz) return;
  const m = +tm.m.value, r = +tm.r.value / 100 / 12, Y = +tm.y.value;
  $("#tm-mo").textContent = eur(m); $("#tm-ro").textContent = String(tm.r.value).replace(".", ",") + " %"; $("#tm-yo").textContent = Y + " años";
  const fv = n => r ? m * ((Math.pow(1 + r, n) - 1) / r) : m * n;
  const cols = []; for (let y = 5; y <= Y; y += 5) cols.push({ y, tot: fv(y * 12), ap: m * y * 12 });
  const max = Math.max(...cols.map(c => c.tot));
  if (!tmChart) {
    if (viz.children.length !== cols.length) viz.innerHTML = cols.map(c => `<div class="tm-col"><em></em><div class="i"></div><div class="a"></div><small>${c.y}a</small></div>`).join("");
    $$(".tm-col", viz).forEach((el, i) => { const c = cols[i]; el.querySelector(".a").style.height = (c.ap / max * 92) + "%"; el.querySelector(".i").style.height = ((c.tot - c.ap) / max * 92) + "%"; const em = el.querySelector("em"); em.textContent = short(c.tot); em.style.bottom = (c.tot / max * 92) + "%"; });
  } else tmChart.set(cols.map(c => c.y + " años"), [{ name: "Aportado", values: cols.map(c => c.ap), mat: MAT.chrome }, { name: "Intereses", values: cols.map(c => c.tot - c.ap), mat: MAT.copper }], { fmt: short });
  const last = cols[cols.length - 1];
  $("#tm-tot").textContent = eur(last.tot); $("#tm-ap").textContent = eur(last.ap); $("#tm-in").textContent = eur(last.tot - last.ap);
}
Object.values(tm).forEach(i => i && i.addEventListener("input", calcTM)); calcTM();

/* ---------- manifiesto palabra a palabra ---------- */
const mani = $("#mani"); let maniW = [];
if (mani) { mani.innerHTML = mani.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(" "); maniW = $$(".w", mani); }
function updMani() { if (!mani) return; const r = mani.getBoundingClientRect(); const p = clamp((innerHeight * .85 - r.top) / (r.height + innerHeight * .35)); const k = Math.round(p * maniW.length); maniW.forEach((w, i) => w.classList.toggle("on", i < k || RM)); }

/* ---------- ruta horizontal ---------- */
const route = $("#ruta"), track = $(".route-track");
function sizeRoute() { if (!route) return; if (innerWidth <= 800) { route.style.height = ""; return; } route.style.height = (track.scrollWidth - innerWidth + innerHeight * 1.15) + "px"; }
function updRoute() { if (!route || innerWidth <= 800) return; const p = progressOf(route); track.style.transform = `translate3d(${-p * Math.max(0, track.scrollWidth - innerWidth)}px,0,0)`; }

/* ---------- inflación ---------- */
const infl = $("#inflacion"), ifv = $("#if-v"), ify = $("#if-y"); let inflV = 1, infl3d = null, inflP = 0;
function updInfl() { if (!infl) return; const p = progressOf(infl); const y = Math.round(p * 30); const v = 100 / Math.pow(1.03, y); inflV = v / 100; inflP = p; if (infl3d) infl3d.set(v, p); const c = $(".infl-img"); if (c) c.style.setProperty("--s", (.35 + .65 * Math.sqrt(inflV)).toFixed(3)); ifv.textContent = nf.format(v) + " €"; ify.textContent = y === 0 ? "Hoy" : `En ${y} año${y === 1 ? "" : "s"}`; }
/* ---------- vistazo al pasar por las lecciones ---------- */
const peek = $("#peek");
if (peek && matchMedia("(hover:hover)").matches) {
  let cur = null, px = 0, py = 0, x = 0, y = 0, run = false; const img = peek.querySelector("img");
  const loop = () => { x += (px - x) * .15; y += (py - y) * .15; peek.style.transform = `translate(${x + 40}px,${y - 140}px) rotate(${(px - x) * .04}deg) scale(${cur ? 1 : .6})`; if (cur || Math.abs(px - x) > .5) requestAnimationFrame(loop); else run = false; };
  const go = () => { if (!run) { run = true; requestAnimationFrame(loop); } };
  $$("#lessons a").forEach(a => { a.addEventListener("pointerenter", () => { cur = a; img.src = "assets/r/" + a.dataset.obj + ".webp"; peek.classList.add("on"); go(); }); a.addEventListener("pointerleave", () => { cur = null; peek.classList.remove("on"); }); });
  addEventListener("pointermove", e => { px = e.clientX; py = e.clientY; if (cur) go(); }, { passive: true });
}

/* ---------- carta con inclinación ---------- */
const letter = $("#letter");
if (letter && !RM) { letter.addEventListener("pointermove", e => { const r = letter.getBoundingClientRect(); const dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5; letter.style.transform = `perspective(900px) rotateY(${dx * 10}deg) rotateX(${-dy * 10}deg) rotate(1deg)`; }); letter.addEventListener("pointerleave", () => letter.style.transform = ""); }

/* ---------- scroll ---------- */
const onScroll = () => { updStory(); updMani(); updRoute(); updInfl(); };
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", () => { sizeRoute(); onScroll(); });
sizeRoute(); onScroll();
addEventListener("load", () => { sizeRoute(); onScroll(); window.ScrollTrigger && ScrollTrigger.refresh(); });

/* ---------- arranque 3D ---------- */
heroSeq();
models().then(M => {
  const tcv = $("#tm-cv");
  if (tcv) { const s = stage(tcv, { pos: [-4.6, 5.4, 10], target: [0, 1.6, 0], tilt: .3 }); if (s) { tmChart = new Bars3D(s, M, { coins: true }); $(".tm-viz").classList.add("on3d"); calcTM(); } }
  const icv = $("#if-cv");
  if (icv) { const s = stage(icv, { fov: 30, pos: [-2.4, 3.6, 8.4], target: [0, .55, 0], tilt: .35, exposure: 1.35 }); if (s) { infl3d = new Infl3D(s, M); $(".infl-viz").classList.add("on3d"); infl3d.set(inflV * 100, inflP); } }
}).catch(e => { console.warn("3D no disponible", e); document.documentElement.classList.add("no-webgl"); });
