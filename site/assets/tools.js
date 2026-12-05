/* CAPITALIA — calculadoras (todo se calcula en el navegador) */
(() => {
const $ = id => document.getElementById(id);
const nf = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping: "always" });
const eur = n => nf.format(Math.round(n)) + " €";
const pct = v => String(v).replace(".", ",") + " %";
const v = id => +$(id).value;
const C = { coral: "#FF5A36", white: "#FFFFFF", mist: "#C3C9FA", cobalt: "#3D58F2", peach: "#FFB49F" };

/* gráfico de barras apiladas en SVG: series = [{color, values[]}], labels[] */
window.CAPDATA = window.CAPDATA || {};
const emit = (id, d) => { window.CAPDATA[id] = d; dispatchEvent(new CustomEvent("capdata", { detail: id })); };
function bars(host, labels, series, { every = 1, mats, coins = false } = {}) {
  emit(host.id, { type: "bars", labels, series: series.map((se, i) => ({ name: se.name, values: se.values, mat: (mats || [])[i] || "white" })), every, coins });
  const el = host.querySelector(".fb") || host;
  const W = 600, H = 220, pad = 24, n = labels.length, bw = (W - pad) / n;
  const tot = labels.map((_, i) => series.reduce((s, se) => s + Math.max(0, se.values[i]), 0));
  const max = Math.max(...tot, 1);
  let out = `<svg viewBox="0 0 ${W} ${H + 20}" preserveAspectRatio="none" aria-hidden="true">`;
  for (let k = 0; k <= 3; k++) { const y = H - (H - 10) * k / 3; out += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="#23264A"/>`; }
  labels.forEach((lab, i) => {
    let y = H; const x = pad / 2 + i * bw + bw * .12, w = bw * .76;
    series.forEach(se => { const h = Math.max(0, se.values[i]) / max * (H - 10); y -= h; out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${se.color}" rx="2"/>`; });
    if (i % every === 0 || i === n - 1) out += `<text x="${(x + w / 2).toFixed(1)}" y="${H + 16}" text-anchor="middle">${lab}</text>`;
  });
  el.innerHTML = out + "</svg>";
}
const outs = ids => ids.forEach(([id, f]) => { const o = $(id + "-o"); if (o) o.textContent = f(v(id)); });

/* 1 · interés compuesto */
function compuesto() {
  outs([["c-ini", eur], ["c-mes", eur], ["c-tasa", pct], ["c-anos", x => x + " años"]]);
  const P = v("c-ini"), m = v("c-mes"), r = v("c-tasa") / 100 / 12, Y = v("c-anos");
  const fv = n => r ? P * Math.pow(1 + r, n) + m * ((Math.pow(1 + r, n) - 1) / r) : P + m * n;
  const tot = fv(Y * 12), ap = P + m * Y * 12;
  $("c-res").textContent = eur(tot); $("c-ap").textContent = eur(ap); $("c-in").textContent = eur(tot - ap);
  const L = [], A = [], I = []; for (let y = 1; y <= Y; y++) { const t = fv(y * 12), a = P + m * y * 12; L.push(y); A.push(a); I.push(t - a); }
  bars($("c-chart"), L, [{ name: "Aportado", color: C.white, values: A }, { name: "Intereses", color: C.coral, values: I }], { every: Math.ceil(Y / 8), mats: ["chrome", "copper"], coins: true });
}
/* 2 · inflación */
function inflacion() {
  outs([["i-cap", eur], ["i-inf", pct], ["i-anos", x => x + " años"]]);
  const K = v("i-cap"), f = v("i-inf") / 100, Y = v("i-anos");
  const real = K / Math.pow(1 + f, Y);
  $("i-res").textContent = eur(real); $("i-loss").textContent = eur(K - real); $("i-need").textContent = eur(K * Math.pow(1 + f, Y));
  const L = [], R = [], P = []; for (let y = 0; y <= Y; y++) { const r = K / Math.pow(1 + f, y); L.push(y); R.push(r); P.push(K - r); }
  bars($("i-chart"), L, [{ name: "Poder de compra", color: C.white, values: R }, { name: "Perdido", color: "rgba(255,90,54,.35)", values: P }], { every: Math.ceil(Y / 8), mats: ["white", "coralGhost"] });
}
/* 3 · hipoteca (sistema francés) */
function hipoteca() {
  outs([["h-cap", eur], ["h-tipo", x => pct(x.toFixed(2))], ["h-anos", x => x + " años"]]);
  const K = v("h-cap"), i = v("h-tipo") / 100 / 12, n = v("h-anos") * 12;
  const q = i ? K * i / (1 - Math.pow(1 + i, -n)) : K / n;
  $("h-res").textContent = eur(q); $("h-int").textContent = eur(q * n - K); $("h-tot").textContent = eur(q * n);
  let pend = K; const L = [], Int = [], Cap = []; let rows = "";
  for (let y = 1; y <= n / 12; y++) { let ia = 0, ca = 0; for (let k = 0; k < 12; k++) { const it = pend * i, ct = q - it; ia += it; ca += ct; pend -= ct; } pend = Math.max(0, pend); L.push(y); Int.push(ia); Cap.push(ca); rows += `<tr><td>${y}</td><td class="n">${eur(q * 12)}</td><td class="n">${eur(ia)}</td><td class="n">${eur(ca)}</td><td class="n">${eur(pend)}</td></tr>`; }
  $("h-tab").innerHTML = rows;
  bars($("h-chart"), L, [{ name: "Capital", color: C.white, values: Cap }, { name: "Intereses", color: C.coral, values: Int }], { every: Math.ceil(L.length / 8), mats: ["white", "coral"] });
}
/* 4 · fondo de emergencia */
function emergencia() {
  outs([["e-gas", eur], ["e-mes", x => x + " meses"], ["e-aho", eur], ["e-ya", eur]]);
  const obj = v("e-gas") * v("e-mes"), ya = v("e-ya"), falta = Math.max(0, obj - ya), m = Math.ceil(falta / v("e-aho"));
  $("e-res").textContent = eur(obj); $("e-falta").textContent = eur(falta);
  $("e-t").textContent = falta === 0 ? "¡ya lo tienes!" : m < 12 ? `${m} mes${m === 1 ? "" : "es"}` : `${Math.floor(m / 12)} año${m >= 24 ? "s" : ""}${m % 12 ? " y " + (m % 12) + " mes" + (m % 12 === 1 ? "" : "es") : ""}`;
  $("e-bar").style.width = Math.min(100, ya / obj * 100) + "%";
  emit("e-chart", { type: "jar", fill: Math.min(1, ya / obj) });
}
/* 5 · presupuesto 50/30/20 */
function presupuesto() {
  let nec = v("p-nec"), aho = v("p-aho");
  if (nec + aho > 95) { aho = 95 - nec; $("p-aho").value = aho; $("p-aho").dispatchEvent(new Event("input")); return; }
  const ing = v("p-ing"), des = 100 - nec - aho;
  outs([["p-ing", eur], ["p-nec", x => x + " %"], ["p-aho", x => x + " %"]]);
  const parts = [["Necesidades", nec, C.white], ["Deseos", des, C.mist], ["Ahorro", aho, C.coral]];
  let a = -Math.PI / 2, svg = "";
  parts.forEach(([, p, col]) => { const b = a + p / 100 * Math.PI * 2; const big = b - a > Math.PI ? 1 : 0; const x1 = 100 + 90 * Math.cos(a), y1 = 100 + 90 * Math.sin(a), x2 = 100 + 90 * Math.cos(b), y2 = 100 + 90 * Math.sin(b); svg += `<path d="M100 100L${x1.toFixed(2)} ${y1.toFixed(2)}A90 90 0 ${big} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}Z" fill="${col}"/>`; a = b; });
  emit("p-chart", { type: "donut", parts: parts.map(([n, p, col], i) => ({ label: n, v: p, mat: ["white", "mist", "coral"][i] })) });
  $("p-pie").innerHTML = svg + `<circle cx="100" cy="100" r="44" fill="#07081A"/>`;
  $("p-kv").innerHTML = parts.map(([n, p, col]) => `<div><span><i style="background:${col}"></i>${n} · ${p} %</span><b>${eur(ing * p / 100)}</b></div>`).join("");
}
/* 6 · deudas */
function deuda() {
  outs([["d-cap", eur], ["d-tae", pct], ["d-cuota", eur]]);
  let s = v("d-cap"); const i = v("d-tae") / 100 / 12, q = v("d-cuota");
  if (q <= s * i) { $("d-res").textContent = "Nunca"; $("d-int").textContent = "∞"; $("d-tot").textContent = "∞"; emit("d-chart", { type: "none" }); $("d-chart").querySelector(".fb").innerHTML = `<p style="color:#FFB49F;margin:0">La cuota (${eur(q)}) no cubre ni los intereses del primer mes (${eur(s * i)}). Sube la cuota o negocia el tipo.</p>`; return; }
  let n = 0, int = 0; const L = [], Sd = [];
  while (s > 0.005 && n < 1200) { const it = s * i; int += it; s = s + it - q; n++; if (n % 12 === 0 || s <= 0) { L.push(Math.ceil(n / 12)); Sd.push(Math.max(0, s)); } }
  $("d-res").textContent = n < 12 ? `${n} meses` : `${Math.floor(n / 12)} años${n % 12 ? " y " + (n % 12) + " meses" : ""}`;
  $("d-int").textContent = eur(int); $("d-tot").textContent = eur(v("d-cap") + int);
  bars($("d-chart"), ["0", ...L.map(String)], [{ name: "Pendiente", color: C.coral, values: [v("d-cap"), ...Sd] }], { every: Math.ceil(L.length / 8), mats: ["coral"] });
}

const map = { c: compuesto, i: inflacion, h: hipoteca, e: emergencia, p: presupuesto, d: deuda };
document.querySelectorAll(".tool input[type=range]").forEach(r => r.addEventListener("input", () => map[r.id[0]]()));
Object.values(map).forEach(f => f());

/* un simulador visible cada vez */
const links = [...document.querySelectorAll(".tool-nav a")], tools = [...document.querySelectorAll(".tool")];
const IDS = tools.map(t => t.id);
const H0 = location.hash.slice(1);
function show(id, { scroll = false, from = "" } = {}) {
  if (!IDS.includes(id)) id = IDS[0];
  tools.forEach(t => t.hidden = t.id !== id);
  links.forEach(a => { const on = a.getAttribute("href") === "#" + id; a.classList.toggle("on", on); a.setAttribute("aria-current", on ? "true" : "false"); });
  if (location.hash !== "#" + id && (H0 || from)) history.replaceState(null, "", "#" + id);
  window.CAPTOOL = id;
  dispatchEvent(new CustomEvent("captool", { detail: { id, from } }));
  if (scroll && window.CAP && CAP.scrollTo) CAP.scrollTo("#calc", 0);
  window.ScrollTrigger && ScrollTrigger.refresh();
}
window.CAPshow = show;
links.forEach(a => a.addEventListener("click", e => { e.preventDefault(); e.stopImmediatePropagation(); show(a.getAttribute("href").slice(1), { scroll: true, from: "nav" }); }, true));
document.querySelectorAll('a[href="#calc"]').forEach(a => a.addEventListener("click", e => { e.preventDefault(); e.stopImmediatePropagation(); CAP.scrollTo && CAP.scrollTo("#calc", 0); }, true));
addEventListener("hashchange", () => show(location.hash.slice(1), { scroll: true }));
show(H0, { scroll: false });
if (IDS.includes(H0)) setTimeout(() => CAP.scrollTo && CAP.scrollTo("#calc", 0), 700);
})();
