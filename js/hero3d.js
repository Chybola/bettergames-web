// Hero 3D strony głównej: blok trybu pochyla się za kursorem, bloki wokół unoszą się i uciekają przed myszą,
// od dołu lecą cząstki XP. Karta trybu = zmiana koloru tła, obrót bloku 720° z rozmyciem i podmianą tekstury
// w szczycie, bloki wokół zapadają się do środka i rozlatują w nowe miejsca. Bloki buduje js/kino.js (KinoBlok).
(() => {
  const h = document.querySelector("[data-h3]");
  if (!h || !window.KinoBlok) return;
  const RUCH = !matchMedia("(prefers-reduced-motion: reduce)").matches;

  const TRYBY = {
    genblock: { srodek: "diament", wokol: ["ametyst", "zloto", "szmaragd", "kamien", "diament"], haslo: "Stawiaj", nazwa: "GenBlock", link: "sklep.html#genblock", linkTekst: "Rangi GenBlocka →" },
    earth: { srodek: "trawa", wokol: ["trawa", "woda", "piasek", "drewno", "ziemia"], haslo: "Cała Ziemia", nazwa: "Earth SMP", link: "earth.html", linkTekst: "Więcej o trybie →" },
    duels: { srodek: "tnt", wokol: ["obsydian", "tnt", "zloto", "kamien", "diament"], haslo: "1 na 1", nazwa: "Duels", link: "technischools", linkTekst: "Turniej PvP →" },
  };
  const KOLEJ = Object.keys(TRYBY);
  let tryb = "genblock";

  // ---------- blok na środku ----------
  const kostka = h.querySelector(".h3-kostka");
  const rozmiar = () => Math.round(Math.min(innerHeight * (innerWidth < 1000 ? 0.24 : 0.36), innerWidth < 1000 ? 170 : 300));
  let srodek = KinoBlok(TRYBY[tryb].srodek, rozmiar());
  kostka.append(srodek);

  // karty: małe obracające się bloki
  h.querySelectorAll(".h3-mini").forEach((m) => m.append(KinoBlok(m.dataset.blok, 46)));

  // ---------- bloki wokół (pozycje %, rozmiar px, przód/tył) ----------
  const MIEJSCA = [
    { x: 30, y: 25, r: 74, p: 1 }, { x: 42, y: 66, r: 40, p: 1 }, { x: 64, y: 28, r: 84, p: 1 }, { x: 49, y: 12, r: 46, p: 1 },
    { x: 20, y: 76, r: 44, p: 1 }, { x: 74, y: 52, r: 62, p: 1 },
    { x: 40, y: 15, r: 30, p: 0 }, { x: 56, y: 52, r: 26, p: 0 }, { x: 35, y: 82, r: 28, p: 0 },
  ];
  const ODSTEP = innerWidth < 1000 ? 0.55 : 1;
  const bloki = MIEJSCA.map((m, i) => {
    const el = document.createElement("div");
    el.className = "h3-pl";
    el.style.left = m.x + "%";
    el.style.top = m.y + "%";
    const r = Math.round(m.r * ODSTEP);
    el.append(KinoBlok(TRYBY[tryb].wokol[i % 5], r));
    h.querySelector(m.p ? ".h3-przod" : ".h3-tyl").append(el);
    return { el, r, i, rx: 0, ry: 0, kat: Math.random() * 360, bx: 0, by: 0 };
  });

  // ---------- mysz ----------
  const mysz = { x: 0, y: 0, px: -9999, py: -9999 }, gladko = { x: 0, y: 0 };
  addEventListener("pointermove", (e) => {
    mysz.x = e.clientX / innerWidth - 0.5;
    mysz.y = e.clientY / innerHeight - 0.5;
    mysz.px = e.clientX;
    mysz.py = e.clientY;
  }, { passive: true });

  let przelacza = false, obrot = 0, rozmycie = 0, widac = true;
  new IntersectionObserver(([e]) => { widac = e.isIntersecting; }).observe(h);
  const przod = h.querySelector(".h3-przod"), tyl = h.querySelector(".h3-tyl");

  function klatka() {
    requestAnimationFrame(klatka);
    if (!widac) return;
    const t = performance.now() / 1000;
    gladko.x += (mysz.x - gladko.x) * 0.05;
    gladko.y += (mysz.y - gladko.y) * 0.05;
    srodek.style.transform = `rotateX(${(-18 - gladko.y * 20).toFixed(2)}deg) rotateY(${(32 + gladko.x * 40 + obrot).toFixed(2)}deg)`;
    srodek.style.filter = rozmycie > 0.1 ? `blur(${rozmycie.toFixed(1)}px)` : "";
    przod.style.transform = `translate(${gladko.x * 60}px, ${gladko.y * 60}px)`;
    tyl.style.transform = `translate(${gladko.x * -30}px, ${gladko.y * -30}px)`;
    if (przelacza) return;
    for (const b of bloki) {
      const k = b.el.getBoundingClientRect();
      const dx = mysz.px - (k.left + k.width / 2), dy = mysz.py - (k.top + k.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      let cx = 0, cy = 0, szybciej = 1;
      if (d < 400) {                                   // odpychanie: im bliżej kursora, tym mocniej i szybciej się kręci
        const sila = (400 - d) / 400;
        cx = (dx / d) * sila * -80;
        cy = (dy / d) * sila * -80;
        szybciej = 1 + sila * 5;
      }
      b.rx += (cx - b.rx) * 0.1;
      b.ry += (cy - b.ry) * 0.1;
      b.kat += 0.2 * szybciej;
      const czas = [5, 7, 6, 8, 5.5, 6.5, 9, 11, 10][b.i];
      const faza = (t + b.i * 0.7) * ((Math.PI * 2) / czas);
      b.el.style.transform = `translate(${(b.rx + b.bx).toFixed(1)}px, ${(b.ry + b.by + Math.sin(faza) * 15).toFixed(1)}px) rotate(${(b.kat + Math.cos(faza) * 6).toFixed(1)}deg)`;
    }
  }

  // prosty tween bez bibliotek: wartość od a do b w ms z daną krzywą
  const tween = (ms, krzywa, krok) => new Promise((ok) => {
    const s = performance.now();
    const f = (n) => { const p = Math.min(1, (n - s) / ms); krok(krzywa(p)); p < 1 ? requestAnimationFrame(f) : ok(); };
    requestAnimationFrame(f);
  });
  const doSrodka = (p) => p * p;                                          // power2.in
  const zOdbiciem = (p) => 1 + 1.7 * (p - 1) ** 3 + 0.7 * (p - 1) ** 2;   // back.out(0.7)

  // ---------- zmiana trybu ----------
  async function ustaw(nowy) {
    if (przelacza || nowy === tryb) return;
    przelacza = true;
    tryb = nowy;
    const T = TRYBY[nowy];
    h.dataset.tryb = nowy;                              // kolory tła przechodzą w CSS (@property)
    h.querySelectorAll("[data-h3-karta]").forEach((k) => k.setAttribute("aria-pressed", String(k.dataset.h3Karta === nowy)));
    const bok = h.querySelector(".h3-bok");
    bok.classList.add("zmiana");
    setTimeout(() => {
      h.querySelector("[data-h3-haslo]").textContent = T.haslo;
      h.querySelector("[data-h3-nazwa]").textContent = T.nazwa;
      const a = h.querySelector("[data-h3-link]");
      a.href = T.link;
      a.textContent = T.linkTekst;
      bok.classList.remove("zmiana");
    }, 350);

    // bloki wokół: do środka, podmiana, w nowe miejsca
    const b0 = h.getBoundingClientRect();
    bloki.forEach((b) => {
      const k = b.el.getBoundingClientRect();
      const sx = b0.left + b0.width / 2 - (k.left + k.width / 2) + b.rx + b.bx;
      const sy = b0.top + b0.height / 2 - (k.top + k.height / 2) + b.ry + b.by;
      b.el.classList.add("leci");
      b.el.style.transform = `translate(${sx}px, ${sy}px) rotate(${b.kat + 45}deg) scale(.1)`;
      b.el.style.opacity = "0";
    });
    setTimeout(() => bloki.forEach((b) => {
      b.el.replaceChildren(KinoBlok(T.wokol[b.i % 5], b.r));
      b.bx = (Math.random() - 0.5) * 200;
      b.by = (Math.random() - 0.5) * 200;
      b.rx = b.ry = 0;
      b.kat += 90;
      b.el.classList.replace("leci", "wraca");
      b.el.style.transform = `translate(${b.bx}px, ${b.by}px) rotate(${b.kat}deg)`;
      b.el.style.opacity = "";
    }), 800);

    // blok na środku: 360° z rozmyciem, podmiana tekstury, dokręcenie do 720° z odbiciem
    await tween(RUCH ? 600 : 1, doSrodka, (p) => { obrot = p * 360; rozmycie = p * 15; });
    const nowyBlok = KinoBlok(T.srodek, rozmiar());
    srodek.replaceWith(nowyBlok);
    srodek = nowyBlok;
    if (!RUCH) srodek.style.transform = "rotateX(-18deg) rotateY(32deg)";
    await tween(RUCH ? 1500 : 1, zOdbiciem, (p) => { obrot = 360 + p * 360; rozmycie = 15 * (1 - Math.min(1, p * 1.4)); });
    obrot = 0;
    rozmycie = 0;
    setTimeout(() => { bloki.forEach((b) => b.el.classList.remove("wraca")); przelacza = false; }, 100);
  }

  h.querySelectorAll("[data-h3-karta]").forEach((k) => k.addEventListener("click", () => ustaw(k.dataset.h3Karta)));
  h.querySelectorAll("[data-h3-krok]").forEach((s) => s.addEventListener("click", () => {
    const i = KOLEJ.indexOf(tryb);
    ustaw(KOLEJ[(i + +s.dataset.h3Krok + KOLEJ.length) % KOLEJ.length]);
  }));

  // ---------- cząstki XP ----------
  const czastki = h.querySelector(".h3-czastki");
  function xp() {
    if (!widac || document.hidden) return;
    const c = document.createElement("i");
    c.className = "h3-xp";
    const t = Math.random() * 6 + 4;
    c.style.left = Math.random() * 100 + "%";
    c.style.setProperty("--s", Math.round(Math.random() * 8 + 6) + "px");
    c.style.setProperty("--o", (Math.random() * 0.4 + 0.2).toFixed(2));
    c.style.setProperty("--t", t.toFixed(1) + "s");
    czastki.append(c);
    c.addEventListener("animationend", () => c.remove());
  }

  if (RUCH) {
    requestAnimationFrame(klatka);
    setInterval(xp, 400);
  } else {
    srodek.style.transform = "rotateX(-18deg) rotateY(32deg)";
  }
})();
