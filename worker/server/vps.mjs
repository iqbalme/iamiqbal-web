// Server Node.js untuk VPS — memakai logika Worker yang sama (src/index.js)
// dengan database SQLite lokal (node:sqlite, tanpa dependensi eksternal).
//
// Jalankan: node server/vps.mjs   (atau: npm run vps)
import http from 'node:http';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/index.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const DB_PATH = resolve(process.env.DB_PATH || resolve(ROOT, 'data', 'rakit-inbox.db'));
const ADMIN_USER = process.env.ADMIN_USER || '';
const ADMIN_PASS = process.env.ADMIN_PASS || '';
const SESSION_SECRET = process.env.SESSION_SECRET || '';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const IP_SALT = process.env.IP_SALT || '';
const ALLOWED_ORIGIN =
  process.env.ALLOWED_ORIGIN || 'https://iamiqbal.web.id,https://www.iamiqbal.web.id';
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || '';
const MAX_BODY = 1024 * 1024; // 1 MB, diproteksi lagi di dalam Worker (24 KB untuk /api/brief)

if (!ADMIN_USER || !ADMIN_PASS) {
  console.error('[rakit-inbox] ADMIN_USER dan ADMIN_PASS wajib diisi. Salin .env.example ke .env lalu isi.');
  process.exit(1);
}
if (ADMIN_PASS.length < 8) {
  console.error('[rakit-inbox] ADMIN_PASS minimal 8 karakter.');
  process.exit(1);
}

/* ---------- SQLite lokal dengan antarmuka mirip D1 ---------- */

mkdirSync(dirname(DB_PATH), { recursive: true });
const sqlite = new DatabaseSync(DB_PATH);
sqlite.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');

// Jalankan semua migrasi di migrations/ yang belum pernah diterapkan (urut nama berkas).
sqlite.exec(
  "CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')))"
);
const appliedMigrations = new Set(
  sqlite.prepare('SELECT name FROM _migrations').all().map((row) => row.name)
);
const migrationsDir = resolve(ROOT, 'migrations');
for (const file of readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()) {
  if (appliedMigrations.has(file)) continue;
  try {
    sqlite.exec(readFileSync(resolve(migrationsDir, file), 'utf8'));
  } catch (err) {
    const msg = String(err && err.message ? err.message : err);
    // Kolom yang sudah ditambahkan manual / sisa percobaan sebelumnya: lanjutkan.
    if (!/duplicate column name/i.test(msg)) throw err;
  }
  sqlite.prepare('INSERT OR IGNORE INTO _migrations (name) VALUES (?)').run(file);
  console.log(`[rakit-inbox] migrasi diterapkan: ${file}`);
}

class Statement {
  constructor(sql) {
    this.sql = sql;
    this.params = [];
  }
  bind(...params) {
    this.params = params;
    return this;
  }
  _stmt() {
    return sqlite.prepare(this.sql);
  }
  async first() {
    const row = this._stmt().get(...this.params);
    return row === undefined ? null : row;
  }
  async all() {
    return { results: this._stmt().all(...this.params) };
  }
  async run() {
    const info = this._stmt().run(...this.params);
    return {
      success: true,
      meta: {
        last_row_id: Number(info.lastInsertRowid),
        changes: Number(info.changes),
      },
    };
  }
}

const DB = {
  prepare(sql) {
    return new Statement(sql);
  },
  async exec(sql) {
    sqlite.exec(sql);
  },
};

const env = {
  DB,
  ADMIN_USER,
  ADMIN_PASS,
  SESSION_SECRET,
  ADMIN_TOKEN,
  IP_SALT,
  ALLOWED_ORIGIN,
  TELEGRAM_BOT_TOKEN,
  TELEGRAM_CHAT_ID,
};

/* ---------- HTTP → Fetch API (Request/Response milik Worker) ---------- */

function toRequest(req, body) {
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const host = req.headers.host || `127.0.0.1:${PORT}`;
  const url = new URL(req.url || '/', `${proto}://${host}`);

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) value.forEach((v) => headers.append(key, v));
    else headers.set(key, value);
  }

  const init = { method: req.method, headers };
  if (body && body.length && req.method !== 'GET' && req.method !== 'HEAD') init.body = body;
  return new Request(url, init);
}

const server = http.createServer(async (req, res) => {
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_BODY) {
        res.writeHead(413, { 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'Data terlalu besar.' }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    }

    const request = toRequest(req, chunks.length ? Buffer.concat(chunks) : undefined);
    const response = await worker.fetch(request, env);

    res.statusCode = response.status;
    response.headers.forEach((value, key) => {
      res.setHeader(key, value);
    });
    const buffer = Buffer.from(await response.arrayBuffer());
    res.end(buffer);
  } catch (err) {
    console.error('[rakit-inbox] request error:', err && err.stack ? err.stack : err);
    if (!res.headersSent) {
      res.writeHead(500, { 'content-type': 'application/json; charset=utf-8' });
    }
    res.end(JSON.stringify({ ok: false, error: 'Terjadi kesalahan di server.' }));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`rakit-inbox (VPS) berjalan di http://${HOST}:${PORT}`);
  console.log(`  Inbox admin : http://${HOST}:${PORT}/admin`);
  console.log(`  Endpoint    : http://${HOST}:${PORT}/api/brief`);
  console.log(`  Database    : ${DB_PATH}`);
  console.log(`  Origin CORS : ${ALLOWED_ORIGIN}`);
});

function shutdown(signal) {
  console.log(`\n[rakit-inbox] ${signal} diterima, menutup server…`);
  server.close(() => {
    try {
      sqlite.close();
    } catch {}
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
