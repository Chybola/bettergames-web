// TYMCZASOWO: przerwa techniczna strony + oznaczanie i blokada odwiedzających (Vercel Routing Middleware).
// Otwarcie strony: usuń ten plik (git rm middleware.js) i wypchnij na main – albo `git revert` commitów z przerwą.
// Panel adminów sklepu (/sklep/panel) i /api zostają dostępne.
// Ciasteczko bg_sid (losowe ID, Domain=bettergame.pl) widzi też panel.bettergame.pl – piksel /sklep/bg.gif zapisuje ID z IP w logu VPS.
// Admin i zaufani (link /bg-zaufany) widzą prawdziwą stronę. Blokada: pytamy VPS (https://panel.bettergame.pl/bg-sprawdz) – listy są tylko na VPS (/usr/local/sbin/bg-blokada.sh).

export const config = {
  matcher: ["/((?!sklep/panel|api/|img/|css/|favicon).*)"],
};

const SPRAWDZ = "https://panel.bettergame.pl/bg-sprawdz";

const STRONA = `<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Przerwa techniczna – BetterGame.pl</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:radial-gradient(circle at 50% 20%,#231539,#110920 70%);color:#ece6f7;font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center;padding:24px;box-sizing:border-box}
  .k{max-width:520px;background:#190f2c;border:1px solid #3a2660;border-radius:18px;padding:36px 28px;box-shadow:0 20px 60px #0008}
  h1{margin:.2em 0;font-size:1.8rem;background:linear-gradient(90deg,#a855f7,#ec4899);-webkit-background-clip:text;background-clip:text;color:transparent}
  p{color:#b9add0;margin:.6em 0}
  .ip{display:inline-block;margin:12px 0;padding:8px 16px;border-radius:10px;background:#231539;color:#fff;font-weight:700;letter-spacing:.5px}
  a.d{display:inline-block;margin-top:14px;padding:12px 22px;border-radius:12px;background:#5865f2;color:#fff;text-decoration:none;font-weight:600}
</style>
</head>
<body>
<div class="k">
  <div style="font-size:2.6rem">🛠️</div>
  <h1>Strona chwilowo niedostępna</h1>
  <p>Trwa krótka przerwa techniczna. Wracamy niedługo!</p>
  <p>Serwery Minecraft działają normalnie – wbijaj:</p>
  <div class="ip">bettergame.pl</div>
  <p>Nowości i pomoc znajdziesz na naszym Discordzie.</p>
  <a class="d" href="https://discord.gg/CQPRgtxKVa" rel="noopener">Dołącz na Discordzie</a>
</div>
<img src="https://panel.bettergame.pl/sklep/bg.gif" alt="" width="1" height="1" style="position:absolute;opacity:0">
</body>
</html>`;

const ZABLOKOWANE = `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>403 – BetterGame.pl</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#110920;color:#ece6f7;font:16px/1.6 system-ui,sans-serif;text-align:center}</style>
</head><body><div><h1>403</h1><p>Dostęp zablokowany.</p></div></body></html>`;

function ciasteczko(req, nazwa) {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + nazwa + "=([^;]+)"));
  return m ? m[1] : "";
}

function noweId() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

export default async function middleware(req) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "";
  let sid = ciasteczko(req, "bg_sid");
  const nowe = !/^[0-9a-f]{32}$/.test(sid);
  if (nowe) sid = noweId();
  const admin = ciasteczko(req, "bg_admin");
  const zaufany = ciasteczko(req, "bg_zaufany");

  let zablokowany = false;
  let pelna = false; // admin i zaufani: prawdziwa strona mimo przerwy
  try {
    const odp = await fetch(SPRAWDZ, {
      headers: {
        "X-Forwarded-For": ip,
        Cookie: `bg_sid=${sid}` + (admin ? `; bg_admin=${admin}` : "") + (zaufany ? `; bg_zaufany=${zaufany}` : ""),
        "User-Agent": req.headers.get("user-agent") || "-",
        "X-Sciezka": new URL(req.url).pathname,
      },
      signal: AbortSignal.timeout(1500),
    });
    zablokowany = odp.status === 403;
    pelna = odp.status === 200;
  } catch {
    /* VPS nie odpowiada - nie blokujemy */
  }

  if (pelna) return; // przepuszczamy do prawdziwej strony

  const naglowki = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" };
  if (nowe) naglowki["Set-Cookie"] = `bg_sid=${sid}; Domain=bettergame.pl; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax`;
  if (zablokowany) return new Response(ZABLOKOWANE, { status: 403, headers: naglowki });
  naglowki["Retry-After"] = "3600";
  return new Response(STRONA, { status: 503, headers: naglowki });
}
