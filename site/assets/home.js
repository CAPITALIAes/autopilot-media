/* CAPITALIA — portada: escena 3D principal, capítulos, ruta, máquina del tiempo, inflación y carrusel */
import { stage, models, MAT, Bars3D, RM, clamp, ease, nf, eur, short } from "./kit3d.js";

const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
/* posiciones de las secciones medidas una vez (y al cambiar el tamaño); en el scroll solo se usa scrollY: cero layouts forzados */
const GEO = new Map();
const measure = () => { GEO.clear(); [$("#story"), $("#ruta"), $("#inflacion"), $("#mani")].forEach(el => { if (!el) return; const r = el.getBoundingClientRect(); GEO.set(el, { top: r.top + scrollY, h: el.offsetHeight }); }); };
const geo = el => { if (!GEO.has(el)) measure(); return GEO.get(el); };
const progressOf = el => { const g = geo(el); const d = g.h - innerHeight; return d > 0 ? clamp((scrollY - g.top) / d) : 0; };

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

/* ---------- escena principal: secuencia renderizada en Blender (Cycles) ----------
   Los fotogramas se descargan comprimidos y se decodifican con createImageBitmap (fuera del hilo principal).
   Solo se mantienen decodificados los cercanos al fotograma actual, así no hay tirones ni gasto de memoria. */
const SEQ = 120;
function heroSeq() {
  const cv = $("#gl"); if (!cv) return;
  const ctx = cv.getContext("2d", { alpha: true }); let W = 0, H = 0, cur = "", mx = 0, my = 0, tx = 0, ty = 0;
  const url = f => `assets/seq/f${String(f).padStart(3, "0")}.webp`;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 1.5); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); ctx.imageSmoothingQuality = "high"; cur = ""; };
  size(); addEventListener("resize", size);
  const blobs = new Array(SEQ + 1), bm = new Map(), pending = new Set();
  const CAN_BM = "createImageBitmap" in window;
  const fetchF = f => fetch(url(f)).then(r => r.ok ? r.blob() : null).then(b => { blobs[f] = b; }).catch(() => {});
  const decode = f => {
    if (bm.has(f) || pending.has(f) || !blobs[f]) return;
    pending.add(f);
    const p = CAN_BM ? createImageBitmap(blobs[f]) : new Promise((res, rej) => { const im = new Image(); im.onload = () => im.decode ? im.decode().then(() => res(im), () => res(im)) : res(im); im.onerror = rej; im.src = URL.createObjectURL(blobs[f]); });
    p.then(b => { pending.delete(f); bm.set(f, b); evict(); cur = ""; start(); }, () => pending.delete(f));
  };
  let want = 1;
  const evict = () => { if (bm.size <= 26) return; const ks = [...bm.keys()].sort((a, b) => Math.abs(b - want) - Math.abs(a - want)); while (bm.size > 22) { const k = ks.shift(); const b = bm.get(k); if (b && b.close) b.close(); bm.delete(k); } };
  const around = f => { for (let k = 0; k <= 10; k++) { if (f + k <= SEQ) decode(f + k); if (k && k <= 5 && f - k >= 1) decode(f - k); } };
  // descarga: primero fotogramas clave, luego el resto
  const order = []; for (let st = 16; st >= 1; st = st / 2 | 0) { for (let f = 1; f <= SEQ; f += st) if (!order.includes(f)) order.push(f); if (st === 1) break; }
  fetchF(1).then(() => { decode(1); cv.classList.add("ready"); });
  let qi = 0; const worker = () => { if (qi >= order.length) return; const f = order[qi++]; (blobs[f] ? Promise.resolve() : fetchF(f)).then(() => { if (Math.abs(f - want) < 12) decode(f); worker(); }); };
  setTimeout(() => { for (let k = 0; k < 4; k++) worker(); }, 200);
  addEventListener("pointermove", e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; if (vis) start(); }, { passive: true });
  // progreso del scroll -> fotograma (cada capítulo se detiene en su forma)
  const K = [[0, 1], [.125, 8], [.3, 38], [.375, 44], [.55, 72], [.625, 80], [.8, 110], [.875, 116], [1, 120]];
  const toFrame = p => { for (let i = 1; i < K.length; i++) if (p <= K[i][0]) { const [a, fa] = K[i - 1], [b, fb] = K[i]; return fa + (fb - fa) * (p - a) / (b - a); } return SEQ; };
  let sm = 1, vis = true, run = false;
  const start = () => { if (!run && vis) { run = true; requestAnimationFrame(draw); } };
  new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) start(); }).observe(cv);
  addEventListener("scroll", () => { if (vis) start(); }, { passive: true });
  function draw() {
    const target = toFrame(storyP); sm += (target - sm) * (RM ? 1 : .2);
    mx += (tx - mx) * .07; my += (ty - my) * .07;
    const f0 = Math.max(1, Math.min(SEQ, Math.round(sm))); want = f0; around(f0);
    let f = f0; if (!bm.has(f)) { let k = 1; while (k < SEQ && !bm.has(f - k) && !bm.has(f + k)) k++; f = bm.has(f - k) ? f - k : f + k; }
    const im = bm.get(f);
    const settled = Math.abs(target - sm) < .3 && Math.abs(tx - mx) < .002 && Math.abs(ty - my) < .002 && f === f0;
    if (im) {
      const key = f + ":" + mx.toFixed(3) + ":" + my.toFixed(3);
      if (key !== cur) {
        cur = key; const mob = W < 800;
        const sc = mob ? (W * 1.75) / im.width : Math.max(W / im.width, H / im.height) * 1.02;
        const dw = im.width * sc, dh = im.height * sc;
        const x = (W - dw) / 2 + (mob ? 0 : W * .17) - mx * 24, y = (mob ? H * .3 - dh / 2 : (H - dh) / 2) - my * 16;
        ctx.clearRect(0, 0, W, H); ctx.drawImage(im, x, y, dw, dh);
      }
    }
    if (settled || !vis) run = false; else requestAnimationFrame(draw);
  }
  start();
}

/* ---------- inflación: fotografías renderizadas en Blender (una por año) en las que las monedas encogen.
   El scroll avanza los años y se funde entre una foto y la siguiente, así el encogimiento es continuo. */
function inflSeq() {
  const cv = $("#if-cv"); if (!cv) return null;
  const N = 31, ctx = cv.getContext("2d"); let W = 0, H = 0, pos = 0, drawn = "", raf = 0;
  const blobs = [], bm = new Map(), pend = new Set();
  const size = () => { const d = Math.min(devicePixelRatio || 1, 1.5); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); ctx.imageSmoothingQuality = "high"; drawn = ""; req(); };
  addEventListener("resize", size);
  const url = i => `assets/infl/y${String(i).padStart(2, "0")}.webp`;
  const dec = i => { if (i < 0 || i >= N || bm.has(i) || pend.has(i) || !blobs[i]) return; pend.add(i);
    ("createImageBitmap" in window ? createImageBitmap(blobs[i]) : new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(blobs[i]); }))
      .then(b => { pend.delete(i); bm.set(i, b); if (bm.size > 12) { const far = [...bm.keys()].sort((a, c) => Math.abs(c - pos) - Math.abs(a - pos))[0]; const x = bm.get(far); x.close && x.close(); bm.delete(far); } drawn = ""; req(); }, () => pend.delete(i)); };
  let loaded = false;
  const load = () => { if (loaded) return; loaded = true; let k = 0; const next = () => { if (k >= N) return; const i = k++; fetch(url(i)).then(r => r.ok ? r.blob() : null).then(b => { blobs[i] = b; if (Math.abs(i - pos) < 5) dec(i); if (i === 0 && b) { $(".infl-viz").classList.add("on3d"); size(); } next(); }).catch(next); }; next(); next(); };
  new IntersectionObserver(es => { if (es[0].isIntersecting) { load(); size(); } }, { rootMargin: "600px" }).observe(cv.parentNode);
  const fit = im => { const s = Math.min(W / im.width, H / im.height); const w = im.width * s, h = im.height * s; return [(W - w) / 2, (H - h) / 2, w, h]; };
  const draw = () => {
    raf = 0; const i = Math.min(N - 1, Math.floor(pos)), t = pos - i;
    for (let k = -2; k <= 3; k++) dec(i + k);
    const a = bm.get(i) || bm.get(i - 1) || bm.get(i + 1), b = t > .01 ? bm.get(i + 1) : null;
    if (!a) return; const key = i + ":" + (b ? t.toFixed(3) : 0) + ":" + W;
    if (key === drawn) return; drawn = key;
    ctx.clearRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.drawImage(a, ...fit(a));
    if (b) { ctx.globalAlpha = t; ctx.drawImage(b, ...fit(b)); ctx.globalAlpha = 1; }
  };
  const req = () => { if (!raf) raf = requestAnimationFrame(draw); };
  return { set(p) { pos = clamp(p) * (N - 1); req(); } };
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
function updMani() { if (!mani) return; const g = geo(mani), r = { top: g.top - scrollY, height: g.h }; const p = clamp((innerHeight * .85 - r.top) / (r.height + innerHeight * .35)); const k = Math.round(p * maniW.length); maniW.forEach((w, i) => w.classList.toggle("on", i < k || RM)); }

/* ---------- ruta horizontal ---------- */
const route = $("#ruta"), track = $(".route-track");
let trackW = 0;
function sizeRoute() { if (!route) return; trackW = track.scrollWidth; if (innerWidth <= 800) { route.style.height = ""; return; } route.style.height = (trackW - innerWidth + innerHeight * 1.15) + "px"; }
let routeX = NaN;
function updRoute() { if (!route || innerWidth <= 800) return; const p = progressOf(route); const x = Math.round(-p * Math.max(0, trackW - innerWidth)); if (x !== routeX) { routeX = x; track.style.transform = `translate3d(${x}px,0,0)`; } }

/* ---------- inflación ---------- */
const infl = $("#inflacion"), ifv = $("#if-v"), ify = $("#if-y"); let inflV = 1, infl3d = null, inflP = 0;
function updInfl() { if (!infl) return; const p = progressOf(infl); const y = Math.round(p * 30); const v = 100 / Math.pow(1.03, y); inflV = v / 100; inflP = p; if (infl3d) infl3d.set(p); const c = $(".infl-img"); if (c) c.style.setProperty("--s", (.35 + .65 * Math.sqrt(inflV)).toFixed(3)); ifv.textContent = nf.format(v) + " €"; ify.textContent = y === 0 ? "Hoy" : `En ${y} año${y === 1 ? "" : "s"}`; }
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
let sq = false;
const onScroll = () => { if (sq) return; sq = true; requestAnimationFrame(() => { sq = false; updStory(); updMani(); updRoute(); updInfl(); }); };
addEventListener("scroll", onScroll, { passive: true });
const relayout = () => { sizeRoute(); measure(); onScroll(); };
addEventListener("resize", relayout);
sizeRoute(); measure(); onScroll();
addEventListener("load", () => { window.ScrollTrigger && ScrollTrigger.refresh(); relayout(); });
if (window.ResizeObserver) { let rt = 0; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(relayout, 150); }).observe(document.body); }

/* ---------- arranque 3D ---------- */
heroSeq();
infl3d = inflSeq(); if (infl3d) infl3d.set(inflP);
models().then(M => {
  const tcv = $("#tm-cv");
  if (tcv) { const s = stage(tcv, { pos: [-4.6, 5.4, 10], target: [0, 1.6, 0], tilt: .3 }); if (s) { tmChart = new Bars3D(s, M, { coins: true }); $(".tm-viz").classList.add("on3d"); calcTM(); } }

}).catch(e => { console.warn("3D no disponible", e); document.documentElement.classList.add("no-webgl"); });
