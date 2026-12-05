// Genera toda la web en ../site. Uso: node build/build.mjs
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LESSONS, GLOSSARY, FAQ } from "./content.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "site");
export const BASE = "https://capitaliaes.github.io/autopilot-media";
const TODAY = new Date().toISOString().slice(0, 10);
const SOC = {
  ig: "https://www.instagram.com/capitalia.es/",
  tt: "https://www.tiktok.com/@capitalia02",
  yt: "https://www.youtube.com/channel/UC2le7fXdxwXhrGIYSadzlYg",
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
const ORG = { "@type": "Organization", "@id": BASE + "/#org", name: "CAPITALIA", url: BASE + "/", logo: BASE + "/assets/icon-512.png", sameAs: [SOC.ig, SOC.tt, SOC.yt], description: "Educación financiera en español, clara e independiente." };

function head({ path, title, desc, type = "website", extra = "", noindex = false }) {
  if (title.length > 65) title = title.replace(/\s*[|—–-]\s*CAPITALIA$/, "");
  if (desc && desc.length > 160) desc = desc.slice(0, desc.lastIndexOf(" ", 155)).replace(/[,:;.]$/, "") + "…";
  const depth = path.split("/").length - 1, r = depth ? "../".repeat(depth) : "";
  const url = BASE + "/" + (path === "index.html" ? "" : path);
  return { r, html: `<!DOCTYPE html>
<html lang="es" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index,follow,max-image-preview:large">'}
<meta name="theme-color" content="#1F35C9">
<meta property="og:type" content="${type}">
<meta property="og:locale" content="es_ES">
<meta property="og:site_name" content="CAPITALIA">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}/assets/og.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${BASE}/assets/og.png">
<link rel="icon" href="${r}assets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${r}assets/icon-512.png">
<link rel="manifest" href="${r}manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,500..900&family=Instrument+Serif:ital@1&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${r}assets/site.css">
${extra}
</head>
<body>
<a class="skip" href="#main">Saltar al contenido</a>
<div class="curtain" aria-hidden="true"><span>CAPITALIA</span></div>
<header class="nav">
  <a class="logo" href="${r}index.html" aria-label="CAPITALIA, inicio"><i>C</i>CAPITALIA</a>
  <nav aria-label="Principal"><ul>
    <li><a class="link" href="${r}academia.html">Academia</a></li>
    <li><a class="link" href="${r}herramientas.html">Herramientas</a></li>
    <li><a class="link" href="${r}glosario.html">Glosario</a></li>
    <li><a class="link" href="${r}sobre.html">Sobre</a></li>
  </ul></nav>
  <a class="cta" href="${r}newsletter.html">Newsletter</a>
  <button class="menu-btn" aria-expanded="false" aria-controls="sheet">Menú</button>
</header>
<div class="sheet" id="sheet" role="dialog" aria-label="Menú">
  <button class="x">Cerrar</button>
  <a href="${r}index.html">Inicio</a><a href="${r}academia.html">Academia</a><a href="${r}herramientas.html">Herramientas</a><a href="${r}glosario.html">Glosario</a><a href="${r}newsletter.html">Newsletter</a><a href="${r}sobre.html">Sobre</a>
  <div class="soc"><a href="${SOC.ig}" rel="me noopener">Instagram</a><a href="${SOC.tt}" rel="me noopener">TikTok</a><a href="${SOC.yt}" rel="me noopener">YouTube</a></div>
</div>
` };
}

function foot(r, scripts = "") {
  return `
<footer class="foot on-dark">
  <div class="top">
    <div><a class="logo" href="${r}index.html"><i>C</i>CAPITALIA</a><p class="muted" style="max-width:34ch;margin-top:18px">Educación financiera en español: clara, independiente y gratuita. Para decidir con criterio.</p>
      <a class="btn" style="margin-top:14px" href="${r}newsletter.html">Recibir la carta semanal <span class="ar">→</span></a></div>
    <div><h4>Aprender</h4><ul><li><a href="${r}academia.html">Academia</a></li>${LESSONS.slice(0, 4).map(l => `<li><a href="${r}academia/${l.slug}.html">${esc(l.title.split(":")[0])}</a></li>`).join("")}</ul></div>
    <div><h4>Herramientas</h4><ul><li><a href="${r}herramientas.html#compuesto">Interés compuesto</a></li><li><a href="${r}herramientas.html#inflacion">Inflación</a></li><li><a href="${r}herramientas.html#hipoteca">Hipoteca</a></li><li><a href="${r}herramientas.html#emergencia">Fondo de emergencia</a></li><li><a href="${r}herramientas.html#presupuesto">Presupuesto</a></li></ul></div>
    <div><h4>CAPITALIA</h4><ul><li><a href="${r}sobre.html">Sobre el proyecto</a></li><li><a href="${r}glosario.html">Glosario</a></li><li><a href="${r}enlaces.html">Enlaces</a></li><li><a href="${SOC.ig}" rel="me noopener">Instagram</a></li><li><a href="${SOC.tt}" rel="me noopener">TikTok</a></li><li><a href="${SOC.yt}" rel="me noopener">YouTube</a></li></ul></div>
  </div>
  <div class="word" aria-hidden="true">${"CAPITALIA".split("").map(c => `<span>${c}</span>`).join("")}</div>
  <div class="legal"><span>Contenido educativo. No constituye asesoramiento financiero, fiscal ni de inversión personalizado. Invertir conlleva riesgos, incluida la pérdida del capital.</span><span>© <span data-year></span> CAPITALIA · <a href="${r}privacidad.html">Privacidad</a> · <a href="${r}aviso-legal.html">Aviso legal</a></span></div>
</footer>
<script src="${r}assets/nl-config.js"></script>
<script src="${r}vendor/gsap.min.js" defer></script>
<script src="${r}vendor/ScrollTrigger.min.js" defer></script>

<script src="${r}assets/site.js" defer></script>
${scripts}
</body>
</html>`;
}

const nlBlock = (r, id = "nl") => `
<form class="nl-form" novalidate aria-label="Suscripción a la newsletter">
  <label class="sr" for="${id}">Tu email</label>
  <input class="inp" id="${id}" type="email" autocomplete="email" placeholder="tu@email.com" required>
  <input type="text" name="_honey" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true" aria-label="No rellenar este campo">
  <button class="btn" type="submit">Suscribirme <span class="ar">→</span></button>
</form>
<label class="consent"><input type="checkbox"><span>Acepto recibir la newsletter semanal y la <a href="${r}privacidad.html">política de privacidad</a>. Puedo darme de baja cuando quiera.</span></label>
<p class="msg" role="status"></p>`;

const TOOLS = [["compuesto", "Interés compuesto", "Cuánto puede crecer tu ahorro con aportaciones periódicas y el paso del tiempo."], ["inflacion", "Inflación", "Lo que pierde tu dinero parado: poder de compra año a año."], ["hipoteca", "Hipoteca", "Cuota mensual, intereses totales y cuadro de amortización."], ["emergencia", "Fondo de emergencia", "Tu colchón ideal según tus gastos y cuánto tardarás en reunirlo."], ["presupuesto", "Presupuesto 50/30/20", "Reparte tu sueldo en necesidades, deseos y ahorro."], ["deuda", "Salir de deudas", "Cuánto tardas en liquidar una deuda y lo que te cuesta en intereses."]];
const TOOL_OBJ = { compuesto: "o-hourglass", inflacion: "o-notes", hipoteca: "o-house", emergencia: "o-piggy", presupuesto: "o-calc", deuda: "o-card" };
const carousel = (r, mode) => {
  const pre = mode === "home" ? "herramientas.html" : "";
  return `<div class="cr" data-cr="${mode}">
  <div class="cr-stage">${TOOLS.map(([id, h], i) => `<a class="cr-it" href="${pre}#${id}" data-i="${i}" data-id="${id}"><span class="cr-fl"><img src="${r}assets/r/${TOOL_OBJ[id]}.webp" alt="${h}" width="900" height="900" ${i < 3 ? "" : 'loading="lazy" '}decoding="async" draggable="false"></span><span class="cr-sh" aria-hidden="true"></span><span class="cr-name">${h}</span></a>`).join("")}</div>
  <div class="cr-ui"><button class="sel-arrow" data-dir="-1" aria-label="Simulador anterior">←</button><div class="cr-info" aria-live="polite"><span class="cr-n">01 / 06</span><p class="cr-d">${TOOLS[0][2]}</p><a class="btn${mode === "home" ? " light" : ""} cr-go" href="${pre}#${TOOLS[0][0]}">Abrir el simulador <span class="ar">${mode === "home" ? "→" : "↓"}</span></a></div><button class="sel-arrow" data-dir="1" aria-label="Simulador siguiente">→</button></div>
</div>`;
};
const write = (p, s) => { const f = join(OUT, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s); };

const OBJ = { pie: "o-calc", shield: "o-piggy", bars: "o-hourglass", stairs: "compuesto", wave: "o-notes", tag: "o-notes", grid: "o-card", house: "o-house", eye: "o-lock", spiral: "o-gold", coin: "o-coin", rings: "o-coin", keys: "o-keys" };
/* ================= HOME ================= */
function home() {
  const { r, html } = head({ path: "index.html", title: "CAPITALIA — Educación financiera clara y en español", desc: "Aprende a manejar tu dinero con criterio: presupuesto, ahorro, inflación, interés compuesto, hipotecas y cómo evitar estafas. Lecciones, calculadoras y newsletter semanal gratuitas.",
    extra: ld({ "@context": "https://schema.org", "@graph": [ORG, { "@type": "WebSite", "@id": BASE + "/#web", url: BASE + "/", name: "CAPITALIA", inLanguage: "es-ES", publisher: { "@id": BASE + "/#org" } }, { "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }] }) + `<link rel="stylesheet" href="assets/home.css">` });
  const route = [
    ["Entender", "Ordena tu dinero", "Un presupuesto claro es el primer acto de libertad financiera.", "pie", "presupuesto-50-30-20"],
    ["Proteger", "Construye un escudo", "Un fondo de emergencia convierte un imprevisto en una molestia, no en una deuda.", "shield", "fondo-de-emergencia"],
    ["Crecer", "Deja trabajar al tiempo", "El interés compuesto premia una sola cosa por encima de todas: empezar pronto.", "bars", "interes-compuesto"],
    ["Crecer", "Vence a la inflación", "El dinero parado pierde valor cada año. Aprende a medirlo y a protegerlo.", "wave", "inflacion"],
    ["Proteger", "Detecta el engaño", "Las estafas parecen cada vez más profesionales. Sus señales, no.", "eye", "evitar-estafas-financieras"],
  ];
  const tools = [["compuesto", "Interés compuesto", "Cuánto puede crecer tu ahorro con aportaciones periódicas.", "bars"], ["inflacion", "Inflación", "Lo que pierde tu dinero parado con los años.", "wave"], ["hipoteca", "Hipoteca", "Cuota mensual, intereses totales y cuadro de amortización.", "house"], ["emergencia", "Fondo de emergencia", "Tu colchón ideal según tus gastos y tu situación.", "shield"], ["presupuesto", "Presupuesto 50/30/20", "Reparte tu sueldo en necesidades, deseos y ahorro.", "pie"], ["deuda", "Salir de deudas", "Cuánto tardas en liquidar una deuda y cuánto te cuesta.", "grid"]];
  const body = `
<div id="pre" aria-hidden="true"><div class="pre-in"><span class="pre-n">0</span><span class="pre-l">El dinero, por fin explicado</span></div></div>
<main id="main">
<section id="story" aria-label="Introducción">
  <div class="stage">
    <canvas id="gl" aria-hidden="true"></canvas>
    <div class="vignette"></div>
    <div class="ch on" data-hero>
      <p class="eyebrow">Educación financiera en español</p>
      <h1 class="d-xxl" data-lines data-delay="1500">El dinero,<br><span class="serif">por fin</span><br>explicado</h1>
      <div class="ch-foot rv" data-d="1.7"><p class="lead">Lecciones claras, herramientas que hacen las cuentas por ti y una carta semanal. Sin jerga, sin vender nada.</p>
        <div class="ctas"><a class="btn" href="academia.html">Empezar a aprender <span class="ar">→</span></a><a class="btn ghost" href="newsletter.html">Newsletter gratis</a></div></div>
    </div>
    <div class="ch" aria-hidden="true"><p class="eyebrow">Capítulo 1 · Entender</p><h2 class="d-xl">Cada euro<br>cuenta una<br><span class="serif">historia</span></h2><p class="lead">Lo que ganas y lo que decides hacer con ello. Entender a dónde va tu dinero vale más que cualquier truco.</p></div>
    <div class="ch" aria-hidden="true"><p class="eyebrow">Capítulo 2 · Proteger</p><h2 class="d-xl">Primero,<br>un <span class="serif">escudo</span></h2><p class="lead">Fondo de emergencia, seguros sensatos y ojo para las estafas. Proteger lo que tienes te permite crecer sin miedo.</p></div>
    <div class="ch" aria-hidden="true"><p class="eyebrow">Capítulo 3 · Crecer</p><h2 class="d-xl">El tiempo<br><span class="serif">compone</span></h2><p class="lead">Aportaciones constantes, costes bajos y paciencia. No es magia: es matemática que premia empezar pronto.</p></div>
    <div class="hud" aria-hidden="true"><span class="hud-n">00</span><div class="hud-bar"><i></i></div><span>Desliza</span></div>
  </div>
</section>

<section class="on-dark" aria-label="Temas">
  <div class="marq"><div class="tr">${["Presupuesto", "Ahorro", "Inflación", "Interés compuesto", "Fondos indexados", "Hipotecas", "TAE", "Estafas", "Jubilación"].map((w, i) => `<span class="${i % 2 ? "o" : ""}">${w}</span><span><em>●</em></span>`).join("")}</div></div>
</section>

<section class="band" id="manifiesto">
  <div class="wrap">
    <p class="eyebrow">Por qué existe CAPITALIA</p>
    <p class="mani" id="mani">Nadie nos enseñó a manejar el dinero en el colegio. Por eso lo explicamos como nos habría gustado aprenderlo: con números reales, sin prisas, sin promesas de hacerte rico y sin venderte ningún producto.</p>
    <div class="stats">
      <div class="stat rv"><b><span data-count="100000">100.000</span> €</b><p>Cobertura del Fondo de Garantía de Depósitos por titular y entidad en España.</p></div>
      <div class="stat rv" data-d=".1"><b><span data-count="72">72</span></b><p>La regla para saber, de cabeza, en cuántos años se duplica tu dinero.</p></div>
      <div class="stat rv" data-d=".2"><b>3–<span data-count="6">6</span></b><p>Meses de gastos esenciales: el colchón de emergencia de referencia.</p></div>
    </div>
  </div>
</section>

<section class="route on-cobalt" id="ruta" aria-label="La ruta CAPITALIA">
  <div class="route-pin">
    <div class="route-head"><p class="eyebrow">La ruta</p><h2 class="d-l">Cinco pasos<br>hacia el <span class="serif">criterio</span></h2></div>
    <div class="route-track">
      ${route.map(([cat, h, p, art, slug], i) => `<article class="rcard"><img class="rc-img" src="assets/r/${OBJ[art]}.webp" alt="" width="1000" height="1000" loading="lazy" decoding="async"><div class="rc-t"><span class="tag">${i + 1} · ${cat}</span><h3 class="d-m">${h}</h3><p>${p}</p><a class="btn light" href="academia/${slug}.html">Leer la lección <span class="ar">→</span></a></div></article>`).join("")}
    </div>
  </div>
</section>

<section class="band on-dark tm" id="maquina">
  <div class="wrap">
    <div class="tm-head"><div><p class="eyebrow">Máquina del tiempo</p><h2 class="d-l" data-lines>¿Cuánto vale<br>empezar hoy?</h2></div><p class="lead muted">Mueve los controles. Cada columna es tu dinero cada cinco años: en blanco lo que aportas, en coral lo que añade el interés compuesto.</p></div>
    <div class="tm-grid">
      <div class="tm-ctl">
        <div class="field"><label for="tm-m">Aportación mensual <output id="tm-mo"></output></label><input id="tm-m" type="range" min="25" max="1000" step="25" value="150"></div>
        <div class="field"><label for="tm-r">Rentabilidad anual supuesta <output id="tm-ro"></output></label><input id="tm-r" type="range" min="0" max="10" step=".5" value="5"></div>
        <div class="field"><label for="tm-y">Años <output id="tm-yo"></output></label><input id="tm-y" type="range" min="5" max="40" step="5" value="30"></div>
        <div class="tm-res"><span>Resultado estimado</span><b id="tm-tot">0 €</b><small><span id="tm-ap"></span> aportados · <span id="tm-in"></span> de intereses</small></div>
        <p class="note muted">Simulación educativa con capitalización mensual y rentabilidad constante. No es una previsión: los mercados suben y bajan, y no incluye comisiones ni impuestos.</p>
      </div>
      <div class="tm-viz" role="img" aria-label="Pilas de monedas: crecimiento por quinquenio"><div id="tm-viz"></div><canvas id="tm-cv" aria-hidden="true"></canvas></div>
    </div>
  </div>
</section>

<section class="infl" id="inflacion" aria-label="El efecto de la inflación">
  <div class="infl-pin">
    <div class="infl-txt"><p class="eyebrow">Inflación</p><h2 class="d-l">Tus 100 €<br>se <span class="serif">encogen</span></h2><p class="lead muted">Con una inflación del 3 % anual, esto es lo que compran 100 € guardados en un cajón con el paso de los años.</p></div>
    <div class="infl-viz"><canvas id="if-cv" aria-hidden="true"></canvas><img class="infl-img" src="assets/r/o-coin.webp" alt="" width="900" height="900" decoding="async"><div class="infl-coin"><span id="if-v">100 €</span><small id="if-y">Hoy</small></div></div>
    <div class="infl-scale" aria-hidden="true"><span>Hoy</span><span>10 años</span><span>20 años</span><span>30 años</span></div>
  </div>
</section>

<section class="band" id="academia">
  <div class="wrap">
    <div class="sec-head"><div><p class="eyebrow">Academia</p><h2 class="d-l" data-lines>Ocho lecciones<br>para empezar</h2></div><a class="btn ghost" href="academia.html">Ver la academia <span class="ar">→</span></a></div>
    <ol class="lessons" id="lessons">
      ${LESSONS.map((l, i) => `<li><a href="academia/${l.slug}.html" data-obj="${OBJ[l.art]}"><span class="ln">${String(i + 1).padStart(2, "0")}</span><span class="lt">${esc(l.title)}</span><span class="lc">${l.cat}</span><span class="lm">${l.min} min</span></a></li>`).join("")}
    </ol>
  </div>
  <div class="peek" id="peek" aria-hidden="true"><img alt="" width="1000" height="1000"></div>
</section>

<section class="band on-cobalt" id="herramientas">
  <div class="wrap">
    <div class="sec-head"><div><p class="eyebrow">Herramientas</p><h2 class="d-l" data-lines>Haz tus<br>propias cuentas</h2></div><a class="btn light" href="herramientas.html">Todas las herramientas <span class="ar">→</span></a></div>
    ${carousel(r, "home")}
  </div>
</section>

<section class="on-dark gl-strip" aria-label="Glosario">
  <div class="marq"><div class="tr" data-dir="r">${GLOSSARY.slice(0, 18).map(([t]) => `<span class="o">${esc(t)}</span><span><em>●</em></span>`).join("")}</div></div>
  <div class="gl-cta"><p class="lead">${GLOSSARY.length} términos financieros explicados en una frase.</p><a class="btn" href="glosario.html">Abrir el glosario <span class="ar">→</span></a></div>
</section>

<section class="band nl" id="newsletter">
  <div class="wrap nl-grid">
    <div>
      <p class="eyebrow" style="color:var(--ink)">La Carta de CAPITALIA</p>
      <h2 class="d-xl" data-lines>Una idea<br>financiera<br>cada lunes</h2>
      <p class="lead" style="margin:26px 0 30px">Cinco minutos: un concepto explicado, una cifra que importa y un hábito para la semana. Gratis y con baja en un clic.</p>
      ${nlBlock(r, "nl-home")}
    </div>
    <article class="letter" id="letter" aria-label="Ejemplo de carta">
      <small>La Carta · Edición nº 1</small>
      <h3 class="d-m">Paga primero a tu yo del futuro</h3>
      <p>Programa una transferencia automática a tu cuenta de ahorro el mismo día que cobras. Lo que no ves, no lo gastas: el ahorro deja de depender de la fuerza de voluntad.</p>
      <ul><li><b>Concepto:</b> el ahorro automático</li><li><b>Cifra:</b> 3 a 6 meses de gastos, el colchón de referencia</li><li><b>Hábito:</b> revisa hoy tus suscripciones</li></ul>
      <span class="stamp">C</span>
    </article>
  </div>
</section>

<section class="band" id="faq">
  <div class="wrap faq-grid">
    <div><p class="eyebrow">Preguntas frecuentes</p><h2 class="d-l" data-lines>Lo que<br>sueles<br>preguntar</h2></div>
    <div class="acc">${FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>
  </div>
</section>
</main>`;
  write("index.html", html + body + foot(r, `<script src="assets/carousel.js" defer></script><script type="module" src="assets/home.js"></script>`));
}

/* ================= INTERIOR PAGES ================= */
let OBJ_ROOT = "";
function phero(eyebrow, title, lead, art = "spiral", seed = 5, crumbs = "", obj = "") {
  return `<section class="phero${obj ? " has3d" : ""}" data-hero><canvas class="bg" data-art="${art}" data-seed="${seed}" aria-hidden="true"></canvas>${obj ? `<div class="p3d" aria-hidden="true"><img src="${OBJ_ROOT}assets/r/${OBJ[obj] || obj}.webp" alt="" width="900" height="900" decoding="async"></div>` : ""}<div class="wrap">${crumbs}<p class="eyebrow">${eyebrow}</p><h1 class="d-xl" data-lines data-delay="350">${title}</h1>${lead ? `<p class="lead rv" data-d=".4">${lead}</p>` : ""}</div></section>`;
}

function academia() {
  const { r, html } = head({ path: "academia.html", title: "Academia CAPITALIA — Lecciones de educación financiera gratis", desc: "Lecciones gratuitas de finanzas personales en español: presupuesto, fondo de emergencia, interés compuesto, inflación, TAE, fondos indexados, hipotecas y estafas.",
    extra: ld({ "@context": "https://schema.org", "@type": "ItemList", name: "Academia CAPITALIA", itemListElement: LESSONS.map((l, i) => ({ "@type": "ListItem", position: i + 1, url: `${BASE}/academia/${l.slug}.html`, name: l.title })) }) });
  const cats = ["Todas", "Entender", "Proteger", "Crecer"];
  write("academia.html", html + `<main id="main">${phero("Academia", "Aprende<br>a tu ritmo", "Ocho lecciones de diez minutos, ordenadas para que cada una se apoye en la anterior. Todas gratuitas, sin registro.", "spiral", 9, "", "stairs")}
<section class="band"><div class="wrap">
  <div class="filters" role="group" aria-label="Filtrar por bloque">${cats.map((c, i) => `<button class="chip${i ? "" : " on"}" data-f="${c}" aria-pressed="${i ? "false" : "true"}">${c}</button>`).join("")}</div>
  <div class="grid g3" id="lgrid">${LESSONS.map((l, i) => `<a class="tile rv" data-cat="${l.cat}" data-d="${(i % 3) * .08}" href="academia/${l.slug}.html"><div class="art obj"><img src="assets/r/${OBJ[l.art]}.webp" alt="" width="1000" height="1000" loading="lazy" decoding="async"></div><span class="tag">${l.cat} · ${l.min} min</span><h3>${esc(l.title)}</h3><p>${esc(l.desc)}</p><span class="go">Leer <b>→</b></span></a>`).join("")}</div>
</div></section></main>` + foot(r, `<script>addEventListener("DOMContentLoaded",()=>{const b=[...document.querySelectorAll(".chip")],t=[...document.querySelectorAll("#lgrid .tile")];b.forEach(x=>x.addEventListener("click",()=>{b.forEach(y=>{y.classList.toggle("on",y===x);y.setAttribute("aria-pressed",y===x)});t.forEach(c=>c.hidden=!(x.dataset.f==="Todas"||c.dataset.cat===x.dataset.f));window.ScrollTrigger&&ScrollTrigger.refresh()}))})</script>`));

  LESSONS.forEach((l, i) => {
    OBJ_ROOT = "../";
    const path = `academia/${l.slug}.html`;
    const { r, html } = head({ path, type: "article", title: `${l.seo} | CAPITALIA`, desc: l.desc,
      extra: ld({ "@context": "https://schema.org", "@graph": [
        { "@type": "Article", headline: l.title, description: l.desc, inLanguage: "es-ES", datePublished: "2026-12-03", dateModified: TODAY, mainEntityOfPage: `${BASE}/${path}`, image: `${BASE}/assets/og.png`, author: { "@id": BASE + "/#org" }, publisher: { "@id": BASE + "/#org" }, articleSection: l.cat, timeRequired: `PT${l.min}M` },
        { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Inicio", item: BASE + "/" }, { "@type": "ListItem", position: 2, name: "Academia", item: BASE + "/academia.html" }, { "@type": "ListItem", position: 3, name: l.title, item: `${BASE}/${path}` }] }, ORG] }) });
    const prev = LESSONS[i - 1], next = LESSONS[i + 1];
    const body = `<div class="progress-bar" aria-hidden="true"></div><main id="main">${phero(`${l.cat} · ${l.min} min de lectura`, l.title.replace(/: /, ":<br>"), l.lead, l.art, i + 11, `<nav class="crumbs" aria-label="Ruta"><a href="../index.html">Inicio</a> / <a href="../academia.html">Academia</a></nav>`, l.art)}
<div class="art-layout">
  <aside class="toc" aria-label="En esta lección"><b>En esta lección</b>${l.sections.map(([id, h]) => `<a href="#${id}">${h}</a>`).join("")}</aside>
  <article class="prose">
    <div class="keys"><b>Lo esencial</b><ul>${l.keys.map(k => `<li>${k}</li>`).join("")}</ul></div>
    ${l.sections.map(([id, h, b]) => `<section id="${id}"><h2>${h}</h2>${b}</section>`).join("")}
    <p class="muted" style="font-size:14px;margin-top:48px">Contenido educativo e informativo, revisado el ${TODAY.split("-").reverse().join("/")}. No constituye asesoramiento financiero, fiscal ni de inversión personalizado.</p>
  </article>
</div>
<section class="band on-dark" style="padding-block:70px"><div class="wrap pn">
  ${prev ? `<a href="${prev.slug}.html"><small>← Anterior</small><span class="d-s">${esc(prev.title)}</span></a>` : `<span></span>`}
  ${next ? `<a href="${next.slug}.html" style="text-align:right"><small>Siguiente →</small><span class="d-s">${esc(next.title)}</span></a>` : `<a href="../herramientas.html" style="text-align:right"><small>Siguiente →</small><span class="d-s">Pon a prueba lo aprendido con las herramientas</span></a>`}
</div></section>
<section class="band nl" style="padding-block:90px"><div class="wrap" style="max-width:820px"><h2 class="d-l" style="margin-bottom:20px">Una idea financiera cada lunes</h2>${nlBlock(r, "nl-" + i)}</div></section>
</main>`;
    write(path, html + body + foot(r));
  });
  OBJ_ROOT = "";
}

function herramientas() {
  const { r, html } = head({ path: "herramientas.html", title: "Calculadoras financieras gratis: hipoteca, ahorro e inflación", desc: "Calculadoras gratuitas en español: interés compuesto, inflación, cuota de hipoteca, fondo de emergencia, presupuesto 50/30/20 y salida de deudas. Con explicación de cada resultado.",
    extra: `<link rel="stylesheet" href="assets/tools.css">` + ld({ "@context": "https://schema.org", "@type": "WebApplication", name: "Calculadoras financieras CAPITALIA", applicationCategory: "FinanceApplication", operatingSystem: "Web", inLanguage: "es-ES", offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" }, url: BASE + "/herramientas.html" }) });
  const T = (id, eyebrow, h, intro, ctl, out, note) => `
<section class="tool band" id="${id}"><div class="wrap tool-grid">
  <div class="tool-l"><p class="eyebrow">${eyebrow}</p><h2 class="d-l">${h}</h2><p class="lead muted" style="margin:18px 0 30px">${intro}</p>${ctl}</div>
  <div class="tool-r">${out}<p class="note muted">${note}</p></div>
</div></section>`;
  const F = (id, label, min, max, step, val) => `<div class="field"><label for="${id}">${label} <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
  const body = `<main id="main">
<section class="sel3d on-dark" aria-label="Elige un simulador">
  <div class="sel-copy"><p class="eyebrow">Herramientas</p><h1 class="d-xl" data-lines data-delay="350">Elige tu<br><span class="serif">simulador</span></h1><p class="lead muted">Seis calculadoras con fórmulas estándar y supuestos a la vista. Gira el carrusel o elige abajo. Tus datos no salen de tu navegador.</p></div>
  <div class="sel-stage">${carousel(r, "tools")}</div>
</section>
<div id="calc"></div>
<nav class="tool-nav" aria-label="Calculadoras"><button class="tn-arr" type="button" data-dir="-1" aria-label="Simulador anterior">←</button>${[["compuesto", "Interés compuesto"], ["inflacion", "Inflación"], ["hipoteca", "Hipoteca"], ["emergencia", "Fondo de emergencia"], ["presupuesto", "Presupuesto"], ["deuda", "Deudas"]].map(([id, t], i) => `<a href="#${id}" style="--d:${-i * .9}s"><span class="tn-fl"><img src="assets/r/${TOOL_OBJ[id]}.webp" alt="" width="900" height="900" decoding="async" draggable="false"></span><span class="tn-t">${t}</span></a>`).join("")}<button class="tn-arr" type="button" data-dir="1" aria-label="Simulador siguiente">→</button></nav>
<div class="tool-track" id="tool-track" tabindex="-1">
${T("compuesto", "Calculadora 1", "Interés compuesto", "Calcula cuánto puede crecer un ahorro con aportaciones periódicas y una rentabilidad anual supuesta.",
  F("c-ini", "Capital inicial", 0, 100000, 500, 2000) + F("c-mes", "Aportación mensual", 0, 2000, 25, 150) + F("c-tasa", "Rentabilidad anual supuesta", 0, 12, .5, 5) + F("c-anos", "Años", 1, 45, 1, 25),
  `<div class="big-out"><span>Valor final estimado</span><b id="c-res"></b><div class="kv"><span>Aportado <b id="c-ap"></b></span><span>Intereses <b id="c-in"></b></span></div></div><div class="chart chart3d" id="c-chart"><div class="fb"></div><canvas aria-hidden="true"></canvas></div>`,
  "Capitalización mensual y rentabilidad constante. Las rentabilidades reales varían, pueden ser negativas y no están garantizadas. No incluye comisiones ni impuestos.")}
${T("inflacion", "Calculadora 2", "Inflación", "Descubre cuánto poder de compra pierde una cantidad de dinero que no rinde nada.",
  F("i-cap", "Cantidad", 1000, 100000, 1000, 10000) + F("i-inf", "Inflación anual supuesta", 0, 10, .5, 3) + F("i-anos", "Años", 1, 40, 1, 20),
  `<div class="big-out"><span>Poder de compra al final</span><b id="i-res"></b><div class="kv"><span>Pérdida <b id="i-loss"></b></span><span>Necesitarás <b id="i-need"></b> para comprar lo mismo</span></div></div><div class="chart chart3d" id="i-chart"><div class="fb"></div><canvas aria-hidden="true"></canvas></div>`,
  "Inflación constante. El INE publica cada mes el IPC, la medida oficial de la inflación en España.")}
${T("hipoteca", "Calculadora 3", "Hipoteca", "Calcula la cuota mensual con el sistema francés, el habitual en España, y cuánto pagarás en intereses.",
  F("h-cap", "Importe del préstamo", 30000, 600000, 5000, 150000) + F("h-tipo", "Tipo de interés anual", 0, 8, .05, 3) + F("h-anos", "Plazo en años", 5, 40, 1, 25),
  `<div class="big-out"><span>Cuota mensual</span><b id="h-res"></b><div class="kv"><span>Intereses totales <b id="h-int"></b></span><span>Total a pagar <b id="h-tot"></b></span></div></div><div class="chart chart3d" id="h-chart"><div class="fb"></div><canvas aria-hidden="true"></canvas></div><details class="amort"><summary>Ver cuadro de amortización anual</summary><div class="scroll"><table><thead><tr><th>Año</th><th class="n">Cuotas</th><th class="n">Intereses</th><th class="n">Capital</th><th class="n">Pendiente</th></tr></thead><tbody id="h-tab"></tbody></table></div></details>`,
  "Tipo constante durante todo el plazo (equivalente a una hipoteca fija). No incluye seguros, comisiones, impuestos ni gastos de compraventa.")}
${T("emergencia", "Calculadora 4", "Fondo de emergencia", "Calcula tu colchón objetivo según tus gastos esenciales y tu estabilidad de ingresos, y cuánto tardarás en reunirlo.",
  F("e-gas", "Gastos esenciales al mes", 300, 5000, 50, 1200) + F("e-mes", "Meses de cobertura", 3, 12, 1, 6) + F("e-aho", "Lo que puedes ahorrar al mes", 25, 2000, 25, 200) + F("e-ya", "Lo que ya tienes ahorrado", 0, 30000, 250, 1000),
  `<div class="big-out"><span>Tu objetivo</span><b id="e-res"></b><div class="kv"><span>Te faltan <b id="e-falta"></b></span><span>Lo tendrás en <b id="e-t"></b></span></div></div><div class="meter"><i id="e-bar"></i></div><div class="chart chart3d tall" id="e-chart"><div class="fb"></div><canvas aria-hidden="true"></canvas></div>`,
  "Referencia habitual: de 3 a 6 meses de gastos esenciales; más si tus ingresos son variables o tienes personas a tu cargo.")}
${T("presupuesto", "Calculadora 5", "Presupuesto 50/30/20", "Reparte tus ingresos netos mensuales en necesidades, deseos y ahorro, y adapta los porcentajes a tu realidad.",
  F("p-ing", "Ingresos netos al mes", 500, 8000, 50, 1800) + F("p-nec", "Necesidades (%)", 30, 80, 5, 50) + F("p-aho", "Ahorro (%)", 5, 40, 5, 20),
  `<div class="chart chart3d tall" id="p-chart"><div class="fb"><svg id="p-pie" viewBox="0 0 200 200" role="img" aria-label="Reparto del presupuesto"></svg></div><canvas aria-hidden="true"></canvas></div><div class="kv col" id="p-kv"></div>`,
  "Los deseos son lo que queda tras necesidades y ahorro. Si tu vivienda supera el 35–40 % del sueldo, prueba un 60/20/20 o un 70/10/20.")}
${T("deuda", "Calculadora 6", "Salir de deudas", "Calcula cuántos meses tardarás en liquidar una deuda con una cuota fija y cuánto pagarás en intereses.",
  F("d-cap", "Deuda pendiente", 500, 50000, 250, 5000) + F("d-tae", "Interés anual aproximado", 1, 30, .5, 20) + F("d-cuota", "Cuota mensual", 25, 2000, 25, 200),
  `<div class="big-out"><span>Tiempo hasta liquidarla</span><b id="d-res"></b><div class="kv"><span>Intereses totales <b id="d-int"></b></span><span>Total pagado <b id="d-tot"></b></span></div></div><div class="chart chart3d" id="d-chart"><div class="fb"></div><canvas aria-hidden="true"></canvas></div>`,
  "Cálculo con interés mensual constante sobre el saldo pendiente. Si la cuota no cubre los intereses, la deuda nunca baja: es la trampa de las tarjetas revolving.")}
</div>
<p class="trk-hint" aria-hidden="true">Desliza hacia los lados para cambiar de simulador</p>
</main>`;
  write("herramientas.html", html + body + foot(r, `<script src="assets/tools.js" defer></script><script src="assets/carousel.js" defer></script><script type="module" src="assets/tools3d.js"></script>`));
}

function glosario() {
  const { r, html } = head({ path: "glosario.html", title: "Glosario financiero: términos explicados en una frase | CAPITALIA", desc: `Glosario de finanzas personales en español con ${GLOSSARY.length} términos explicados en una frase: TAE, TIN, Euríbor, inflación, IPC, fondo indexado, ETF y más.`,
    extra: ld({ "@context": "https://schema.org", "@type": "DefinedTermSet", name: "Glosario CAPITALIA", inLanguage: "es-ES", hasDefinedTerm: GLOSSARY.map(([t, d]) => ({ "@type": "DefinedTerm", name: t, description: d })) }) });
  const L0 = t => t[0].toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const letters = [...new Set(GLOSSARY.map(([t]) => L0(t)))].sort();
  const slug = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-");
  write("glosario.html", html + `<main id="main">${phero("Glosario", "Palabras<br>que conviene<br>dominar", `${GLOSSARY.length} términos financieros, cada uno en una frase.`, "rings", 41, "", "coin")}
<section class="band"><div class="wrap">
  <div class="gl-tools"><label class="sr" for="gq">Buscar término</label><input class="inp" id="gq" type="search" placeholder="Buscar: TAE, Euríbor, inflación…" autocomplete="off"><nav class="az" aria-label="Letras">${letters.map(l => `<a href="#l-${l}">${l}</a>`).join("")}</nav></div>
  <p class="muted" id="gcount" role="status"></p>
  <div class="gl-list">${letters.map(L => `<div class="gl-sec" id="l-${L}"><h2 class="d-l">${L}</h2><dl>${GLOSSARY.filter(([t]) => L0(t) === L).map(([t, d]) => `<div class="gl-it" id="${slug(t)}"><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join("")}</dl></div>`).join("")}</div>
</div></section></main>` + foot(r, `<script>addEventListener("DOMContentLoaded",()=>{const q=document.getElementById("gq"),it=[...document.querySelectorAll(".gl-it")],secs=[...document.querySelectorAll(".gl-sec")],c=document.getElementById("gcount");const n=s=>s.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");q.addEventListener("input",()=>{const v=n(q.value.trim());let k=0;it.forEach(e=>{const m=!v||n(e.textContent).includes(v);e.hidden=!m;if(m)k++});secs.forEach(s=>s.hidden=![...s.querySelectorAll(".gl-it")].some(e=>!e.hidden));c.textContent=v?k+" resultado"+(k===1?"":"s"):"";window.ScrollTrigger&&ScrollTrigger.refresh()})})</script>`));
}

function newsletter() {
  const { r, html } = head({ path: "newsletter.html", title: "La Carta de CAPITALIA: newsletter semanal de finanzas personales", desc: "Newsletter gratuita cada lunes: un concepto financiero explicado, una cifra que importa y un hábito para la semana. Cinco minutos de lectura." });
  write("newsletter.html", html + `<main id="main">${phero("Newsletter", "Una idea<br>financiera<br>cada lunes", "Un concepto explicado, una cifra que importa y un hábito para la semana. Cinco minutos de lectura, gratis y con baja en un clic.", "rings", 51, "", "tag")}
<section class="band nl"><div class="wrap nl-grid"><div><h2 class="d-l" style="margin-bottom:24px">Suscríbete</h2>${nlBlock(r, "nl-page")}
  <ul class="checks"><li>Cada lunes por la mañana</li><li>Sin publicidad ni productos</li><li>Datos de fuentes oficiales</li><li>Baja respondiendo «BAJA»</li></ul></div>
  <article class="letter" aria-label="Última edición"><small id="ed-date">La Carta · Edición nº 1</small><h3 class="d-m" id="ed-title">Paga primero a tu yo del futuro</h3><p id="ed-body">Programa una transferencia automática a tu cuenta de ahorro el mismo día que cobras. Lo que no ves, no lo gastas.</p><ul id="ed-list"><li><b>Concepto:</b> el ahorro automático</li><li><b>Cifra:</b> 3 a 6 meses de gastos, el colchón de referencia</li><li><b>Hábito:</b> revisa hoy tus suscripciones</li></ul><span class="stamp">C</span></article>
</div></section>
<section class="band" style="padding-top:0"><div class="wrap"><p class="eyebrow">Archivo</p><h2 class="d-l" style="margin-bottom:30px">Ediciones anteriores</h2><div class="archive acc" id="archive"><p class="muted">Cargando…</p></div></div></section>
</main>` + foot(r, `<script>addEventListener("DOMContentLoaded",()=>{const A=document.getElementById("archive");fetch("data/ediciones.json",{cache:"no-store"}).then(r=>r.json()).then(eds=>{eds.sort((a,b)=>b.numero-a.numero);A.textContent="";if(!eds.length){A.textContent="Pronto publicaremos aquí las ediciones.";return}const t=(id,txt)=>{document.getElementById(id).textContent=txt};const L=eds[0];t("ed-date","La Carta · Edición nº "+L.numero+" · "+L.fecha);t("ed-title",L.titulo);t("ed-body",L.resumen);const ul=document.getElementById("ed-list");ul.textContent="";(L.puntos||[]).forEach(p=>{const li=document.createElement("li");li.textContent=p;ul.appendChild(li)});eds.forEach(e=>{const d=document.createElement("details");const s=document.createElement("summary");s.textContent="Nº "+e.numero+" · "+e.titulo+" · "+e.fecha;d.appendChild(s);String(e.cuerpo||e.resumen||"").split(/\\n\\n+/).forEach(par=>{const p=document.createElement("p");p.textContent=par;d.appendChild(p)});A.appendChild(d)})}).catch(()=>{A.textContent="No se ha podido cargar el archivo."})})</script>`));
}

function sobre() {
  const { r, html } = head({ path: "sobre.html", title: "Sobre CAPITALIA — Educación financiera independiente", desc: "Qué es CAPITALIA, cómo trabajamos y nuestros principios: claridad, fuentes oficiales, independencia y cero promesas de rentabilidad." });
  const P = [["Claridad", "Si no se entiende a la primera, lo reescribimos. Sin jerga y con ejemplos con números."], ["Fuentes oficiales", "Cifras del INE, Banco de España, CNMV y Agencia Tributaria. Si una cifra no se puede comprobar, no se publica."], ["Independencia", "No vendemos productos financieros ni cobramos por recomendarlos."], ["Cero promesas", "Nadie sabe qué hará el mercado mañana. Enseñamos criterio, no atajos."]];
  write("sobre.html", html + `<main id="main">${phero("Sobre CAPITALIA", "Criterio,<br>no <span class='serif'>atajos</span>", "CAPITALIA es un proyecto de educación financiera en español para personas que quieren entender su dinero y decidir por sí mismas.", "spiral", 61, "", "o-gold")}
<section class="band"><div class="wrap"><p class="mani" id="mani">Creemos que entender el dinero no debería depender de tener un amigo banquero. Por eso explicamos las finanzas personales con la misma calma con la que se explica una receta: ingredientes, pasos y errores habituales.</p></div></section>
<section class="band on-dark"><div class="wrap"><p class="eyebrow">Principios</p><h2 class="d-l" style="margin-bottom:50px">Cómo trabajamos</h2><div class="grid g4">${P.map(([h, p], i) => `<div class="princ rv" data-d="${i * .08}"><span class="pn-n">${i + 1}</span><h3 class="d-s">${h}</h3><p class="muted">${p}</p></div>`).join("")}</div></div></section>
<section class="band"><div class="wrap two-col"><div><p class="eyebrow">Síguenos</p><h2 class="d-l">Píldoras cada semana</h2></div><div class="soc-big"><a href="${SOC.ig}" rel="me noopener">Instagram <span>@capitalia.es →</span></a><a href="${SOC.tt}" rel="me noopener">TikTok <span>@capitalia02 →</span></a><a href="${SOC.yt}" rel="me noopener">YouTube <span>CAPITALIA →</span></a></div></div></section>
</main>` + foot(r, ``));
}

function enlaces() {
  const { r, html } = head({ path: "enlaces.html", title: "CAPITALIA — Enlaces", desc: "Todos los enlaces de CAPITALIA: web, newsletter, lecciones, calculadoras y redes sociales.", extra: `<link rel="stylesheet" href="assets/links.css">` });
  const L = [["Web de CAPITALIA", "index.html", true], ["Newsletter gratis · cada lunes", "newsletter.html", true], ["Academia: 8 lecciones", "academia.html"], ["Calculadora de interés compuesto", "herramientas.html#compuesto"], ["Calculadora de hipoteca", "herramientas.html#hipoteca"], ["Cómo detectar una estafa", "academia/evitar-estafas-financieras.html"], ["Glosario financiero", "glosario.html"], ["Instagram", SOC.ig], ["TikTok", SOC.tt], ["YouTube", SOC.yt]];
  write("enlaces.html", html + `<main id="main" class="lk"><canvas class="bg" data-art="spiral" data-seed="77" aria-hidden="true"></canvas><div class="lk-in"><div class="lk-av">C</div><h1 class="d-l">CAPITALIA</h1><p>Educación financiera clara y en español</p><ul>${L.map(([t, u, hi]) => `<li><a class="${hi ? "hi" : ""}" href="${u}"${u.startsWith("http") ? ' rel="me noopener"' : ""}>${t}<span>→</span></a></li>`).join("")}</ul></div></main>` + foot(r));
}

function legal() {
  const pages = [
    ["privacidad.html", "Política de privacidad", "Cómo trata CAPITALIA los datos de las personas suscritas a su newsletter.", `<h2>Qué datos tratamos</h2><p>Únicamente tu dirección de email cuando te suscribes a La Carta de CAPITALIA, junto con la fecha y el registro de tu consentimiento.</p><h2>Para qué</h2><p>Para enviarte la newsletter semanal de educación financiera. No vendemos ni cedemos tus datos a terceros con fines comerciales.</p><h2>Encargados del tratamiento</h2><p>El formulario de alta se procesa a través de un servicio de formularios que reenvía tu email a la cuenta de correo de CAPITALIA, y los envíos se realizan desde Gmail (Google).</p><h2>Base legal y conservación</h2><p>Tu consentimiento (art. 6.1.a del RGPD). Conservamos el email mientras sigas suscrito; al darte de baja se elimina de la lista de envío.</p><h2>Tus derechos</h2><p>Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad respondiendo a cualquier newsletter o por mensaje directo a @capitalia.es en Instagram. También puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p><h2>Cookies</h2><p>Esta web no utiliza cookies de seguimiento ni de publicidad. Las calculadoras funcionan en tu navegador y no envían tus datos a ningún servidor.</p>`],
    ["aviso-legal.html", "Aviso legal", "Condiciones de uso y naturaleza educativa de los contenidos de CAPITALIA.", `<h2>Naturaleza del contenido</h2><p>Todos los contenidos, lecciones, calculadoras y newsletters de CAPITALIA tienen carácter exclusivamente educativo e informativo. No constituyen asesoramiento financiero, fiscal, jurídico ni recomendación personalizada de inversión, y no sustituyen el consejo de un profesional habilitado.</p><h2>Riesgos</h2><p>Toda inversión conlleva riesgo, incluida la posible pérdida del capital invertido. Las rentabilidades pasadas o simuladas no garantizan resultados futuros.</p><h2>Propiedad intelectual</h2><p>Los textos, diseños y herramientas de esta web pertenecen a CAPITALIA salvo indicación en contrario. Se permite citarlos enlazando a la fuente.</p><h2>Enlaces externos</h2><p>Las referencias a organismos públicos (CNMV, Banco de España, INE, INCIBE, Agencia Tributaria) se ofrecen como fuentes oficiales; CAPITALIA no se responsabiliza de sus contenidos.</p><h2>Contacto</h2><p>Por mensaje directo a @capitalia.es en Instagram.</p>`],
  ];
  pages.forEach(([p, t, d, b]) => { const { r, html } = head({ path: p, title: `${t} | CAPITALIA`, desc: d }); write(p, html + `<main id="main">${phero("Legal", t, "", "rings", 3)}<div class="art-layout" style="grid-template-columns:1fr;max-width:820px"><article class="prose">${b}</article></div></main>` + foot(r)); });
  // 404: rutas absolutas porque GitHub Pages la sirve desde cualquier ruta
  const abs = s => s.replace(/(href|src)="(?!https?:|#|data:)(?:\.\.\/)*([^"]*)"/g, (m, a, u) => `${a}="${BASE}/${u}"`);
  const { html } = head({ path: "404.html", title: "Página no encontrada | CAPITALIA", desc: "Esta página no existe.", noindex: true });
  write("404.html", abs(html + `<main id="main">${phero("Error 404", "Aquí no<br>hay dinero", "La página que buscas no existe o ha cambiado de sitio.", "eye", 404)}<section class="band"><div class="wrap"><a class="btn" href="index.html">Volver al inicio <span class="ar">→</span></a></div></section></main>` + foot("")));
}

function seo() {
  const urls = ["", "academia.html", ...LESSONS.map(l => `academia/${l.slug}.html`), "herramientas.html", "glosario.html", "newsletter.html", "sobre.html", "enlaces.html", "privacidad.html", "aviso-legal.html"];
  write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${BASE}/${u}</loc><lastmod>${TODAY}</lastmod></url>`).join("\n")}\n</urlset>\n`);
  write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);
  write("manifest.webmanifest", JSON.stringify({ name: "CAPITALIA", short_name: "CAPITALIA", start_url: "./", display: "standalone", background_color: "#1F35C9", theme_color: "#1F35C9", lang: "es", icons: [{ src: "assets/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "assets/icon.svg", sizes: "any", type: "image/svg+xml" }] }, null, 2));
  write("assets/icon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1F35C9"/><circle cx="32" cy="32" r="20" fill="none" stroke="#fff" stroke-width="4"/><path d="M40 25a10 10 0 1 0 0 14" fill="none" stroke="#FF5A36" stroke-width="5" stroke-linecap="round"/></svg>`);
  if (!existsSync(join(OUT, "assets/nl-config.js"))) write("assets/nl-config.js", `/* Destino del formulario de la newsletter (servicio de formularios). Vacío = altas aún no abiertas. */\nwindow.CAP_NL_ENDPOINT = "";\n`);
  if (!existsSync(join(OUT, "data/ediciones.json"))) write("data/ediciones.json", JSON.stringify([{ numero: 1, fecha: "2026-12-07", titulo: "Paga primero a tu yo del futuro", resumen: "Programa una transferencia automática a tu cuenta de ahorro el mismo día que cobras. Lo que no ves, no lo gastas: el ahorro deja de depender de la fuerza de voluntad.", puntos: ["Concepto: el ahorro automático", "Cifra: entre 3 y 6 meses de gastos esenciales, el colchón de referencia", "Hábito: revisa hoy tus suscripciones y cancela una que no uses"], cuerpo: "La mayoría de la gente ahorra lo que le sobra a final de mes. El problema es que casi nunca sobra.\n\nLa alternativa es darle la vuelta: ahorrar primero y gastar lo que queda. Programa una transferencia periódica a una cuenta separada el mismo día que cobras.\n\nNo hace falta empezar con mucho. Lo importante es que sea automático: así el ahorro deja de depender de la fuerza de voluntad." }], null, 2));
  write(".nojekyll", "");
}

home(); academia(); herramientas(); glosario(); newsletter(); sobre(); enlaces(); legal(); seo();
console.log("OK", LESSONS.length, "lecciones,", GLOSSARY.length, "términos");
