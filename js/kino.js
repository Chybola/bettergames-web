// BetterGame.pl — warstwa "kino" na każdej podstronie:
// sekcja z [data-kino="SŁOWO"] dostaje mgławicę, gwiazdy, wielki napis w tle i unoszące się bloki 3D
// (tekstury rysowane w przeglądarce, 16x16 px), a reszta strony odsłania się przy przewijaniu.
// [data-kino-bloki="trawa,ametyst,..."] wybiera bloki. Przy prefers-reduced-motion wszystko stoi w miejscu.
(() => {
  const RUCH = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MYSZ = matchMedia("(hover: hover) and (pointer: fine)").matches;

  // ---------- tekstury 16x16 ----------
  const T = 16;
  let ziarno = 7;
  const los = () => ((ziarno = (ziarno * 16807) % 2147483647) / 2147483647);
  const hex = (h, j) => {
    const n = parseInt(h.slice(1), 16);
    const k = (v) => Math.max(0, Math.min(255, Math.round(v * j)));
    return `rgb(${k(n >> 16)},${k((n >> 8) & 255)},${k(n & 255)})`;
  };
  function tekstura(rys) {
    const c = document.createElement("canvas");
    c.width = c.height = T;
    rys(c.getContext("2d"));
    return c.toDataURL();
  }
  // szum: każdy piksel z palety, jasność lekko losowa
  const szum = (paleta, rozrzut = 0.16) => (g) => {
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      g.fillStyle = hex(paleta[Math.floor(los() * paleta.length)], 1 - rozrzut / 2 + los() * rozrzut);
      g.fillRect(x, y, 1, 1);
    }
  };
  const plamki = (tlo, kolory, ile) => (g) => {
    szum(tlo)(g);
    for (let i = 0; i < ile; i++) {
      const x = Math.floor(los() * 14), y = Math.floor(los() * 14);
      g.fillStyle = kolory[i % kolory.length];
      g.fillRect(x, y, 2, 2);
      g.fillStyle = "rgba(255,255,255,.55)";
      g.fillRect(x, y, 1, 1);
    }
  };
  const ramka = (paleta, brzeg) => (g) => {
    szum(paleta, 0.1)(g);
    g.strokeStyle = brzeg;
    g.lineWidth = 1;
    g.strokeRect(0.5, 0.5, 15, 15);
    g.fillStyle = "rgba(255,255,255,.35)";
    g.fillRect(1, 1, 14, 1);
    g.fillRect(1, 1, 1, 14);
  };

  const ZIEMIA = ["#7a4f2c", "#6b4325", "#8a5a33", "#5d3a20"];
  const BLOKI = {
    trawa: {
      gora: szum(["#5fae3c", "#52a032", "#6bbd45", "#4a922c"]),
      bok: (g) => {
        szum(ZIEMIA)(g);
        for (let x = 0; x < T; x++) {
          const h = 3 + Math.floor(los() * 3);
          for (let y = 0; y < h; y++) { g.fillStyle = hex(["#5fae3c", "#52a032", "#6bbd45"][Math.floor(los() * 3)], 0.95); g.fillRect(x, y, 1, 1); }
        }
      },
      dol: szum(ZIEMIA),
    },
    ziemia: { wszystkie: szum(ZIEMIA) },
    kamien: { wszystkie: szum(["#8a8a8a", "#7b7b7b", "#949494", "#6e6e6e"]) },
    diament: { wszystkie: plamki(["#8a8a8a", "#7b7b7b", "#949494"], ["#45e6ff", "#2bc7e6", "#9cf6ff"], 7) },
    szmaragd: { wszystkie: plamki(["#8a8a8a", "#7b7b7b", "#949494"], ["#3ee07a", "#22b85c"], 6) },
    zloto: { wszystkie: ramka(["#f4c04a", "#e8b13c", "#ffd560", "#d99f2e"], "#b5801f") },
    ametyst: { wszystkie: ramka(["#9b3dff", "#8a2ef0", "#b066ff", "#7a24d8"], "#5a1aa0") },
    obsydian: { wszystkie: szum(["#1b1028", "#24143a", "#140a20", "#2e1a48"], 0.3) },
    sakura: { wszystkie: szum(["#ff9bd6", "#ff6fae", "#ffb5e0", "#f25aa0"], 0.2) },
    piasek: { wszystkie: szum(["#e6d29a", "#d9c489", "#efdcaa", "#cdb879"]) },
    woda: { wszystkie: szum(["#2f6fe0", "#2a63cf", "#3a80f0", "#2356b8"], 0.12) },
    drewno: {
      gora: (g) => { szum(["#a8834e", "#9a7744"])(g); g.strokeStyle = "#7a5a32"; for (let r = 2; r < 8; r += 2) g.strokeRect(8 - r + 0.5, 8 - r + 0.5, r * 2 - 1, r * 2 - 1); },
      bok: (g) => { for (let x = 0; x < T; x++) { g.fillStyle = hex(["#5c3d1f", "#4e331a", "#664527"][x % 3], 0.9 + los() * 0.2); g.fillRect(x, 0, 1, T); } },
    },
    tnt: {
      gora: (g) => { szum(["#c8443b", "#b83a32"])(g); g.fillStyle = "#e8e2d0"; g.fillRect(4, 4, 8, 8); g.fillStyle = "#333"; g.fillRect(7, 7, 2, 2); },
      bok: (g) => {
        szum(["#d4483e", "#c23d34", "#e0554a"])(g);
        g.fillStyle = "#efe9d8"; g.fillRect(0, 5, 16, 6);
        g.fillStyle = "#222";
        // "TNT" w 3 kolumnach po 4 px
        [[1, 6, 3, 1], [2, 7, 1, 3], [6, 6, 1, 4], [7, 7, 1, 1], [8, 6, 1, 4], [11, 6, 3, 1], [12, 7, 1, 3]].forEach((p) => g.fillRect(...p));
      },
    },
  };

  const cache = {};
  function sciany(nazwa) {
    if (cache[nazwa]) return cache[nazwa];
    const b = BLOKI[nazwa] || BLOKI.ametyst;
    ziarno = 7 + nazwa.length * 131;
    const w = b.wszystkie && tekstura(b.wszystkie);
    const bok = w || tekstura(b.bok);
    const gora = w || tekstura(b.gora);
    const dol = w || (b.dol ? tekstura(b.dol) : gora);
    return (cache[nazwa] = { bok, gora, dol });
  }

  function blok(nazwa, r) {
    const s = sciany(nazwa);
    const b = document.createElement("div");
    b.className = "kino-blok";
    b.style.setProperty("--r", r + "px");
    const sc = [["przod", s.bok], ["tyl", s.bok], ["prawo", s.bok], ["lewo", s.bok], ["gora", s.gora], ["dol", s.dol]];
    for (const [k, url] of sc) {
      const f = document.createElement("i");
      f.className = "s " + k;
      f.style.backgroundImage = `url(${url})`;
      b.append(f);
    }
    return b;
  }

  window.KinoBlok = blok;   // hero 3D strony głównej (js/hero3d.js) buduje z tego swoje bloki

  // miejsca bloków (procent sceny, rozmiar px, głębia 0..1): wokół tekstu, nie na nim
  const MIEJSCA = [
    { x: 1.5, y: 58, r: 70, z: 0.9 }, { x: 92, y: 8, r: 88, z: 1 }, { x: 86, y: 78, r: 56, z: 0.6 },
    { x: 4, y: 10, r: 44, z: 0.5 }, { x: 56, y: 5, r: 34, z: 0.3 }, { x: 36, y: 92, r: 30, z: 0.25 },
    { x: 97, y: 46, r: 40, z: 0.4 }, { x: 70, y: 94, r: 28, z: 0.2 },
  ];

  // ---------- gwiazdy ----------
  function gwiazdy(scena) {
    const c = document.createElement("canvas");
    c.className = "kino-gwiazdy";
    c.setAttribute("aria-hidden", "true");
    scena.append(c);
    const g = c.getContext("2d");
    let w = 0, h = 0, pkt = [], dpr = Math.min(2, devicePixelRatio || 1);
    const rozmiar = () => {
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const ile = Math.round((w * h) / 9000);
      pkt = Array.from({ length: ile }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.3 + 0.3, f: Math.random() * 6.28, v: 0.4 + Math.random() * 1.2, k: Math.random() < 0.2 ? "255,155,214" : Math.random() < 0.3 ? "51,228,242" : "247,238,252" }));
      rysuj(0);
    };
    const rysuj = (t) => {
      g.clearRect(0, 0, w, h);
      for (const p of pkt) {
        const a = RUCH ? 0.35 + 0.45 * Math.sin(p.f + t * 0.001 * p.v) : 0.6;
        g.fillStyle = `rgba(${p.k},${Math.max(0.08, a)})`;
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill();
      }
    };
    new ResizeObserver(rozmiar).observe(c);
    return rysuj;
  }

  // ---------- scena w sekcji [data-kino] ----------
  const sceny = [];
  function scena(sekcja) {
    sekcja.classList.add("kino");
    const tlo = document.createElement("div");
    tlo.className = "kino-tlo";
    tlo.setAttribute("aria-hidden", "true");
    tlo.innerHTML = '<div class="kino-mgla"></div>';
    sekcja.prepend(tlo);

    const rysujGwiazdy = gwiazdy(tlo);

    const slowo = document.createElement("div");
    slowo.className = "kino-slowo";
    slowo.textContent = sekcja.dataset.kino;
    if (sekcja.dataset.kinoSkala) slowo.style.fontSize = `calc(clamp(96px, 21vw, 380px) * ${+sekcja.dataset.kinoSkala})`;
    tlo.append(slowo);

    const nazwy = (sekcja.dataset.kinoBloki || "trawa,ametyst,diament,zloto,sakura,tnt,obsydian,kamien").split(",").map((s) => s.trim());
    const mobile = innerWidth < 720;
    const bloki = [];
    MIEJSCA.slice(0, mobile ? 4 : MIEJSCA.length).slice(0, Math.max(nazwy.length, 4)).forEach((m, i) => {
      const r = Math.round(m.r * (mobile ? 0.55 : 1) * (sekcja.dataset.kinoSkala ? +sekcja.dataset.kinoSkala : 1));
      const unos = document.createElement("div");
      unos.className = "kino-unos";
      unos.style.left = m.x + "%";
      unos.style.top = m.y + "%";
      unos.style.setProperty("--opoz", (-i * 1.7).toFixed(1) + "s");
      unos.style.setProperty("--czas", (7 + (i % 4) * 1.5).toFixed(1) + "s");
      unos.style.opacity = String(0.55 + m.z * 0.45);
      unos.style.filter = m.z < 0.35 ? `blur(${(1.6 - m.z * 4).toFixed(1)}px)` : "";
      const obrot = document.createElement("div");
      obrot.className = "kino-obrot";
      obrot.style.setProperty("--czas", (18 + i * 3) + "s");
      obrot.style.setProperty("--kier", i % 2 ? "-1" : "1");
      obrot.append(blok(nazwy[i % nazwy.length], r));
      unos.append(obrot);
      tlo.append(unos);
      bloki.push({ el: unos, z: m.z });
    });

    const s = { sekcja, slowo, bloki, rysujGwiazdy, mx: 0, my: 0, cx: 0, cy: 0, widac: true };
    new IntersectionObserver(([e]) => { s.widac = e.isIntersecting; }).observe(sekcja);
    if (MYSZ) {
      sekcja.addEventListener("pointermove", (e) => {
        const b = sekcja.getBoundingClientRect();
        s.mx = (e.clientX - b.left) / b.width - 0.5;
        s.my = (e.clientY - b.top) / b.height - 0.5;
        sekcja.style.setProperty("--kx", ((e.clientX - b.left) / b.width) * 100 + "%");
        sekcja.style.setProperty("--ky", ((e.clientY - b.top) / b.height) * 100 + "%");
      });
      sekcja.addEventListener("pointerleave", () => { s.mx = s.my = 0; });
    }
    sceny.push(s);
  }

  function klatka(t) {
    for (const s of sceny) {
      if (!s.widac) continue;
      s.cx += (s.mx - s.cx) * 0.06;
      s.cy += (s.my - s.cy) * 0.06;
      const b = s.sekcja.getBoundingClientRect();
      const przew = Math.max(0, -b.top);                       // ile sekcji już przewinięto
      s.slowo.style.transform = `translate3d(calc(-50% + ${(-przew * 0.35 + s.cx * -30).toFixed(1)}px), calc(-50% + ${(przew * 0.25).toFixed(1)}px), 0)`;
      for (const k of s.bloki) {
        const g = 20 + k.z * 70;
        k.el.style.transform = `translate3d(${(s.cx * -g).toFixed(1)}px, ${(s.cy * -g - przew * (0.15 + k.z * 0.55)).toFixed(1)}px, 0)`;
      }
      s.rysujGwiazdy(t);
    }
    requestAnimationFrame(klatka);
  }

  // ---------- odsłanianie przy przewijaniu ----------
  function odslanianie() {
    const cele = document.querySelectorAll(
      "main > section:not(.kino) .wrap > *, main > section:not(.kino) .sec-head, .modes > li, .steps > .step, .news article, " +
      ".t-grupa, .t-karta, .t-rek, .t-typer, .doc-body > section, .e-cechy > *, .shop-cta-inner > *");
    const io = new IntersectionObserver((wpisy) => {
      for (const e of wpisy) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("kino-widac");
        io.unobserve(e.target);
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    const rodzice = new Map();
    cele.forEach((el) => {
      if (el.closest(".kino") || el.classList.contains("kino-ukryj")) return;
      const p = el.parentElement;
      const i = rodzice.get(p) || 0;
      rodzice.set(p, i + 1);
      el.style.setProperty("--kino-opoz", Math.min(i, 6) * 70 + "ms");
      el.classList.add("kino-ukryj");
      io.observe(el);
    });
  }

  // ---------- pochylanie kart pod kursorem ----------
  function pochylanie() {
    if (!MYSZ || !RUCH) return;
    document.addEventListener("pointermove", (e) => {
      const k = e.target.closest?.(".modes > li, .news article, .t-grupa, .t-podium > div, .t-rek, .rp, .product, .e-cecha");
      document.querySelectorAll(".kino-pochyl").forEach((x) => { if (x !== k) { x.classList.remove("kino-pochyl"); x.style.transform = ""; } });
      if (!k) return;
      const b = k.getBoundingClientRect();
      const px = (e.clientX - b.left) / b.width - 0.5, py = (e.clientY - b.top) / b.height - 0.5;
      k.classList.add("kino-pochyl");
      k.style.transform = `perspective(900px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-2px)`;
      k.style.setProperty("--px", (px + 0.5) * 100 + "%");
      k.style.setProperty("--py", (py + 0.5) * 100 + "%");
    }, { passive: true });
  }

  function start() {
    document.querySelectorAll("[data-kino]").forEach(scena);
    if (RUCH) {
      odslanianie();
      requestAnimationFrame(klatka);
    } else {
      sceny.forEach((s) => s.rysujGwiazdy(0));
    }
    pochylanie();
    document.documentElement.classList.add("kino-gotowe");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
