// The two pages served by middleware.js while the site is locked.

const PHONE = '+1 409 305 8553';
const EMAIL = 'info@absolutearches.com';

// The home page's 3D arch. Deferred, so the text and contact buttons show first;
// if WebGL or a script fails, the page simply keeps its plain background.
const ARCH_SCRIPTS = [
  '/vendor/three.min.js',
  '/vendor/STLLoader.js',
  '/vendor/OrbitControls.js',
  '/assets/js/arch-hero.js?v=1',
].map((src) => `<script defer src="${src}"></script>`).join('\n');

function shell({ title, head = '', main, before = '', after = '', bodyClass = '' }) {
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
  /* Launch page: text on the left, arch on the right; stacked on phones and
     tablets (same breakpoint the arch script uses to centre itself). */
  .launch{position:relative;overflow-x:hidden;justify-items:start;padding:40px max(6vw,20px);
    background:radial-gradient(950px 640px at 68% 45%,#0E2C62 0,#071530 43%,#02060f 100%)}
  .launch main{position:relative;z-index:2;width:min(480px,42vw);text-align:left;pointer-events:none}
  .launch main a{pointer-events:auto}
  .launch .logo{margin-left:0}
  .launch p{margin-left:0}
  .launch .contact{justify-content:flex-start}
  .launch .legal{margin:28px 0 0;font-size:14px}
  .launch .legal a{color:inherit;text-underline-offset:3px}
  #hero3d,#heroScan{position:absolute;inset:0;width:100%;height:100%}
  #heroScan{pointer-events:none;z-index:1}
  #hero3d canvas{display:block;width:100%;height:100%;cursor:grab;outline:none;touch-action:pan-y!important}
  #hero3d canvas:active{cursor:grabbing}
  @media (max-width:1360px){
    #hero3d,#heroScan{left:18%;top:20%;width:82%;height:60%}
  }
  @media (max-width:760px),(pointer:coarse){
    .launch{align-items:start;justify-items:center;padding:0 20px 40px;
      background:radial-gradient(600px 420px at 50% 24%,#0E2C62 0,#071530 50%,#02060f 100%)}
    .launch main{width:min(560px,100%);margin-top:48svh;text-align:center}
    .launch .logo{position:absolute;bottom:calc(100% + 48svh - 88px);left:0;right:0;height:64px;margin:0 auto}
    .launch p{margin:0 auto 28px}
    .launch .legal{margin:24px auto 0}
    .launch .contact{justify-content:center}
    .launch #hero3d,.launch #heroScan{left:0;top:64px;width:100%;height:calc(48svh - 64px)}
  }
</style>
</head>
<body class="${bodyClass}">
${before}
<main>
  <img class="logo" src="/assets/images/logo/logo-white.svg" alt="Absolute Arches">
${main}
</main>
${after}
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
    bodyClass: 'launch',
    before: '<div id="hero3d" role="img" aria-label="Glowing 3D model of an upper dental arch"></div>\n<canvas id="heroScan" aria-hidden="true"></canvas>',
    after: ARCH_SCRIPTS,
    main: `  <h1>Launching soon</h1>
  <p>We design and manufacture full-arch, implant and crown &amp; bridge work for dental labs. Our new site is on its way. Until then, call or email us.</p>
  <div class="contact">
    <a class="btn pri" href="tel:${PHONE.replace(/[^\d+]/g, '')}">${PHONE}</a>
    <a class="btn" href="mailto:${EMAIL}">${EMAIL}</a>
  </div>
  <p class="legal"><a href="/privacy.html">Privacy Policy</a></p>`,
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
