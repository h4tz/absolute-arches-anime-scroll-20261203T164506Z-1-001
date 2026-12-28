/**
 * Absolute Arches — pre-launch gate (Vercel Routing Middleware).
 *
 * Runs on the server before every page, file and API call.
 * The site is LOCKED unless SITE_LIVE is turned on.
 *
 * Environment variables (Vercel → Project → Settings → Environment Variables;
 * redeploy after changing one):
 *   TEAM_PASSWORD  what the team types at /team. At least 12 characters.
 *                  Never commit it: this repo is public.
 *   SITE_LIVE      set to "true" on launch day. Unset or anything else = locked.
 */

import { launchPage, teamPage } from './lib/launch-pages.js';

const COOKIE = 'aa_team';
const SESSION_SECONDS = 7 * 24 * 60 * 60;
const MIN_PASSWORD = 12;
const MAX_LOGIN_BYTES = 4096;

// Reachable without the password. Images, fonts and scripts stay open because
// they are cached for a year, so a "blocked" reply could stick in browsers.
const PUBLIC_PATHS = new Set([
  '/favicon.ico',
  '/robots.txt',
  // The Privacy Policy holds the SMS terms, so it must always be readable.
  '/privacy',
  '/privacy.html',
  '/privacy-policy',
  '/privacy-policy.html',
]);
const PUBLIC_FOLDERS = ['/assets/', '/vendor/', '/stlfiles/'];

const encoder = new TextEncoder();

function isLive() {
  return (process.env.SITE_LIVE || '').trim().toLowerCase() === 'true';
}

function teamPassword() {
  const value = process.env.TEAM_PASSWORD || '';
  return value.length >= MIN_PASSWORD ? value : '';
}

async function sign(secret, text) {
  const key = await crypto.subtle.importKey(
    'raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(text)));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function sameText(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function readCookie(request) {
  for (const part of (request.headers.get('cookie') || '').split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === COOKIE) return rest.join('=');
  }
  return '';
}

// The cookie is "<expiry>.<signature>", signed with the password, so changing
// the password signs everyone out.
async function isTeam(request) {
  const password = teamPassword();
  const match = /^(\d{1,12})\.([0-9a-f]{64})$/.exec(readCookie(request));
  if (!password || !match) return false;
  if (Number(match[1]) <= Date.now() / 1000) return false;
  return sameText(match[2], await sign(password, `session:${match[1]}`));
}

function html(body, status = 200, headers = {}) {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Frame-Options': 'DENY',
      ...headers,
    },
  });
}

function redirect(location, status, headers = {}) {
  return new Response(null, {
    status,
    headers: { Location: location, 'Cache-Control': 'no-store', ...headers },
  });
}

async function handleTeam(request) {
  const noindex = { 'X-Robots-Tag': 'noindex' };
  const password = teamPassword();
  if (!password) {
    console.error(`[gate] TEAM_PASSWORD is missing or shorter than ${MIN_PASSWORD} characters`);
    return html(teamPage('Team access is not set up yet.', false), 503, noindex);
  }

  if (request.method !== 'POST') {
    if (await isTeam(request)) return redirect('/', 303);
    return html(teamPage(), 200, noindex);
  }

  const body = await request.text();
  const typed = body.length <= MAX_LOGIN_BYTES
    ? new URLSearchParams(body).get('password') || ''
    : '';
  // Compare signatures rather than the raw text so timing reveals nothing.
  const [a, b] = await Promise.all([sign(password, `login:${typed}`), sign(password, `login:${password}`)]);
  if (!sameText(a, b)) {
    return html(teamPage('That password is not right. Please try again.'), 401, noindex);
  }

  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const token = `${expires}.${await sign(password, `session:${expires}`)}`;
  return redirect('/', 303, {
    'Set-Cookie': `${COOKIE}=${token}; Path=/; Max-Age=${SESSION_SECONDS}; HttpOnly; Secure; SameSite=Lax`,
  });
}

// Returning nothing lets the request carry on to the real site.
export default async function middleware(request) {
  const { pathname } = new URL(request.url);

  if (isLive()) return pathname === '/team' ? redirect('/', 307) : undefined;
  if (pathname === '/team' || pathname === '/team/') return handleTeam(request);
  if (PUBLIC_PATHS.has(pathname)) return undefined;
  if (PUBLIC_FOLDERS.some((folder) => pathname.startsWith(folder))) return undefined;
  if (await isTeam(request)) return undefined;

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    return new Response(JSON.stringify({ ok: false, error: 'We are launching soon. Please call or email us.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
  // Temporary redirects, so search engines keep the real pages on file.
  return pathname === '/' ? html(launchPage()) : redirect('/', 307);
}
