const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const gsapReady = !!(window.gsap && window.ScrollTrigger);

// Rolagem nativa do navegador (a mais leve e estável). Os links internos
// deslizam via CSS (scroll-behavior: smooth). Não usar bibliotecas de
// "smooth scroll" aqui: elas causavam travadas e saltos na rolagem.
if (gsapReady) gsap.registerPlugin(ScrollTrigger);

// Agrupa o trabalho feito durante a rolagem em um único quadro de animação
const onScrollFrame = (fn) => {
  let queued = false;
  const run = () => { queued = false; fn(); };
  window.addEventListener("scroll", () => {
    if (!queued) { queued = true; requestAnimationFrame(run); }
  }, { passive: true });
  window.addEventListener("resize", fn);
  fn();
};

// ---------- Navegação: fica clara sobre as seções claras ----------
const nav = document.getElementById("header");
const darkSections = [...document.querySelectorAll(".hero, .section--dark, .section--blue")];

const updateNav = () => {
  const y = 40;
  const overDark = darkSections.some((s) => {
    const r = s.getBoundingClientRect();
    return r.top <= y && r.bottom >= y;
  });
  nav.classList.toggle("is-light", !overDark);
};
onScrollFrame(updateNav);

// ---------- Entrada dos elementos (fade + subida) ----------
const reveals = document.querySelectorAll(".reveal");
if (prefersReducedMotion || !("IntersectionObserver" in window)) {
  reveals.forEach((el) => el.classList.add("is-in"));
} else {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      revealObserver.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  reveals.forEach((el) => revealObserver.observe(el));
}

// ---------- Herói: a imagem cresce até ocupar a tela (efeito Apple) ----------
const heroMedia = document.getElementById("heroMedia");
if (heroMedia && gsapReady && !prefersReducedMotion) {
  gsap.fromTo(heroMedia,
    { scale: 0.86, borderRadius: 28 },
    {
      scale: 1.06,
      borderRadius: 0,
      ease: "none",
      scrollTrigger: { trigger: "#heroStage", start: "top 85%", end: "bottom 40%", scrub: true },
    }
  );
  gsap.to("#heroMedia img", {
    yPercent: -8,
    ease: "none",
    scrollTrigger: { trigger: "#heroStage", start: "top bottom", end: "bottom top", scrub: true },
  });
}

// ---------- Texto que acende palavra por palavra conforme a rolagem ----------
document.querySelectorAll("[data-scrub]").forEach((el) => {
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = "";
  words.forEach((w, i) => {
    const span = document.createElement("span");
    span.className = "w";
    span.textContent = w;
    el.appendChild(span);
    if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
  });

  const spans = el.querySelectorAll(".w");
  if (prefersReducedMotion) { spans.forEach((s) => s.classList.add("on")); return; }

  let lastLit = -1;
  const paint = () => {
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    if (r.bottom < -vh || r.top > vh * 2) return; // fora da tela: nada a fazer
    // começa a acender quando o topo do texto chega a 85% da tela
    const progress = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.5)));
    const lit = Math.round(progress * spans.length);
    if (lit === lastLit) return;
    lastLit = lit;
    spans.forEach((s, i) => s.classList.toggle("on", i < lit));
  };
  onScrollFrame(paint);
});

// ---------- Carrossel "O que fazemos" ----------
const rail = document.getElementById("rail");
if (rail) {
  document.querySelectorAll(".rail__btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tile = rail.querySelector(".tile");
      const step = tile ? tile.getBoundingClientRect().width + 20 : 320;
      rail.scrollBy({ left: step * Number(btn.dataset.dir), behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
  });
  rail.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") rail.scrollBy({ left: 320, behavior: "smooth" });
    if (e.key === "ArrowLeft") rail.scrollBy({ left: -320, behavior: "smooth" });
  });
}

// Os cartões desfocados do fundo da seção "Tudo em um único lugar" ficam parados:
// animar elementos com desfoque pesa muito na rolagem.

// Recalcula as posições dos efeitos quando imagens e fontes terminam de carregar,
// para nada "pular" no meio da rolagem
if (gsapReady) {
  window.addEventListener("load", () => ScrollTrigger.refresh());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
}

// ---------- Vídeo de apresentação ----------
const videoFrame = document.getElementById("videoFrame");
const videoPlay = document.getElementById("videoPlay");
const videoSoon = document.getElementById("videoSoon");

const youtubeId = (url) => {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
};

if (videoFrame && videoPlay) {
  videoPlay.addEventListener("click", () => {
    const src = (videoFrame.dataset.video || "").trim();
    if (!src) {
      videoSoon.textContent = "O vídeo está em produção. Em breve aqui!";
      videoSoon.classList.add("is-on");
      setTimeout(() => videoSoon.classList.remove("is-on"), 3000);
      return;
    }
    const id = youtubeId(src);
    let player;
    if (id) {
      player = document.createElement("iframe");
      player.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
      player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      player.title = "Vídeo de apresentação da Digital Cond";
    } else {
      player = document.createElement("video");
      player.src = src;
      player.controls = true;
      player.autoplay = true;
      player.playsInline = true;
    }
    videoFrame.replaceChildren(player);
  });
}

// ---------- FAQ ----------
document.querySelectorAll(".faq-item__q").forEach((button) => {
  button.addEventListener("click", () => {
    const item = button.closest(".faq-item");
    const isOpen = item.classList.toggle("is-open");
    button.setAttribute("aria-expanded", String(isOpen));
  });
});

// ---------- Mascote: pisca quando alguém interage ----------
const mascote = document.getElementById("mascote");
if (mascote) {
  let falaTimer;
  const piscar = () => {
    mascote.classList.remove("is-piscando");
    void mascote.offsetWidth; // reinicia a animação se piscar de novo em seguida
    mascote.classList.add("is-piscando");
  };
  const falar = () => {
    mascote.classList.add("is-falando");
    clearTimeout(falaTimer);
    falaTimer = setTimeout(() => mascote.classList.remove("is-falando"), 3000);
  };
  mascote.addEventListener("mouseenter", piscar);
  mascote.addEventListener("focus", piscar);
  mascote.addEventListener("click", () => { piscar(); falar(); });
  mascote.addEventListener("animationend", (e) => {
    if (e.animationName === "mascote-pisca") mascote.classList.remove("is-piscando");
  });
}
