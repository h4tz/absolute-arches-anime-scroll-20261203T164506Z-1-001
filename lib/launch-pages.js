// The two pages served by middleware.js while the site is locked.

const PHONE = '+1 409 305 8553';
const EMAIL = 'info@absolutearches.com';

function shell({ title, head = '', main }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${head}
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" type="image/svg+xml" href="/assets/images/logo/logo_browser_tab.svg?v=2">
<link rel="apple-touch-icon" href="/assets/images/logo/logo_header.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
  :root{color-scheme:dark;--glow:#5FD0E6;--ink:#E8EEF7;--mute:#A3B1C7}
  *{box-sizing:border-box}
  body{
    margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:32px 20px;
    background:
      radial-gradient(900px 600px at 50% -10%, #0E2C6299, transparent),
      linear-gradient(180deg,#030916,#06122A);
    color:var(--ink);font-family:Inter,system-ui,-apple-system,sans-serif;
    -webkit-font-smoothing:antialiased;
  }
  main{width:min(600px,100%);text-align:center}
  .logo{height:clamp(64px,12vw,88px);width:auto;max-width:100%;margin:0 auto 44px;display:block}
  h1{
    font:800 clamp(38px,8vw,64px)/1.05 Manrope,sans-serif;letter-spacing:-.035em;
    margin:0 0 18px;text-wrap:balance;
  }
  p{color:var(--mute);font-size:17px;line-height:1.65;margin:0 auto 36px;max-width:44ch}
  .contact{display:flex;flex-wrap:wrap;justify-content:center;gap:12px}
  .btn{
    display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 24px;
    border-radius:999px;border:1px solid #4A8FBC66;background:transparent;color:var(--ink);
    text-decoration:none;font:700 16px Manrope,sans-serif;cursor:pointer;transition:border-color .2s,color .2s;
  }
  .btn:hover{border-color:var(--glow);color:var(--glow)}
  .btn.pri{border-color:transparent;background:#1A6BAF;color:#fff}
  .btn.pri:hover{background:#11538A;color:#fff}
  :focus-visible{outline:3px solid var(--glow);outline-offset:3px}
  form{display:grid;gap:14px;width:min(360px,100%);margin:0 auto;text-align:left}
  label{font:600 14px Manrope,sans-serif}
  input{
    width:100%;min-height:52px;padding:0 18px;border-radius:14px;border:1px solid #4A8FBC66;
    background:#0D1E3D;color:var(--ink);font:16px Inter,sans-serif;
  }
  .err{color:#FFB4A8;font-size:15px;margin:0 auto 20px}
</style>
</head>
<body>
<main>
  <img class="logo" src="/assets/images/logo/logo-white.svg" alt="Absolute Arches">
${main}
</main>
</body>
</html>`;
}

export function launchPage() {
  const description = 'Absolute Arches designs and manufactures full-arch, implant and crown & bridge work for dental labs. Launching soon.';
  const safe = description.replace(/&/g, '&amp;');
  return shell({
    title: 'Absolute Arches | Launching soon',
    head: `<meta name="description" content="${safe}">
<link rel="canonical" href="https://www.absolutearches.com/">
<meta property="og:title" content="Absolute Arches | Launching soon">
<meta property="og:description" content="${safe}">
<meta property="og:url" content="https://www.absolutearches.com/">
<meta property="og:image" content="https://www.absolutearches.com/assets/images/arches-lab/06-brand.jpg">`,
    main: `  <h1>Launching soon</h1>
  <p>We design and manufacture full-arch, implant and crown &amp; bridge work for dental labs. Our new site is on its way. Until then, call or email us.</p>
  <div class="contact">
    <a class="btn pri" href="tel:${PHONE.replace(/[^\d+]/g, '')}">${PHONE}</a>
    <a class="btn" href="mailto:${EMAIL}">${EMAIL}</a>
  </div>`,
  });
}

export function teamPage(message = '', showForm = true) {
  return shell({
    title: 'Team access | Absolute Arches',
    head: '<meta name="robots" content="noindex">',
    main: `  <h1>Team access</h1>
  ${message ? `<p class="err" role="alert">${message}</p>` : ''}
  ${showForm ? `<form method="post" action="/team">
    <label for="password">Password</label>
    <input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
    <button class="btn pri" type="submit">View the site</button>
  </form>` : ''}`,
  });
}
