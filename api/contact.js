'use strict';

/**
 * Absolute Arches — contact form endpoint.
 * Vercel Node.js Serverless Function (CommonJS).
 *
 * Required environment variables (set in Vercel → Project → Settings → Environment Variables):
 *   GMAIL_USER          e.g. hari.tiwari@powerdentalstudio.com
 *   GMAIL_APP_PASSWORD  Gmail App Password (never commit this)
 *   MAIL_TO             inbox that receives enquiries (defaults to GMAIL_USER)
 *
 * Optional (local testing only — never set in production):
 *   SMTP_DRY_RUN=1      uses Nodemailer's jsonTransport instead of real SMTP
 */

const nodemailer = require('nodemailer');

const ALLOWED_PRODUCTS = new Set([
  'Crowns & bridges',
  'Implant crowns',
  'All-on-X',
  'Surgical guides',
]);

const LIMITS = {
  lab: 200,
  name: 120,
  email: 254,
  state: 120,
  units: 40,
  need: 60,
  message: 5000,
  website: 200,
};

const RATE = { windowMs: 10 * 60 * 1000, max: 5 };
const hits = new Map(); // ip -> timestamps[]

function send(res, code, payload, extraHeaders) {
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  }
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function clientIp(req) {
  const xf = req.headers && req.headers['x-forwarded-for'];
  if (typeof xf === 'string' && xf.trim()) return xf.split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function isRateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE.windowMs);
  if (recent.length >= RATE.max) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  // Keep the map from growing without bound in a long-lived instance.
  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (!times.length || now - times[times.length - 1] > RATE.windowMs) hits.delete(key);
    }
  }
  return false;
}

function clean(value, max, multiline) {
  if (typeof value !== 'string') return '';
  let out = value.trim().slice(0, max);
  if (!multiline) out = out.replace(/[\r\n]+/g, ' ');
  return out;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

function readBody(req) {
  const body = req.body;
  if (body && typeof body === 'object' && !Buffer.isBuffer(body)) return Promise.resolve(body);
  if (Buffer.isBuffer(body)) {
    try { return Promise.resolve(JSON.parse(body.toString('utf8'))); } catch { return Promise.resolve({}); }
  }
  if (typeof body === 'string') {
    try { return Promise.resolve(JSON.parse(body)); } catch { return Promise.resolve({}); }
  }
  return new Promise((resolve) => {
    let raw = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 20000) {
        req.destroy();
        resolve({});
        return;
      }
      raw += chunk;
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); }
    });
    req.on('error', () => resolve({}));
  });
}

function submittedAt() {
  const now = new Date();
  return {
    label: now.toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'short', timeZone: 'UTC' }) + ' (UTC)',
    iso: now.toISOString(),
  };
}

function businessHtml(d) {
  const rows = [
    ['Lab', d.lab],
    ['Contact', d.name],
    ['Email', d.email],
    ['State', d.state],
    ['Units / month', d.units],
    ['Needs', d.need],
    ['Products', d.products.length ? d.products.join(', ') : '—'],
    ['Lab confirmed', d.only ? 'Yes' : 'No'],
    ['Message', d.message || '—'],
  ];
  const body = rows
    .map(([k, v]) => {
      const safe = escapeHtml(v).replace(/\r?\n/g, '<br>');
      return `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #1A2C4C;color:#8DA2C2;font:600 13px Arial,sans-serif;width:150px;vertical-align:top">${escapeHtml(k)}</td>
        <td style="padding:10px 0;border-bottom:1px solid #1A2C4C;color:#E8EEF7;font:14px/1.5 Arial,sans-serif">${safe}</td>
      </tr>`;
    })
    .join('');

  return `<!doctype html>
<html lang="en"><body style="margin:0;padding:28px;background:#030916">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#0D1E3D;border:1px solid #4A8FBC33;border-radius:18px;overflow:hidden">
    <tr><td style="padding:24px 28px;background:linear-gradient(135deg,#0E2C62,#11538A)">
      <div style="font:800 20px Arial,sans-serif;color:#fff;letter-spacing:-.02em">Absolute Arches</div>
      <div style="font:13px Arial,sans-serif;color:#BFD7EE;margin-top:4px">New website enquiry</div>
    </td></tr>
    <tr><td style="padding:8px 28px 24px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${body}</table>
      <p style="margin:18px 0 0;color:#6F84A6;font:12px Arial,sans-serif">Submitted ${escapeHtml(d.when.label)}</p>
    </td></tr>
  </table>
</body></html>`;
}

function businessText(d) {
  return [
    'New Website Enquiry — Absolute Arches',
    '',
    `Lab: ${d.lab}`,
    `Contact: ${d.name}`,
    `Email: ${d.email}`,
    `State: ${d.state}`,
    `Units / month: ${d.units}`,
    `Needs: ${d.need}`,
    `Products: ${d.products.length ? d.products.join(', ') : '—'}`,
    `Lab confirmed: ${d.only ? 'Yes' : 'No'}`,
    '',
    'Message:',
    d.message || '—',
    '',
    `Submitted: ${d.when.label}`,
  ].join('\n');
}

function ackHtml(d) {
  return `<!doctype html>
<html lang="en"><body style="margin:0;padding:28px;background:#030916">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#0D1E3D;border:1px solid #4A8FBC33;border-radius:18px;overflow:hidden">
    <tr><td style="padding:24px 28px;background:linear-gradient(135deg,#0E2C62,#11538A)">
      <div style="font:800 20px Arial,sans-serif;color:#fff;letter-spacing:-.02em">Absolute Arches</div>
    </td></tr>
    <tr><td style="padding:26px 28px 30px">
      <p style="margin:0 0 12px;color:#E8EEF7;font:600 16px Arial,sans-serif">Hello ${escapeHtml(d.name.split(' ')[0] || d.name)},</p>
      <p style="margin:0 0 14px;color:#B6C5DA;font:14px/1.6 Arial,sans-serif">Thank you for contacting Absolute Arches. We have received your enquiry and our team will review it shortly.</p>
      <p style="margin:0;color:#B6C5DA;font:14px/1.6 Arial,sans-serif">We work lab-to-lab only, and we will reply to this email address.</p>
      <p style="margin:22px 0 0;color:#6F84A6;font:12px Arial,sans-serif">Absolute Arches · Precision, in motion</p>
    </td></tr>
  </table>
</body></html>`;
}

function ackText(d) {
  return [
    `Hello ${d.name.split(' ')[0] || d.name},`,
    '',
    'Thank you for contacting Absolute Arches. We have received your enquiry and our team will review it shortly.',
    'We work lab-to-lab only, and we will reply to this email address.',
    '',
    'Absolute Arches · Precision, in motion',
  ].join('\n');
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return send(res, 405, { ok: false, error: 'Method not allowed.' }, { Allow: 'POST' });
  }

  const ip = clientIp(req);
  if (isRateLimited(ip)) {
    return send(res, 429, { ok: false, error: 'Too many requests. Please try again later.' }, { 'Retry-After': '600' });
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    return send(res, 400, { ok: false, error: 'Invalid request.' });
  }

  // Honeypot: real visitors never fill this hidden field.
  const honeypot = clean(body.website, LIMITS.website);
  if (honeypot) {
    return send(res, 400, { ok: false, error: 'Invalid submission.' });
  }

  const data = {
    lab: clean(body.lab, LIMITS.lab),
    name: clean(body.name, LIMITS.name),
    email: clean(body.email, LIMITS.email).toLowerCase(),
    state: clean(body.state, LIMITS.state),
    units: clean(body.units, LIMITS.units),
    need: clean(body.need, LIMITS.need),
    message: clean(body.message, LIMITS.message, true),
    only: body.only === true || body.only === 'true',
    products: Array.isArray(body.products)
      ? body.products.filter((p) => typeof p === 'string' && ALLOWED_PRODUCTS.has(p)).slice(0, 4)
      : [],
    when: submittedAt(),
  };

  const missing = ['lab', 'name', 'email', 'state'].filter((k) => !data[k]);
  if (missing.length) {
    return send(res, 400, { ok: false, error: 'Please complete all required fields.' });
  }
  if (!validEmail(data.email)) {
    return send(res, 400, { ok: false, error: 'Please enter a valid email address.' });
  }
  if (!data.only) {
    return send(res, 400, { ok: false, error: 'Please confirm you are a dental laboratory.' });
  }

  const dryRun = process.env.SMTP_DRY_RUN === '1';
  const user = process.env.GMAIL_USER || (dryRun ? 'dry-run@example.com' : '');
  const pass = process.env.GMAIL_APP_PASSWORD || '';
  const to = process.env.MAIL_TO || user;

  if (!dryRun && (!user || !pass)) {
    console.error('[contact] email transport is not configured');
    return send(res, 500, { ok: false, error: 'Email service is not configured.' });
  }

  const transporter = dryRun
    ? nodemailer.createTransport({ jsonTransport: true })
    : nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: { user, pass },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });

  try {
    await transporter.sendMail({
      from: `"Absolute Arches" <${user}>`,
      to,
      replyTo: data.email,
      subject: 'New Website Enquiry — Absolute Arches',
      text: businessText(data),
      html: businessHtml(data),
    });
  } catch (err) {
    console.error('[contact] business email failed:', (err && (err.code || err.responseCode)) || 'unknown');
    return send(res, 502, { ok: false, error: 'We could not deliver your enquiry. Please try again.' });
  }

  let ackSent = false;
  try {
    await transporter.sendMail({
      from: `"Absolute Arches" <${user}>`,
      to: data.email,
      replyTo: to,
      subject: 'We received your enquiry — Absolute Arches',
      text: ackText(data),
      html: ackHtml(data),
    });
    ackSent = true;
  } catch (err) {
    console.error('[contact] acknowledgement failed:', (err && (err.code || err.responseCode)) || 'unknown');
  }

  return send(res, 200, { ok: true, ackSent, ...(dryRun ? { dryRun: true } : {}) });
};
