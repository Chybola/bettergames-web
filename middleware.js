// TYMCZASOWO: przerwa techniczna strony (Vercel Routing Middleware).
// Otwarcie strony: usuń ten plik (git rm middleware.js) i wypchnij na main – albo `git revert` tego commita.
// Panel adminów sklepu (/sklep/panel) i /api zostają dostępne.

export const config = {
  matcher: ["/((?!sklep/panel|api/|img/|css/|favicon).*)"],
};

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
</body>
</html>`;

export default function middleware() {
  return new Response(STRONA, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8", "Retry-After": "3600", "Cache-Control": "no-store" },
  });
}
