// Sklep: lista produktów, koszyk, formularz zamówienia

// Adres backendu, który utworzy zamówienie i zwróci link do bramki płatności
// (np. Tpay, Przelewy24, HotPay). Dopóki jest pusty, formularz pokaże komunikat.
const ADRES_ZAMOWIEN = "https://api-f0h70y.bettergame.pl/sklep/zamowienie.php";

const zl = (grosze) =>
  (grosze / 100).toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " zł";

const produkt = (id) => PRODUKTY.find((p) => p.id === id);
const tryb = (id) => TRYBY.find((t) => t.id === id);
const esc = (s) => String(s).replace(/[&<>"']/g, (z) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[z]);

// Ranga (albo zestaw z rangą) - zamówienie idzie na jeden nick, więc najwyżej jedna ranga na tryb, w ilości 1
const jestRanga = (p) => p.kategoria === "rangi" || p.ranga === true;

function poprawRangi(lista) {
  const tryby = new Set();
  return lista.filter((poz) => {
    const p = produkt(poz.id);
    if (!jestRanga(p)) return true;
    if (tryby.has(p.tryb)) return false;
    tryby.add(p.tryb);
    poz.ilosc = 1;
    return true;
  });
}

let koszyk = poprawRangi(wczytajKoszyk().filter((poz) => produkt(poz.id)));
let krok = "lista";
// Płatności na stronie wyłączone: zamiast formularza pokazujemy, że zakupy idą przez ticket na Discordzie
const PLATNOSCI_WYLACZONE = true;
const DISCORD = "https://discord.gg/jv93Agxw4g";
let wybranyTryb = tryb(location.hash.slice(1)) ? location.hash.slice(1) : TRYBY[0].id;
let wybranaKategoria = "wszystko";

/* ---------- produkty ---------- */

// krótki opis pod nagłówkiem każdej kategorii
const OPISY_KATEGORII = {
  rangi: "Na 30 dni. Każda ranga ma wszystko z poprzednich.",
  zestawy: "Kilka rzeczy w jednym, taniej niż osobno.",
  klucze: "Otwierasz nimi skrzynki na spawnie.",
};

function kartaProduktu(p) {
  const ranga = p.kategoria === "rangi";
  const promo = p.cenaPrzed ? `<span class="old">${zl(p.cenaPrzed)}</span>` : "";
  const omnibus = p.najnizsza30
    ? `<p class="omnibus">Najniższa cena z 30 dni przed obniżką: ${zl(p.najnizsza30)}</p>`
    : "";
  const lista = p.zawiera && !ranga
    ? `<ul class="perks">${p.zawiera.map((z) => `<li>${esc(z)}</li>`).join("")}</ul>`
    : "";
  const okres = ranga ? "/ 30 dni" : p.okres === "jednorazowo" ? "" : esc(p.okres);

  return `
    <article class="product${p.wyroznienie ? " is-featured" : ""}" style="--accent:${p.kolor || "var(--violet-2)"}">
      <div class="product-top">
        <h3>${esc(p.nazwa)}</h3>
        ${p.wyroznienie ? `<span class="badge">${esc(p.wyroznienie)}</span>` : ""}
      </div>
      ${ranga ? `<p class="prefix">[${esc(p.nazwa)}]</p>` : ""}
      <p class="desc">${esc(p.opis)}</p>
      ${lista}
      <div class="product-foot">
        <div class="price">${promo}<strong>${zl(p.cena)}</strong>${okres ? `<small>${okres}</small>` : ""}</div>
        <button class="add" data-dodaj="${p.id}">${tryb(p.tryb)?.przedsprzedaz ? "Zamów przedpremierowo" : "Do koszyka"}</button>
      </div>
      ${tryb(p.tryb)?.przedsprzedaz ? `<p class="preorder-tag">📦 Przedsprzedaż - wydamy w dniu startu ${esc(tryb(p.tryb).nazwa)}</p>` : ""}
      ${omnibus}
    </article>`;
}

function renderujTryby() {
  document.getElementById("tryby").innerHTML = `<span>Tryb</span>` + TRYBY.map((t) => `
    <button role="tab" class="mode-card" data-tryb="${t.id}" aria-selected="${t.id === wybranyTryb}">${esc(t.nazwa)}${t.przedsprzedaz ? ` <span class="mode-pre">przedsprzedaż</span>` : ""}</button>`).join("") + `
    <span class="mode-card is-soon" aria-hidden="true">kolejne wkrótce</span>`;
}

function renderujKategorie() {
  const dostepne = [...new Set(PRODUKTY.filter((p) => p.tryb === wybranyTryb).map((p) => p.kategoria))];
  if (wybranaKategoria !== "wszystko" && !dostepne.includes(wybranaKategoria)) wybranaKategoria = "wszystko";
  const przyciski = dostepne.length > 1 ? ["wszystko", ...dostepne] : [];
  document.getElementById("kategorie").innerHTML = przyciski.map((k) => `
    <button role="tab" class="tab" data-kategoria="${k}" aria-selected="${k === wybranaKategoria}">${k === "wszystko" ? "Wszystko" : KATEGORIE[k]}</button>`).join("");
}

function renderujProdukty() {
  const wTrybie = PRODUKTY.filter((p) => p.tryb === wybranyTryb);
  const kategorie = Object.keys(KATEGORIE).filter((k) =>
    (wybranaKategoria === "wszystko" || k === wybranaKategoria) && wTrybie.some((p) => p.kategoria === k));
  const t = tryb(wybranyTryb);
  const przed = t?.przedsprzedaz ? `<div class="preorder-note"><strong>📦 ${esc(t.nazwa)} - przedsprzedaż</strong><p>${esc(t.przedsprzedaz)}</p></div>` : "";
  document.getElementById("produkty").innerHTML = przed + kategorie.map((k) => `
    <section class="cat" id="kat-${k}">
      <div class="cat-head">
        <h2>${KATEGORIE[k]}</h2>
        ${OPISY_KATEGORII[k] ? `<p>${OPISY_KATEGORII[k]}</p>` : ""}
      </div>
      <div class="grid grid-${k}">${wTrybie.filter((p) => p.kategoria === k).map(kartaProduktu).join("")}</div>
      ${k === "rangi" ? tabelaPorownania() : ""}
    </section>`).join("");
}

function tabelaPorownania() {
  const wiersze = POROWNANIE[wybranyTryb];
  const rangi = PRODUKTY.filter((p) => p.tryb === wybranyTryb && p.kategoria === "rangi");
  if (!wiersze || rangi.length < 2) return "";

  const indeks = (id) => rangi.findIndex((r) => r.id === id);
  const komorka = (w, r, i) => {
    if (w.wartosci) return w.wartosci[r.id] ? esc(w.wartosci[r.id]) : `<span class="no">—</span>`;
    return i >= indeks(w.od) ? `<span class="yes" aria-label="tak">✓</span>` : `<span class="no" aria-label="nie">—</span>`;
  };

  return `
    <details class="compare" open>
      <summary>Porównanie rang</summary>
      <div class="compare-scroll">
        <table class="compare-table">
          <thead><tr><th scope="col"><span class="sr-only">Cecha</span></th>${rangi.map((r) => `<th scope="col" style="--accent:${r.kolor}">${esc(r.nazwa)}</th>`).join("")}</tr></thead>
          <tbody>${wiersze.map((w) => `<tr><th scope="row">${esc(w.cecha)}</th>${rangi.map((r, i) => `<td>${komorka(w, r, i)}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>
    </details>`;
}

function ustawTryb(id) {
  wybranyTryb = id;
  wybranaKategoria = "wszystko";
  history.replaceState(null, "", `#${id}`);
  renderujTryby();
  renderujKategorie();
  renderujProdukty();
}

/* ---------- koszyk ---------- */

function dodaj(id) {
  const p = produkt(id);
  const poz = koszyk.find((k) => k.id === id);
  if (jestRanga(p)) {
    if (poz) {
      pokazToast(`${p.nazwa} już jest w koszyku - rangę kupujesz raz na nick`);
      return;
    }
    const inna = koszyk.find((k) => k.id !== id && jestRanga(produkt(k.id)) && produkt(k.id).tryb === p.tryb);
    if (inna) {
      const stara = produkt(inna.id).nazwa;
      koszyk = koszyk.map((k) => (k === inna ? { id, ilosc: 1 } : k));
      zapiszKoszyk(koszyk);
      renderujKoszyk();
      pokazToast(`Zamieniono ${stara} na ${p.nazwa} - jedna ranga na nick (${tryb(p.tryb).nazwa})`);
      return;
    }
  }
  if (poz) poz.ilosc = Math.min(poz.ilosc + 1, 10);
  else koszyk.push({ id, ilosc: 1 });
  zapiszKoszyk(koszyk);
  renderujKoszyk();
  pokazToast(`Dodano: ${p.nazwa} (${tryb(p.tryb).nazwa})`);
}

function zmienIlosc(id, zmiana) {
  const poz = koszyk.find((k) => k.id === id);
  if (!poz) return;
  if (zmiana > 0 && jestRanga(produkt(id))) {
    pokazToast("Rangę kupujesz raz na nick");
    return;
  }
  poz.ilosc += zmiana;
  if (poz.ilosc <= 0) koszyk = koszyk.filter((k) => k.id !== id);
  poz.ilosc = Math.min(poz.ilosc, 10);
  zapiszKoszyk(koszyk);
  renderujKoszyk();
}

const suma = () => koszyk.reduce((s, poz) => s + produkt(poz.id).cena * poz.ilosc, 0);

function renderujKoszyk() {
  const ul = document.getElementById("lista-koszyka");
  ul.innerHTML = koszyk
    .map((poz) => {
      const p = produkt(poz.id);
      return `
        <li>
          <div>
            <b>${esc(p.nazwa)}</b>
            <small><span class="cart-mode">${esc(tryb(p.tryb).nazwa)} ·</span> ${esc(p.okres)} · ${zl(p.cena)}</small>
          </div>
          <div class="qty">
            <button data-ilosc="${p.id}" data-zmiana="-1" aria-label="Mniej">−</button>
            <span class="mono">${poz.ilosc}</span>
            <button data-ilosc="${p.id}" data-zmiana="1" aria-label="Więcej"${jestRanga(p) ? ' disabled title="Rangę kupujesz raz na nick"' : ""}>+</button>
          </div>
          <strong class="line-sum">${zl(p.cena * poz.ilosc)}</strong>
        </li>`;
    })
    .join("");

  const pusty = koszyk.length === 0;
  document.getElementById("pusty-koszyk").hidden = !pusty;
  document.getElementById("suma").textContent = zl(suma());
  document.querySelector("[data-dalej]").disabled = pusty;
  if (pusty && krok === "dane") ustawKrok("lista");
}

/* ---------- szuflada i kroki ---------- */

const szuflada = document.getElementById("koszyk");

function otworz() {
  szuflada.classList.add("open");
  szuflada.setAttribute("aria-hidden", "false");
  document.body.classList.add("drawer-open");
}

function zamknij() {
  szuflada.classList.remove("open");
  szuflada.setAttribute("aria-hidden", "true");
  document.body.classList.remove("drawer-open");
  if (krok === "info") ustawKrok("lista");
}

function ustawKrok(nowy) {
  krok = nowy;
  document.querySelectorAll("[data-krok]").forEach((el) => (el.hidden = el.dataset.krok !== nowy));
  document.querySelector("[data-tytul-koszyka]").textContent =
    nowy === "dane" ? "Twoje dane" : nowy === "info" ? "Zamówienie" : "Koszyk";
  document.querySelector("[data-wstecz]").hidden = nowy !== "dane";
  document.querySelector("[data-dalej]").textContent = PLATNOSCI_WYLACZONE ? "Kup przez ticket na Discordzie" : nowy === "dane" ? "Zamawiam i płacę" : "Przejdź dalej";
  document.getElementById("stopka-koszyka").hidden = nowy === "info";
}

/* ---------- zamówienie ---------- */

const formularz = document.getElementById("formularz");

// Java: 3-16 znaków; Bedrock (Floodgate): kropka + nick, razem maks. 16 znaków
const NICK_JAVA = /^[A-Za-z0-9_]{3,16}$/;
const NICK_BEDROCK = /^\.[A-Za-z0-9_]{1,15}$/;

// podgląd skórki z minotar.net (mc-heads.net pokazywał Steve), żeby kupujący zauważył literówkę w nicku
let czasPodgladu;
formularz.elements.nick.addEventListener("input", (e) => {
  clearTimeout(czasPodgladu);
  const nick = e.target.value.trim();
  const podglad = document.getElementById("podglad-skina");
  if (!NICK_JAVA.test(nick)) {
    podglad.hidden = true;
    return;
  }
  czasPodgladu = setTimeout(() => {
    podglad.querySelector("img").src = `https://minotar.net/helm/${encodeURIComponent(nick)}/40.png`;
    podglad.querySelector("b").textContent = nick;
    podglad.hidden = false;
  }, 400);
});

// Pole na kody PSC tylko przy paysafecard, instrukcja ticketu tylko przy BLIK
function pokazPolaPlatnosci() {
  const wybrana = formularz.elements.platnosc.value;
  formularz.querySelectorAll("[data-tylko]").forEach((el) => {
    el.hidden = el.dataset.tylko !== wybrana;
  });
}
formularz.addEventListener("change", (e) => {
  if (e.target.name === "platnosc") pokazPolaPlatnosci();
});
pokazPolaPlatnosci();
// czas otwarcia strony - backend odrzuca zamówienia wysłane podejrzanie szybko (boty)
const otwarto = Date.now();

// Kody PSC z pola tekstowego: każdy kod w osobnej linii, same cyfry
function kodyPsc() {
  return formularz.elements.kodypsc.value.split(/\n+/).map((k) => k.replace(/\D/g, "")).filter(Boolean);
}

function sprawdzFormularz() {
  const f = formularz.elements;
  const nick = f.nick.value.trim();
  const email = f.email.value.trim();

  if (!NICK_JAVA.test(nick) && !NICK_BEDROCK.test(nick)) return "Nick: 3–16 znaków (litery, cyfry, _). Gracze Bedrock wpisują nick z kropką na początku, np. .Steve";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return "Podaj poprawny adres e-mail.";
  const kody = kodyPsc();
  const psc = f.platnosc.value === "paysafecard";
  if (psc && (kody.length < 1 || kody.length > 5)) return "Wpisz od 1 do 5 kodów paysafecard.";
  if (psc && kody.some((k) => k.length !== 16)) return "Kod paysafecard ma 16 cyfr — sprawdź, czy dobrze go przepisałeś.";
  if (!f.regulamin.checked) return "Musisz zaakceptować regulamin i politykę prywatności.";
  if (!f.tresci_cyfrowe.checked) return "Zaznacz zgodę na natychmiastowe dostarczenie treści cyfrowych.";
  if (!f.pelnoletnosc.checked) return "Potwierdź pełnoletność lub zgodę opiekuna.";
  return null;
}

function pokazInfo(tytul, tekst) {
  document.getElementById("info-tytul").textContent = tytul;
  document.getElementById("info-tekst").textContent = tekst;
  document.getElementById("czat").hidden = true;
  ustawKrok("info");
}

/* ---------- czat zamówienia BLIK: kod do tytułu przelewu i status na żywo ---------- */

const ADRES_STATUSU = ADRES_ZAMOWIEN.replace("zamowienie.php", "status.php");
const KLUCZ_BLIK = "bg_zamowienie_blik";
let odpytywanie = null;

function dymek(html, klasa = "") {
  const d = document.createElement("div");
  d.className = "dymek " + klasa;
  d.innerHTML = `<img src="img/favicon.png" alt=""><div class="dymek-tresc"><small>BetterGame</small>${html}</div>`;
  document.getElementById("czat").append(d);
  return d;
}

function kopiujPole(tekst) {
  if (navigator.clipboard) navigator.clipboard.writeText(tekst).then(() => pokazToast(`Skopiowano: ${tekst}`), () => pokazToast(tekst));
  else pokazToast(tekst);
}

function pokazCzat(z) {
  const czat = document.getElementById("czat");
  czat.innerHTML = "";
  czat.hidden = false;
  document.getElementById("info-tytul").textContent = `Zamówienie #${z.id} - zapłać BLIK-iem`;
  document.getElementById("info-tekst").textContent = "";
  dymek(`Cześć <b>${esc(z.nick)}</b>! Twoje zamówienie <b>#${z.id}</b> czeka na wpłatę.`);
  const tel = z.telefon ? `<div><span>Numer telefonu</span><strong>${esc(z.telefon)}</strong><button data-kopiuj="${esc(z.telefon.replace(/\D/g, "").slice(-9))}">Kopiuj</button></div>` : "";
  dymek(`Zrób przelew <b>BLIK na telefon</b>:
    <div class="dane-blik">${tel}
      <div><span>Kwota</span><strong>${zl(z.suma)}</strong><button data-kopiuj="${(z.suma / 100).toFixed(2).replace(".", ",")}">Kopiuj</button></div>
      <div class="kod"><span>Tytuł przelewu</span><strong>${esc(z.kod)}</strong><button data-kopiuj="${esc(z.kod)}">Kopiuj</button></div>
    </div>`);
  dymek(z.telefon
    ? "W tytule wpisz <b>dokładnie swój kod</b>. Gdy wpłata dotrze, administrator wpisze kod i zakup wpadnie sam - ranga od razu (nawet jeśli nie grasz), klucze przy wejściu na GenBlock."
    : `Numer telefonu do BLIK poda administrator - napisz na <a href="https://discord.gg/jv93Agxw4g" target="_blank" rel="noopener">Discordzie</a> (kanał #ticket) i podaj swój kod. Po wpłacie zakup wpadnie sam.`);
  const status = dymek(`<span class="kropki">Czekam na Twoją wpłatę</span>`, "status");
  ustawKrok("info");
  odpytuj(z, status);
}

function odpytuj(z, status) {
  clearInterval(odpytywanie);
  const sprawdz = async () => {
    try {
      const odp = await fetch(`${ADRES_STATUSU}?id=${z.id}&t=${encodeURIComponent(z.token)}`, { cache: "no-store" });
      if (odp.status === 404) {
        zakonczBlik();
        return;
      }
      const s = await odp.json();
      if (s.status === "zatwierdzone") {
        status.className = "dymek ok";
        status.querySelector(".dymek-tresc").innerHTML = `<small>BetterGame</small>✅ <b>Wpłata potwierdzona!</b> ${esc(z.nick)} dostaje zakup - ranga działa od razu. Dziękujemy za wsparcie serwera!`;
        zakonczBlik();
      } else if (s.status === "odrzucone") {
        status.className = "dymek zle";
        status.querySelector(".dymek-tresc").innerHTML = `<small>BetterGame</small>❌ Zamówienie odrzucone${s.powod ? ": " + esc(s.powod) : ""}. Pytania? Napisz na Discordzie.`;
        zakonczBlik();
      }
    } catch {
      /* brak sieci - spróbujemy za chwilę */
    }
  };
  odpytywanie = setInterval(sprawdz, 8000);
  sprawdz();
}

function zakonczBlik() {
  clearInterval(odpytywanie);
  odpytywanie = null;
  try { localStorage.removeItem(KLUCZ_BLIK); } catch { /* bez pamięci przeglądarki */ }
  document.getElementById("czat-wroc").hidden = true;
}

// Zamówienie BLIK zapamiętane w przeglądarce - po odświeżeniu strony można wrócić do kodu i statusu
function przywrocBlik() {
  let z = null;
  try { z = JSON.parse(localStorage.getItem(KLUCZ_BLIK) || "null"); } catch { z = null; }
  if (!z || Date.now() - (z.czas || 0) > 3 * 24 * 3600 * 1000) {
    zakonczBlik();
    return;
  }
  const przycisk = document.getElementById("czat-wroc");
  przycisk.hidden = false;
  przycisk.onclick = () => {
    przycisk.hidden = true;
    otworz();
    pokazCzat(z);
  };
}

async function zloz() {
  const blad = sprawdzFormularz();
  const pole = document.getElementById("blad-formularza");
  pole.textContent = blad || "";
  if (blad) return;

  const f = formularz.elements;
  const zamowienie = {
    nick: f.nick.value.trim(),
    email: f.email.value.trim(),
    platnosc: f.platnosc.value,
    // kody PSC sprawdza ręcznie administrator w panelu; przy BLIK gracz dostaje kod do tytułu przelewu
    kodyPsc: f.platnosc.value === "paysafecard" ? kodyPsc() : [],
    strona: f.strona.value,
    sekundy: Math.round((Date.now() - otwarto) / 1000),
    pozycje: koszyk.map(({ id, ilosc }) => ({ id, ilosc, tryb: produkt(id).tryb })),
    suma: suma(),
    zgody: {
      regulamin: true,
      tresciCyfrowe: true,
      pelnoletnoscLubZgodaOpiekuna: true,
      data: new Date().toISOString(),
    },
  };

  if (!ADRES_ZAMOWIEN) {
    pokazInfo("Płatności chwilowo niedostępne", "Pracujemy nad uruchomieniem płatności online. Twój koszyk zostaje zapisany — wróć za jakiś czas albo napisz do nas na Discordzie.");
    return;
  }

  const przycisk = document.querySelector("[data-dalej]");
  przycisk.disabled = true;
  try {
    // backend sam liczy cenę na podstawie id produktów — kwota z przeglądarki jest tylko informacyjna
    const odp = await fetch(ADRES_ZAMOWIEN, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(zamowienie),
    });
    const wynik = await odp.json().catch(() => ({}));
    if (!odp.ok) {
      pole.textContent = wynik.blad || "Nie udało się złożyć zamówienia. Spróbuj ponownie za chwilę.";
      return;
    }
    koszyk = [];
    zapiszKoszyk(koszyk);
    renderujKoszyk();
    formularz.reset();
    pokazPolaPlatnosci();
    if (zamowienie.platnosc === "blik") {
      const z = { id: wynik.id, token: wynik.token, kod: wynik.kod, telefon: wynik.telefon || "", suma: wynik.suma, nick: zamowienie.nick, czas: Date.now() };
      try { localStorage.setItem(KLUCZ_BLIK, JSON.stringify(z)); } catch { /* bez pamięci przeglądarki */ }
      pokazCzat(z);
    } else {
      pokazInfo(`Zamówienie #${wynik.id} przyjęte`,
        `Administrator sprawdzi kod paysafecard i nada zakup na konto ${zamowienie.nick} — zwykle w ciągu kilku godzin. ` +
        "Nie musisz być wtedy w grze: ranga zadziała od razu po zatwierdzeniu, a klucze dostaniesz przy wejściu na GenBlock. " +
        "Problem? Napisz ticket na Discordzie i podaj numer zamówienia.");
    }
  } catch {
    pole.textContent = "Nie udało się złożyć zamówienia. Spróbuj ponownie za chwilę.";
  } finally {
    przycisk.disabled = false;
  }
}

/* ---------- zdarzenia ---------- */

// przyciski "Kopiuj" w czacie BLIK
document.addEventListener("click", (e) => {
  const k = e.target.closest("[data-kopiuj]");
  if (k) kopiujPole(k.dataset.kopiuj);
});

document.addEventListener("click", (e) => {
  const t = e.target.closest("button, [data-zamknij-koszyk]");
  if (!t) return;

  if (t.dataset.dodaj) dodaj(t.dataset.dodaj);
  else if (t.dataset.ilosc) zmienIlosc(t.dataset.ilosc, Number(t.dataset.zmiana));
  else if (t.hasAttribute("data-otworz-koszyk")) otworz();
  else if (t.hasAttribute("data-zamknij-koszyk")) zamknij();
  else if (t.hasAttribute("data-wstecz")) ustawKrok("lista");
  else if (t.hasAttribute("data-dalej") && PLATNOSCI_WYLACZONE) {
    pokazInfo("Płatności są chwilowo niedostępne", "Zakupy realizujemy teraz przez ticket na naszym Discordzie. Otwórz ticket i napisz, co chcesz kupić oraz swój nick.");
    window.open(DISCORD, "_blank", "noopener");
  }
  else if (t.hasAttribute("data-dalej")) krok === "lista" ? ustawKrok("dane") : zloz();
  else if (t.dataset.tryb) ustawTryb(t.dataset.tryb);
  else if (t.dataset.kategoria) {
    wybranaKategoria = t.dataset.kategoria;
    document.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", b === t));
    renderujProdukty();
    }
});

formularz.addEventListener("submit", (e) => {
  e.preventDefault();
  if (PLATNOSCI_WYLACZONE) return;
  zloz();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && szuflada.classList.contains("open")) zamknij();
});

renderujTryby();
renderujKategorie();
renderujProdukty();
renderujKoszyk();
ustawKrok("lista");
if (location.hash === "#koszyk") otworz();
przywrocBlik();
