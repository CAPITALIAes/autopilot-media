/* CAPITALIA — comportamiento común: scroll suave, menú, cursor, transiciones, animaciones, arte generativo y newsletter. */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE=matchMedia("(hover:hover) and (pointer:fine)").matches;
const root=document.documentElement;root.classList.remove("no-js");if(RM)root.classList.add("rm");
const G=window.gsap;
/* disparadores "al entrar en pantalla" con IntersectionObserver: sin bucles por fotograma */
const inView=(el,fn,pct=90)=>{if(typeof el==="string")el=document.querySelector(el);if(!el)return;const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();fn()}},{rootMargin:`0px 0px -${100-pct}% 0px`});io.observe(el)};
const ST={create:({trigger,start,onEnter})=>inView(trigger,onEnter,parseInt(String(start).split(" ")[1])||90)};
const tw=(el,vars)=>{const st=vars.scrollTrigger;delete vars.scrollTrigger;const t=G.to(el,{...vars,paused:true});ST.create({trigger:st.trigger,start:st.start,onEnter:()=>t.play()})};
const twf=(el,vars)=>{const st=vars.scrollTrigger;delete vars.scrollTrigger;const t=G.from(el,{...vars,paused:true});ST.create({trigger:st.trigger,start:st.start,onEnter:()=>t.play()})};
window.CAP=window.CAP||{};

/* ---------- smooth scroll ---------- */
/* scroll nativo del navegador (corre en el hilo del compositor: no se traba aunque la página esté calculando) */
const lenis=null;CAP.lenis=null;
CAP.scrollTo=(target,off=-80)=>{const el=typeof target==="string"?$(target):target;if(!el)return;const y=typeof target==="number"?target:el.getBoundingClientRect().top+scrollY+off;scrollTo({top:Math.max(0,y),behavior:RM?"auto":"smooth"})};
$$('a[href^="#"]').forEach(a=>a.addEventListener("click",e=>{const id=a.getAttribute("href");if(id.length>1&&$(id)){e.preventDefault();CAP.scrollTo(id);history.replaceState(null,"",id)}}));

/* ---------- menu ---------- */
const sheet=$(".sheet"),mb=$(".menu-btn");
if(sheet&&mb){
  const set=o=>{sheet.classList.toggle("open",o);mb.setAttribute("aria-expanded",o);sheet.inert=!o;if(lenis)o?lenis.stop():lenis.start();if(o)$(".x",sheet).focus();else mb.focus()};
  sheet.inert=true;mb.addEventListener("click",()=>set(true));$(".x",sheet).addEventListener("click",()=>set(false));
  addEventListener("keydown",e=>{if(e.key==="Escape"&&sheet.classList.contains("open"))set(false)});
}

/* ---------- cursor ---------- */
if(FINE&&!RM){
  const c=document.createElement("div");c.className="cur";c.innerHTML="<i></i><b></b>";document.body.appendChild(c);
  let x=innerWidth/2,y=innerHeight/2,cx=x,cy=y;
  let run=false;
  const loop=()=>{cx+=(x-cx)*.2;cy+=(y-cy)*.2;c.style.transform=`translate3d(${cx}px,${cy}px,0)`;if(Math.abs(x-cx)+Math.abs(y-cy)>.3)requestAnimationFrame(loop);else run=false};
  addEventListener("pointermove",e=>{x=e.clientX;y=e.clientY;if(!run){run=true;requestAnimationFrame(loop)}},{passive:true});
  document.addEventListener("pointerover",e=>{c.classList.toggle("hov",!!e.target.closest("a,button,summary,input[type=range],label"))});
  /* magnetic */
  $$(".btn,.mag").forEach(b=>{b.addEventListener("pointermove",e=>{const r=b.getBoundingClientRect();b.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.18}px,${(e.clientY-r.top-r.height/2)*.25}px)`});b.addEventListener("pointerleave",()=>b.style.transform="")});
}

/* ---------- page transitions ---------- */
const cur=$(".curtain");
if(cur){
  requestAnimationFrame(()=>cur.classList.add("out"));
  addEventListener("pageshow",e=>{if(e.persisted){cur.classList.remove("in","go");cur.classList.add("out")}});
  document.addEventListener("click",e=>{
    const a=e.target.closest("a");if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||a.target==="_blank")return;
    const u=new URL(a.href,location.href);if(u.origin!==location.origin||u.pathname===location.pathname||a.hasAttribute("download"))return;
    if(RM)return;e.preventDefault();cur.classList.remove("out");cur.classList.add("in");void cur.offsetWidth;cur.classList.add("go");setTimeout(()=>location.href=a.href,380);
  });
}

/* ---------- split lines ---------- */
$$("[data-lines]").forEach(el=>{
  const parts=el.innerHTML.split(/<br\s*\/?>/i);
  el.innerHTML=parts.map(p=>`<span class="line"><span>${p}</span></span>`).join("");
});

/* ---------- reveals ---------- */
if(G&&ST&&!RM){
  $$("[data-lines]").forEach(el=>{
    $$(".line>span",el).forEach((s,i)=>s.style.transitionDelay=(i*.09)+"s");
    const play=()=>el.classList.add("in");
    if(el.closest("[data-hero]"))setTimeout(play,el.dataset.delay?+el.dataset.delay:300);
    else ST.create({trigger:el,start:"top 92%",once:true,onEnter:play});
  });
  $$(".rv").forEach(el=>tw(el,{opacity:1,y:0,duration:1.2,ease:"expo.out",delay:+(el.dataset.d||0),scrollTrigger:{trigger:el,start:"top 90%",once:true}}));
    /* footer word */
  $$(".foot .word span").forEach((s,i)=>twf(s,{yPercent:100,opacity:0,duration:1.2,ease:"expo.out",delay:i*.05,scrollTrigger:{trigger:".foot .word",start:"top 95%",once:true}}));
  /* counters */
  $$("[data-count]").forEach(el=>{const end=+el.dataset.count,dec=+(el.dataset.dec||0),o={v:0};ST.create({trigger:el,start:"top 90%",once:true,onEnter:()=>G.to(o,{v:end,duration:2.2,ease:"power3.out",onUpdate:()=>el.textContent=o.v.toLocaleString("es-ES",{minimumFractionDigits:dec,maximumFractionDigits:dec})})})});
}else{
  $$("[data-lines]").forEach(el=>el.classList.add("in"));
  $$(".rv").forEach(el=>{el.style.opacity=1;el.style.transform="none"});
  $$("[data-count]").forEach(el=>el.textContent=(+el.dataset.count).toLocaleString("es-ES"));
}

/* ---------- transiciones entre secciones: cada bloque entra como una lámina que se despliega ---------- */
if(G&&ST&&!RM){
  const secs=$$("main > section, main > .art-layout, body > footer.foot").filter(el=>el.offsetHeight>120);
  const inn=el=>el&&el.querySelector(":scope > .wrap, :scope > .wrap-in, :scope > .lk-in, :scope > .sec-head");
  secs.forEach((el,i)=>{ if(i===0)return; el.classList.add("tr-sec");
  });
}

/* ---------- marquee (reacts to scroll velocity) ---------- */
$$(".marq .tr").forEach(tr=>{
  tr.innerHTML+=tr.innerHTML;let x=0,v=0,last=scrollY;const dir=tr.dataset.dir==="r"?1:-1;
  let w=tr.scrollWidth/2,vis=false,run=false;addEventListener("resize",()=>{w=tr.scrollWidth/2});
  const step=()=>{const d=scrollY-last;last=scrollY;v+=(Math.abs(d)*.15-v)*.1;x+=dir*(.6+v);if(x<-w)x+=w;if(x>0)x-=w;tr.style.transform=`translate3d(${x}px,0,0) skewX(${-dir*Math.min(v,8)}deg)`;if(vis)requestAnimationFrame(step);else run=false};
  if(!RM)new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(vis&&!run){run=true;last=scrollY;requestAnimationFrame(step)}}).observe(tr);
});

/* ---------- article progress + toc ---------- */
const pb=$(".progress-bar");
if(pb){const upd=()=>{const h=document.documentElement.scrollHeight-innerHeight;pb.style.transform=`scaleX(${h>0?scrollY/h:0})`};addEventListener("scroll",upd,{passive:true});upd()}
const toc=$$(".toc a");
if(toc.length){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)toc.forEach(a=>a.classList.toggle("on",a.getAttribute("href")==="#"+e.target.id))}),{rootMargin:"-30% 0px -60% 0px"});toc.forEach(a=>{const t=$(a.getAttribute("href"));if(t)io.observe(t)})}

/* ---------- generative art ---------- */
function rng(seed){let s=seed>>>0||1;return()=>(s=(s*1664525+1013904223)>>>0)/4294967296}
const PAL={cobalt:"#1F35C9",cobalt2:"#3D58F2",ink:"#07081A",coral:"#FF5A36",peach:"#FFB49F",paper:"#F3F1EC",mist:"#C3C9FA",deep:"#0B1466"};
CAP.PAL=PAL;
function art(cv,kind,seed,t=0){
  const dpr=Math.min(devicePixelRatio||1,2),W=cv.clientWidth||400,H=cv.clientHeight||250;
  if(cv.width!==Math.round(W*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
  const x=cv.getContext("2d");x.setTransform(dpr,0,0,dpr,0,0);const r=rng(seed);
  const bg=x.createLinearGradient(0,0,W,H);bg.addColorStop(0,PAL.cobalt2);bg.addColorStop(1,PAL.deep);x.fillStyle=bg;x.fillRect(0,0,W,H);
  const coin=(cx,cy,rad,fill,edge)=>{const g=x.createRadialGradient(cx-rad*.4,cy-rad*.5,rad*.1,cx,cy,rad);g.addColorStop(0,"#fff");g.addColorStop(.5,fill||"#D9DDE8");g.addColorStop(1,edge||"#6C7390");x.fillStyle=g;x.beginPath();x.arc(cx,cy,rad,0,7);x.fill();x.strokeStyle="rgba(7,8,26,.35)";x.lineWidth=Math.max(1,rad*.06);x.beginPath();x.arc(cx,cy,rad*.78,0,7);x.stroke()};
  if(kind==="bars"){const n=9;for(let i=0;i<n;i++){const h=H*.12+Math.pow(1.32,i)*H*.035*(1+.04*Math.sin(t+i));const bw=W/(n+2);const bx=bw*(i+1);const stack=Math.floor(h/7);for(let k=0;k<stack;k++){x.fillStyle=k%2?"#C9CEDC":"#EEF0F6";x.beginPath();x.ellipse(bx+bw*.4,H*.86-k*6,bw*.36,4,0,0,7);x.fill()}x.fillStyle=i===n-1?PAL.coral:"rgba(255,255,255,.0)"}x.fillStyle=PAL.coral;x.beginPath();x.arc(W*.86,H*.18,10+3*Math.sin(t*2),0,7);x.fill()}
  else if(kind==="rings"){for(let i=14;i>0;i--){x.strokeStyle=i%3===0?PAL.coral:`rgba(255,255,255,${.12+i*.03})`;x.lineWidth=i%3===0?3:1.2;x.beginPath();x.arc(W*.62,H*.55,i*Math.min(W,H)*.045+3*Math.sin(t+i*.4),0,7);x.stroke()}coin(W*.62,H*.55,Math.min(W,H)*.16)}
  else if(kind==="pie"){const cx=W*.55,cy=H*.52,R=Math.min(W,H)*.34,sl=[[.5,"#fff"],[.3,PAL.mist],[.2,PAL.coral]];let a=-Math.PI/2+t*.2;sl.forEach(([p,c],i)=>{x.fillStyle=c;x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,R+(i===2?10:0),a,a+p*Math.PI*2);x.closePath();x.fill();a+=p*Math.PI*2});x.fillStyle=PAL.deep;x.beginPath();x.arc(cx,cy,R*.42,0,7);x.fill()}
  else if(kind==="shield"){const cx=W*.55,cy=H*.5;for(let i=0;i<60;i++){const a=i/60*Math.PI*2+t*.3,R=Math.min(W,H)*(.3+.02*Math.sin(t*2+i));coin(cx+Math.cos(a)*R,cy+Math.sin(a)*R*.9,Math.min(W,H)*.035)}x.fillStyle=PAL.coral;x.beginPath();x.moveTo(cx,cy-H*.17);x.lineTo(cx+W*.08,cy-H*.11);x.lineTo(cx+W*.08,cy+H*.02);x.quadraticCurveTo(cx+W*.06,cy+H*.14,cx,cy+H*.19);x.quadraticCurveTo(cx-W*.06,cy+H*.14,cx-W*.08,cy+H*.02);x.lineTo(cx-W*.08,cy-H*.11);x.closePath();x.fill()}
  else if(kind==="wave"){for(let j=0;j<18;j++){x.strokeStyle=j===9?PAL.coral:`rgba(255,255,255,${.08+j*.035})`;x.lineWidth=j===9?3:1.2;x.beginPath();for(let i=0;i<=60;i++){const px=i/60*W,py=H*.25+j*H*.03+Math.sin(i*.25+t+j*.35)*H*.09*Math.sin(j*.3+.5);i?x.lineTo(px,py):x.moveTo(px,py)}x.stroke()}}
  else if(kind==="eye"){const cx=W*.55,cy=H*.5;for(let i=0;i<9;i++){x.strokeStyle=`rgba(255,255,255,${.1+i*.05})`;x.lineWidth=1.2;x.beginPath();x.ellipse(cx,cy,W*(.1+i*.035),H*(.04+i*.03),0,0,7);x.stroke()}x.fillStyle=PAL.coral;x.beginPath();x.arc(cx+Math.sin(t)*8,cy,H*.1,0,7);x.fill();x.fillStyle=PAL.ink;x.beginPath();x.arc(cx+Math.sin(t)*8,cy,H*.045,0,7);x.fill()}
  else if(kind==="grid"){const c=10,rws=6;for(let i=0;i<c;i++)for(let j=0;j<rws;j++){const on=r()<.25;coin(W*(.08+i*.092),H*(.15+j*.15),Math.min(W,H)*(.035+.006*Math.sin(t+i+j)),on?PAL.peach:undefined,on?"#B5432A":undefined)}}
  else if(kind==="house"){x.strokeStyle="rgba(255,255,255,.25)";for(let i=0;i<12;i++){x.beginPath();x.moveTo(0,H*.85-i*H*.06);x.lineTo(W,H*.85-i*H*.06);x.stroke()}const cx=W*.55,b=H*.78,w=W*.3,h=H*.36;x.fillStyle="#fff";x.fillRect(cx-w/2,b-h,w,h);x.fillStyle=PAL.coral;x.beginPath();x.moveTo(cx-w*.62,b-h);x.lineTo(cx,b-h*1.75);x.lineTo(cx+w*.62,b-h);x.closePath();x.fill();x.fillStyle=PAL.deep;x.fillRect(cx-w*.1,b-h*.5,w*.2,h*.5);const p=(Math.sin(t)*.5+.5);x.fillStyle=PAL.peach;x.fillRect(W*.08,H*.1,W*.25*p+W*.05,6)}
  else{/* spiral */const cx=W*.6,cy=H*.5;for(let i=0;i<140;i++){const a=i*.35+t*.4,R=i*Math.min(W,H)*.0028;coin(cx+Math.cos(a)*R,cy+Math.sin(a)*R,Math.min(W,H)*(.008+i*.00022),i>130?PAL.peach:undefined)}}
  /* grain */
  x.globalAlpha=.06;for(let i=0;i<W*H/60;i++){x.fillStyle=r()<.5?"#000":"#fff";x.fillRect(r()*W,r()*H,1,1)}x.globalAlpha=1;
}
CAP.art=art;
const arts=$$("canvas[data-art]");
if(arts.length){
  const live=new Set();const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?live.add(e.target):live.delete(e.target)));
  arts.forEach((c,i)=>{art(c,c.dataset.art,+(c.dataset.seed||i+1));io.observe(c)});
  let rt;addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(()=>arts.forEach((c,i)=>art(c,c.dataset.art,+(c.dataset.seed||i+1))),150)});
}

/* ---------- newsletter ---------- */
const ENDPOINT=(window.CAP_NL_ENDPOINT||"");
$$("form.nl-form").forEach(f=>{
  const msg=f.parentElement.querySelector(".msg"),ok=f.parentElement.querySelector(".consent input");
  f.addEventListener("submit",async e=>{
    e.preventDefault();const em=f.querySelector("input[type=email]").value.trim().toLowerCase();const hp=f.querySelector("input[name=_honey]");
    const say=t=>{if(msg)msg.textContent=t};
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){say("Revisa el email: parece que falta algo.");return}
    if(ok&&!ok.checked){say("Marca la casilla de consentimiento para continuar.");return}
    if(hp&&hp.value)return;
    say("Enviando…");
    if(!ENDPOINT){say("Las altas abren en unas horas. Mientras, síguenos en Instagram @capitalia.es.");return}
    try{
      const r=await fetch(ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({email:em,_subject:"Alta newsletter CAPITALIA",origen:location.pathname,consentimiento:"sí",_template:"table",_captcha:"false"})});
      const j=await r.json().catch(()=>({}));
      if(r.ok&&(j.success===true||j.success==="true")){say("¡Dentro! La próxima carta llega el lunes.");f.reset();if(ok)ok.checked=false}
      else say("No se ha podido completar ahora mismo. Inténtalo de nuevo en unos minutos.");
    }catch(err){say("Sin conexión con el servidor. Inténtalo de nuevo en unos minutos.")}
  });
});

/* ---------- misc ---------- */
$$("[data-year]").forEach(e=>e.textContent=new Date().getFullYear());
$$("input[type=range]").forEach(r=>{const p=()=>r.style.setProperty("--p",((r.value-r.min)/(r.max-r.min)*100)+"%");r.addEventListener("input",p);p()});

})();

/* ---------- menú: se oculta al bajar y vuelve al subir (no pisa el contenido) ---------- */
(()=>{const nav=document.querySelector(".nav");if(!nav||document.querySelector(".tool-nav"))return;let ly=scrollY,hid=false;
  addEventListener("scroll",()=>{const y=scrollY,d=y-ly;if(Math.abs(d)<6)return;const h=d>0&&y>160;if(h!==hid){hid=h;nav.classList.toggle("nav-hide",h)}ly=y},{passive:true});})();
