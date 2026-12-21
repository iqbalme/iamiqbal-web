import PostalMime from 'postal-mime';
import ADMIN_HTML from './admin.js';

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};

const LIMITS = {
  name: 120,
  project_type: 80,
  message: 4000,
  messageMin: 10,
  contact: 160,
  source: 60,
  bodyBytes: 24 * 1024,
};

const RATE = { max: 5, windowMinutes: 10 };
const PAGE_SIZE_DEFAULT = 20;
const PAGE_SIZE_MAX = 50;

const EMAIL_LIMITS = {
  rawBytes: 20 * 1024 * 1024, // 20 MB; batas Cloudflare 25 MiB
  subject: 200,
  message: 20000,
  fromName: 120,
  rateMax: 40, // per pengirim per 10 menit
  rateWindowMinutes: 10,
  maxAttachmentNames: 10,
};

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...extra } });

/* ---------- CORS ---------- */

function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function corsHeaders(request, env) {
  const origin = request.headers.get('origin');
  const list = allowedOrigins(env);
  let allow = null;
  if (list.includes('*')) allow = '*';
  else if (origin && list.includes(origin)) allow = origin;
  if (!allow) return {};
  return {
    'access-control-allow-origin': allow,
    'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'access-control-allow-headers': 'content-type, authorization',
    'access-control-max-age': '86400',
    vary: 'origin',
  };
}

/* ---------- helpers ---------- */

const str = (v) => (typeof v === 'string' ? v.trim() : '');

function clean(v, max) {
  // buang karakter kontrol (kecuali newline & tab) lalu potong
  return String(v ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);
}

function tokenFrom(request) {
  const h = request.headers.get('authorization') || '';
  const m = /^Bearer\s+(.+)$/i.exec(h);
  return m ? m[1].trim() : '';
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  if (ea.length !== eb.length) return false;
  let out = 0;
  for (let i = 0; i < ea.length; i++) out |= ea[i] ^ eb[i];
  return out === 0;
}

/* ---------- sesi login admin (cookie HttpOnly bertanda tangan HMAC) ---------- */

const SESSION_COOKIE = 'rakit_session';
const SESSION_TTL = 12 * 60 * 60; // 12 jam (detik)

const enc = new TextEncoder();

function b64url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function sessionSecret(env) {
  const base = env.SESSION_SECRET || env.ADMIN_PASS || env.ADMIN_TOKEN || '';
  return base ? `rakit-session:${base}` : '';
}

async function hmacHexLike(env, text) {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(sessionSecret(env)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(text));
  return b64url(new Uint8Array(sig));
}

async function createSession(env) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL;
  const nonce = b64url(crypto.getRandomValues(new Uint8Array(12)));
  const payload = `${exp}.${nonce}`;
  const sig = await hmacHexLike(env, payload);
  return `${payload}.${sig}`;
}

async function verifySession(env, token) {
  if (!token || !sessionSecret(env)) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [exp, nonce, sig] = parts;
  const expected = await hmacHexLike(env, `${exp}.${nonce}`);
  if (!safeEqual(sig, expected)) return false;
  return Number(exp) > Math.floor(Date.now() / 1000);
}

function getCookie(request, name) {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) {
      try {
        return decodeURIComponent(part.slice(i + 1).trim());
      } catch {
        return '';
      }
    }
  }
  return '';
}

function isSecureRequest(request) {
  const proto = (request.headers.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  if (proto) return proto === 'https';
  if (request.headers.get('cf-visitor')) {
    try {
      return JSON.parse(request.headers.get('cf-visitor')).scheme === 'https';
    } catch {}
  }
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

function sessionCookie(request, value, maxAge) {
  const parts = [
    `${SESSION_COOKIE}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAge}`,
  ];
  if (isSecureRequest(request)) parts.push('Secure');
  return parts.join('; ');
}

async function isAdmin(request, env) {
  // 1) sesi cookie dari halaman /admin
  if (await verifySession(env, getCookie(request, SESSION_COOKIE))) return true;
  // 2) Bearer token opsional untuk skrip/curl (ADMIN_TOKEN di env)
  if (env.ADMIN_TOKEN && safeEqual(tokenFrom(request), env.ADMIN_TOKEN)) return true;
  return false;
}

/* ---------- batas percobaan login (in-memory, per instance) ---------- */

const LOGIN_MAX = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const loginAttempts = new Map();

function loginBlocked(key) {
  const entry = loginAttempts.get(key);
  if (!entry) return false;
  if (entry.resetAt < Date.now()) {
    loginAttempts.delete(key);
    return false;
  }
  return entry.count >= LOGIN_MAX;
}

function noteLoginFailure(key) {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt < now) loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  else entry.count += 1;
  if (loginAttempts.size > 5000) {
    for (const [k, v] of loginAttempts) if (v.resetAt < now) loginAttempts.delete(k);
  }
}

async function handleLogin(request, env) {
  if (!env.ADMIN_PASS || !env.ADMIN_USER) {
    return json({ ok: false, error: 'Login belum dikonfigurasi di server (ADMIN_USER / ADMIN_PASS).' }, 503);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Format data tidak dikenali.' }, 400);
  }
  const username = clean(body?.username ?? '', 120);
  const password = typeof body?.password === 'string' ? body.password : '';

  const ipHash = await hashIp(clientIp(request), env.IP_SALT || env.ADMIN_PASS);
  if (loginBlocked(ipHash)) {
    return json({ ok: false, error: 'Terlalu banyak percobaan login. Coba lagi 15 menit lagi.' }, 429);
  }

  const okUser = safeEqual(username, env.ADMIN_USER);
  const okPass = safeEqual(password, env.ADMIN_PASS);
  if (!(okUser && okPass)) {
    noteLoginFailure(ipHash);
    return json({ ok: false, error: 'Username atau password salah.' }, 401);
  }

  loginAttempts.delete(ipHash);
  const token = await createSession(env);
  const headers = new Headers({
    'set-cookie': sessionCookie(request, token, SESSION_TTL),
    'cache-control': 'no-store',
  });
  return new Response(JSON.stringify({ ok: true, user: env.ADMIN_USER }), {
    status: 200,
    headers: { ...JSON_HEADERS, ...Object.fromEntries(headers) },
  });
}

async function hashIp(ip, salt) {
  const data = new TextEncoder().encode(`${salt || 'rakit'}:${ip || ''}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)]
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function clientIp(request) {
  return request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || '';
}

/* ---------- notifikasi Telegram ---------- */

function notifyTelegram(env, text) {
  const token = str(env.TELEGRAM_BOT_TOKEN);
  const chatId = str(env.TELEGRAM_CHAT_ID);
  if (!token || !chatId) return Promise.resolve();
  const pesan = clean(text, 4000);
  return fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: pesan, disable_web_page_preview: true }),
  })
    .then(async (res) => {
      if (!res.ok) {
        const detail = await res.text().catch(() => '');
        console.error(`rakit-inbox telegram: gagal kirim (${res.status}) ${detail.slice(0, 300)}`);
      }
    })
    .catch((err) => {
      console.error('rakit-inbox telegram: error', err && err.message ? err.message : err);
    });
}

function jalankanLatar(ctx, promise) {
  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(promise);
    return;
  }
  return promise;
}

/* ---------- public: POST /api/brief ---------- */

async function readPayload(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > LIMITS.bodyBytes) return { error: 'too_large' };
  const ct = (request.headers.get('content-type') || '').toLowerCase();
  if (ct.includes('application/json')) {
    try {
      const data = await request.json();
      return data && typeof data === 'object' ? { data } : { error: 'bad_json' };
    } catch {
      return { error: 'bad_json' };
    }
  }
  if (ct.includes('application/x-www-form-urlencoded') || ct.includes('multipart/form-data')) {
    try {
      const fd = await request.formData();
      return { data: Object.fromEntries(fd.entries()) };
    } catch {
      return { error: 'bad_form' };
    }
  }
  return { error: 'unsupported_type' };
}

async function handleBrief(request, env, ctx) {
  const payload = await readPayload(request);
  if (payload.error === 'too_large') return json({ ok: false, error: 'Brief terlalu panjang.' }, 413);
  if (payload.error) return json({ ok: false, error: 'Format data tidak dikenali.' }, 415);
  const body = payload.data;

  // honeypot: field "www" harus kosong. Kalau terisi, pura-pura sukses.
  if (str(body.www)) {
    return json({ ok: true, id: 0, received_at: new Date().toISOString() }, 201);
  }

  const name = clean(body.nama ?? body.name, LIMITS.name);
  const projectType = clean(body.jenis ?? body.project_type, LIMITS.project_type) || 'Belum ditentukan';
  const message = clean(body.pesan ?? body.message, LIMITS.message);
  const contact = clean(body.kontak ?? body.contact, LIMITS.contact);
  const source = clean(body.sumber ?? body.source, LIMITS.source) || null;

  const errors = {};
  if (name.length < 2) errors.nama = 'Nama minimal 2 karakter.';
  if (message.length < LIMITS.messageMin) errors.pesan = 'Ceritakan kebutuhan Anda minimal 10 karakter.';
  if (contact && contact.length > LIMITS.contact) errors.kontak = 'Kontak terlalu panjang.';
  if (Object.keys(errors).length) {
    return json({ ok: false, error: 'Periksa kembali isian formulir.', fields: errors }, 422);
  }

  // rate limit per IP (hash) — longgar untuk manusia, ketat untuk bot
  const ip = clientIp(request);
  const ipHash = await hashIp(ip, env.IP_SALT || env.ADMIN_TOKEN);
  const threshold = new Date(Date.now() - RATE.windowMinutes * 60 * 1000).toISOString();
  const recent = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM messages WHERE ip_hash = ? AND created_at > ?'
  )
    .bind(ipHash, threshold)
    .first();
  if ((recent?.n || 0) >= RATE.max) {
    return json(
      { ok: false, error: 'Terlalu banyak kiriman dalam waktu singkat. Coba lagi beberapa menit lagi atau hubungi lewat WhatsApp.' },
      429
    );
  }

  const ua = clean(request.headers.get('user-agent') || '', 300) || null;
  const result = await env.DB.prepare(
    `INSERT INTO messages (name, project_type, message, contact, source, user_agent, ip_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(name, projectType, message, contact || null, source, ua, ipHash)
    .run();

  const row = await env.DB.prepare('SELECT id, created_at FROM messages WHERE id = ?')
    .bind(result.meta.last_row_id)
    .first();

  const teks = [
    `📥 Brief baru #${row.id}`,
    `Nama: ${name}`,
    `Jenis: ${projectType}`,
    `Kontak: ${contact || '-'}`,
    `Sumber: ${source || '-'}`,
    '',
    message.slice(0, 1500),
  ].join('\n');
  await Promise.resolve(jalankanLatar(ctx, notifyTelegram(env, teks))).catch(() => {});

  return json({ ok: true, id: row.id, received_at: row.created_at }, 201);
}

/* ---------- admin: inbox ---------- */

function serialize(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    project_type: row.project_type,
    message: row.message,
    contact: row.contact || '',
    status: row.status,
    source: row.source || '',
    subject: row.subject || '',
    created_at: row.created_at,
    read_at: row.read_at || null,
  };
}

async function handleList(url, env) {
  const status = url.searchParams.get('status');
  const q = clean(url.searchParams.get('q') || '', 100);
  const limit = Math.min(PAGE_SIZE_MAX, Math.max(1, Number(url.searchParams.get('limit')) || PAGE_SIZE_DEFAULT));
  const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);

  const where = [];
  const binds = [];
  if (status === 'unread' || status === 'read') {
    where.push('status = ?');
    binds.push(status);
  }
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    where.push("(name LIKE ? ESCAPE '\\' OR message LIKE ? ESCAPE '\\' OR contact LIKE ? ESCAPE '\\' OR project_type LIKE ? ESCAPE '\\' OR subject LIKE ? ESCAPE '\\')");
    binds.push(like, like, like, like, like);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = await env.DB.prepare(
    `SELECT id, name, project_type, contact, status, source, subject, created_at,
            substr(message, 1, 180) AS message
     FROM messages ${clause}
     ORDER BY created_at DESC, id DESC
     LIMIT ? OFFSET ?`
  )
    .bind(...binds, limit, offset)
    .all();

  const totalRow = await env.DB.prepare(`SELECT COUNT(*) AS n FROM messages ${clause}`).bind(...binds).first();
  const counts = await env.DB.prepare(
    `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'unread' THEN 1 ELSE 0 END) AS unread FROM messages`
  ).first();
  const today = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM messages WHERE created_at >= strftime('%Y-%m-%dT00:00:00.000Z', 'now')`
  ).first();

  return json({
    ok: true,
    items: rows.results.map(serialize),
    total: totalRow?.n || 0,
    offset,
    limit,
    counts: {
      total: counts?.total || 0,
      unread: counts?.unread || 0,
      read: (counts?.total || 0) - (counts?.unread || 0),
      today: today?.n || 0,
    },
  });
}

async function handleDetail(id, env) {
  const row = await env.DB.prepare('SELECT * FROM messages WHERE id = ?').bind(id).first();
  if (!row) return json({ ok: false, error: 'Pesan tidak ditemukan.' }, 404);
  return json({ ok: true, item: serialize(row) });
}

async function handleUpdate(request, id, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Format data tidak dikenali.' }, 400);
  }
  const status = body?.status;
  if (status !== 'read' && status !== 'unread') {
    return json({ ok: false, error: "Status harus 'read' atau 'unread'." }, 422);
  }
  const existing = await env.DB.prepare('SELECT id, status FROM messages WHERE id = ?').bind(id).first();
  if (!existing) return json({ ok: false, error: 'Pesan tidak ditemukan.' }, 404);
  if (existing.status !== status) {
    if (status === 'read') {
      await env.DB.prepare("UPDATE messages SET status = 'read', read_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?")
        .bind(id)
        .run();
    } else {
      await env.DB.prepare("UPDATE messages SET status = 'unread', read_at = NULL WHERE id = ?").bind(id).run();
    }
  }
  const row = await env.DB.prepare('SELECT * FROM messages WHERE id = ?').bind(id).first();
  return json({ ok: true, item: serialize(row) });
}

async function handleDelete(id, env) {
  const res = await env.DB.prepare('DELETE FROM messages WHERE id = ?').bind(id).run();
  if (!res.meta.changes) return json({ ok: false, error: 'Pesan tidak ditemukan.' }, 404);
  return json({ ok: true });
}

const BULK_DELETE_MAX = 100;

async function handleBulkDelete(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Format data tidak dikenali.' }, 400);
  }
  if (!Array.isArray(body?.ids)) {
    return json({ ok: false, error: 'Daftar id tidak valid.' }, 422);
  }
  const ids = [...new Set(body.ids.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))];
  if (!ids.length) {
    return json({ ok: false, error: 'Pilih minimal satu brief untuk dihapus.' }, 422);
  }
  if (ids.length > BULK_DELETE_MAX) {
    return json({ ok: false, error: `Maksimal ${BULK_DELETE_MAX} brief per permintaan hapus massal.` }, 413);
  }
  const placeholders = ids.map(() => '?').join(', ');
  const res = await env.DB.prepare(`DELETE FROM messages WHERE id IN (${placeholders})`).bind(...ids).run();
  return json({ ok: true, deleted: Number(res.meta?.changes || 0) });
}

/* ---------- email: Cloudflare Email Routing → Email Worker ---------- */

function htmlToText(html) {
  return String(html || '')
    .replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|li|h[1-6]|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, d) => {
      const n = Number(d);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    })
    .replace(/&amp;/gi, '&')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function mailbox(value) {
  if (!value || typeof value !== 'object') return { name: '', address: '' };
  if (value.address === undefined && Array.isArray(value.group) && value.group.length) {
    return mailbox(value.group[0]);
  }
  return { name: str(value.name), address: str(value.address) };
}

function emailAllowedTo(env) {
  return String(env.EMAIL_ALLOWED_TO || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

async function emailRateExceeded(env, sender) {
  const ipHash = await hashIp(`email:${sender.toLowerCase()}`, env.IP_SALT || env.ADMIN_TOKEN);
  const threshold = new Date(Date.now() - EMAIL_LIMITS.rateWindowMinutes * 60 * 1000).toISOString();
  const recent = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM messages WHERE ip_hash = ? AND created_at > ?'
  )
    .bind(ipHash, threshold)
    .first();
  return { ipHash, exceeded: (recent?.n || 0) >= EMAIL_LIMITS.rateMax };
}

async function storeEmailRow(env, row) {
  try {
    return await env.DB.prepare(
      `INSERT INTO messages (name, project_type, message, contact, source, user_agent, ip_hash, subject)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(row.name, row.projectType, row.message, row.contact, row.source, row.userAgent, row.ipHash, row.subject)
      .run();
  } catch (err) {
    // database lama belum menjalankan migrasi 0002 (kolom subject belum ada)
    console.error('rakit-inbox email: insert dengan subject gagal, coba tanpa kolom subject', err && err.message);
    const fallback = row.subject ? `Subjek: ${row.subject}\n\n${row.message}` : row.message;
    return env.DB.prepare(
      `INSERT INTO messages (name, project_type, message, contact, source, user_agent, ip_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(row.name, row.projectType, fallback, row.contact, row.source, row.userAgent, row.ipHash)
      .run();
  }
}

async function handleEmail(message, env, ctx) {
  const to = str(message.to).toLowerCase();
  const allowed = emailAllowedTo(env);
  if (allowed.length && !allowed.includes(to)) {
    message.setReject('Alamat tujuan tidak diizinkan untuk inbox ini.');
    return;
  }
  if (message.rawSize > EMAIL_LIMITS.rawBytes) {
    message.setReject('Email terlalu besar untuk diproses inbox.');
    return;
  }

  const headerSubject = clean(message.headers.get('subject') || '', EMAIL_LIMITS.subject);
  const senderFallback = str(message.from).toLowerCase();
  const rate = await emailRateExceeded(env, senderFallback || 'unknown');
  if (rate.exceeded) {
    message.setReject('Terlalu banyak email dari alamat ini dalam waktu singkat.');
    return;
  }

  let parsed = null;
  try {
    parsed = await PostalMime.parse(await new Response(message.raw).arrayBuffer());
  } catch (err) {
    console.error('rakit-inbox email: gagal parse MIME', err && err.message);
  }

  const from = mailbox(parsed?.from);
  const sender = (from.address || senderFallback || '').toLowerCase();
  const subject = clean(parsed?.subject || headerSubject, EMAIL_LIMITS.subject) || '(tanpa subjek)';
  const name =
    clean(from.name, EMAIL_LIMITS.fromName) ||
    clean(sender.split('@')[0] || 'Email masuk', EMAIL_LIMITS.name) ||
    'Email masuk';

  let body = clean(parsed?.text || '', EMAIL_LIMITS.message);
  if (!body && parsed?.html) body = clean(htmlToText(parsed.html), EMAIL_LIMITS.message);
  if (!body) body = '(Email tidak memiliki isi teks. Buka email aslinya untuk melihat konten HTML.)';

  const attachments = Array.isArray(parsed?.attachments) ? parsed.attachments : [];
  if (attachments.length) {
    const names = attachments
      .slice(0, EMAIL_LIMITS.maxAttachmentNames)
      .map((a) => clean(a?.filename || '', 80) || '(tanpa nama)');
    const more = attachments.length > names.length ? ` dan ${attachments.length - names.length} lainnya` : '';
    body = `${body}\n\nLampiran (${attachments.length}, isi tidak disimpan): ${names.join(', ')}${more}`;
    body = clean(body, EMAIL_LIMITS.message + 400);
  }

  const row = {
    name,
    projectType: 'Email masuk',
    message: body,
    contact: sender || null,
    source: clean(`email → ${to}`, LIMITS.source),
    userAgent: clean(message.headers.get('user-agent') || '', 300) || null,
    ipHash: rate.ipHash,
    subject,
  };

  const result = await storeEmailRow(env, row);
  console.log(`rakit-inbox email: tersimpan #${result?.meta?.last_row_id} dari ${sender || '?'} ke ${to}`);

  const teksEmail = [
    `📧 Email masuk #${result?.meta?.last_row_id || '?'}`,
    `Dari: ${name} <${sender || '?'}>`,
    `Ke: ${to || '-'}`,
    `Subjek: ${subject}`,
    '',
    body.slice(0, 1500),
  ].join('\n');
  jalankanLatar(ctx, notifyTelegram(env, teksEmail));

  const forwardTo = str(env.EMAIL_FORWARD_TO);
  if (forwardTo) {
    try {
      await message.forward(forwardTo);
    } catch (err) {
      console.error('rakit-inbox email: forward gagal', err && err.message);
    }
  }
}

/* ---------- router ---------- */

export default {
  async email(message, env, ctx) {
    try {
      await handleEmail(message, env, ctx);
    } catch (err) {
      console.error('rakit-inbox email error', err && err.stack ? err.stack : err);
      // jangan lempar error agar email tidak dipantulkan (bounce) ke pengirim
    }
  },

  async fetch(request, env, ctx) {
    const response = await handleRequest(request, env, ctx);
    const headers = new Headers(response.headers);
    headers.set('x-robots-tag', 'noindex, nofollow, noarchive, nosnippet');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};

async function handleRequest(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();
    const cors = corsHeaders(request, env);

    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    try {
      // crawler: larang indeks seluruh host worker
      if (pathname === '/robots.txt' && method === 'GET') {
        return new Response('User-agent: *\nDisallow: /\n', {
          status: 200,
          headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
        });
      }

      // health / info
      if (pathname === '/' && method === 'GET') {
        return json({ ok: true, service: 'rakit-inbox', admin: '/admin' }, 200, cors);
      }

      // POST /api/brief — publik (dari situs statis)
      if (pathname === '/api/brief' && method === 'POST') {
        const res = await handleBrief(request, env, ctx);
        res.headers.set('cache-control', 'no-store');
        for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
        return res;
      }

      // Admin UI
      if ((pathname === '/admin' || pathname === '/admin/') && method === 'GET') {
        return new Response(ADMIN_HTML, {
          status: 200,
          headers: {
            'content-type': 'text/html; charset=utf-8',
            'cache-control': 'no-store',
            'x-content-type-options': 'nosniff',
            'referrer-policy': 'no-referrer',
            'x-frame-options': 'DENY',
            'content-security-policy':
              "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
          },
        });
      }

      // login / logout / cek sesi — hanya dari halaman /admin (same-origin, tanpa CORS)
      if (pathname === '/api/login' && method === 'POST') {
        return handleLogin(request, env);
      }
      if (pathname === '/api/logout' && method === 'POST') {
        return json({ ok: true }, 200, {
          'set-cookie': sessionCookie(request, '', 0),
        });
      }
      if (pathname === '/api/session' && method === 'GET') {
        const ok = await isAdmin(request, env);
        return ok
          ? json({ ok: true, user: env.ADMIN_USER || 'admin' })
          : json({ ok: false, error: 'Belum masuk.' }, 401);
      }

      // semua endpoint /api/inbox* wajib sesi admin (atau Bearer token)
      if (pathname.startsWith('/api/')) {
        if (!(await isAdmin(request, env))) {
          return json({ ok: false, error: 'Tidak diizinkan. Silakan masuk sebagai admin.' }, 401, cors);
        }

        if (pathname === '/api/stats' && method === 'GET') {
          const counts = await env.DB.prepare(
            `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'unread' THEN 1 ELSE 0 END) AS unread FROM messages`
          ).first();
          return json(
            {
              ok: true,
              total: counts?.total || 0,
              unread: counts?.unread || 0,
              read: (counts?.total || 0) - (counts?.unread || 0),
            },
            200,
            cors
          );
        }

        if (pathname === '/api/inbox' && method === 'GET') {
          const res = await handleList(url, env);
          for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
          return res;
        }

        if (pathname === '/api/inbox' && method === 'DELETE') {
          const res = await handleBulkDelete(request, env);
          for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
          return res;
        }

        const m = /^\/api\/inbox\/(\d+)$/.exec(pathname);
        if (m) {
          const id = Number(m[1]);
          let res;
          if (method === 'GET') res = await handleDetail(id, env);
          else if (method === 'PATCH') res = await handleUpdate(request, id, env);
          else if (method === 'DELETE') res = await handleDelete(id, env);
          else return json({ ok: false, error: 'Metode tidak didukung.' }, 405, { ...cors, allow: 'GET, PATCH, DELETE' });
          for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
          return res;
        }

        return json({ ok: false, error: 'Endpoint tidak ditemukan.' }, 404, cors);
      }

      return json({ ok: false, error: 'Endpoint tidak ditemukan.' }, 404);
    } catch (err) {
      console.error('rakit-inbox error', err && err.stack ? err.stack : err);
      return json({ ok: false, error: 'Terjadi kesalahan di server.' }, 500, cors);
    }
}
