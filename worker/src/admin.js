// Halaman admin inbox (HTML tunggal, tanpa dependensi eksternal).
// Login username/password -> server memasang cookie sesi HttpOnly (rakit_session).
const ADMIN_HTML = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow, noarchive, nosnippet">
<title>Inbox Brief — rakit</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%230b0c0e'/%3E%3Ccircle cx='16' cy='16' r='6' fill='%23d6f24b'/%3E%3C/svg%3E">
<style>
:root{--bg:#0b0c0e;--panel:#101216;--panel2:#14171c;--line:#22262d;--line2:#2d323b;--ink:#f1f2ec;--soft:#a2a8b2;--mute:#6c727c;--lime:#d6f24b;--red:#ff7a6b;--amber:#ffc65c;--green:#7fe0a8;--mono:ui-monospace,'JetBrains Mono','Cascadia Mono',Consolas,monospace;--sans:'Inter Tight','Inter','Segoe UI',system-ui,-apple-system,sans-serif}
*{box-sizing:border-box}
html,body{height:100%}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--sans);font-size:14.5px;line-height:1.5;-webkit-font-smoothing:antialiased}
button,input,textarea{font:inherit;color:inherit}
button{cursor:pointer}
[hidden]{display:none!important}
a{color:inherit}
::selection{background:var(--lime);color:#0b0c0e}

/* ---------- login ---------- */
.login{min-height:100%;display:grid;place-items:center;padding:24px}
.login-card{width:min(400px,100%);background:var(--panel);border:1px solid var(--line);border-radius:22px;padding:30px;display:grid;gap:14px}
.brand{display:flex;align-items:center;gap:9px;font-weight:700;font-size:19px;letter-spacing:-.02em;text-decoration:none}
.brand i{width:9px;height:9px;border-radius:50%;background:var(--lime);display:inline-block}
.login-card h1{margin:6px 0 0;font-size:24px;font-weight:600;letter-spacing:-.02em}
.login-card p{margin:0;color:var(--soft);font-size:13.5px}
.login-card label{font-family:var(--mono);font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--mute);margin-top:6px}
.login-card input{width:100%;background:#0d0f13;border:1px solid var(--line2);border-radius:12px;padding:13px 14px;outline:none;transition:border-color .2s,box-shadow .2s}
.login-card input:focus{border-color:rgba(214,242,75,.6);box-shadow:0 0 0 4px rgba(214,242,75,.12)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid transparent;border-radius:999px;padding:10px 18px;font-weight:600;font-size:13.5px;background:var(--lime);color:#0b0c0e;transition:transform .15s,background .2s,border-color .2s,opacity .2s;white-space:nowrap}
.btn:hover{transform:translateY(-1px)}
.btn:disabled{opacity:.55;cursor:default;transform:none}
.btn-ghost{background:transparent;border-color:var(--line2);color:var(--ink)}
.btn-ghost:hover{border-color:#454b56;background:var(--panel2)}
.btn-danger{background:transparent;border-color:rgba(255,122,107,.4);color:var(--red)}
.btn-danger:hover{background:rgba(255,122,107,.1)}
.btn-sm{padding:7px 13px;font-size:12.5px}
.err{color:var(--red);font-size:13px;min-height:1em;margin:0}

/* ---------- shell ---------- */
.shell{height:100%;display:grid;grid-template-rows:auto 1fr}
.top{display:flex;align-items:center;gap:16px;padding:14px 22px;border-bottom:1px solid var(--line);background:var(--panel)}
.top .brand{flex-shrink:0}
.top .sep{color:var(--line2)}
.top .where{font-family:var(--mono);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--mute)}
.top-stats{display:flex;gap:8px;margin-left:auto;flex-wrap:wrap}
.stat{display:flex;align-items:baseline;gap:7px;padding:6px 12px;border:1px solid var(--line);border-radius:999px;background:var(--panel2);font-size:12.5px;color:var(--soft);white-space:nowrap}
.stat b{color:var(--ink);font-weight:700;font-variant-numeric:tabular-nums}
.stat.hot{border-color:rgba(214,242,75,.35)}
.stat.hot b{color:var(--lime)}
.top-actions{display:flex;gap:8px;margin-left:6px}

.main{display:grid;grid-template-columns:400px minmax(0,1fr);min-height:0}
.side{border-right:1px solid var(--line);display:grid;grid-template-rows:auto auto 1fr;min-height:0;background:var(--panel)}
.side-tools{display:grid;gap:10px;padding:14px 16px 12px;border-bottom:1px solid var(--line)}
.search{position:relative}
.search input{width:100%;background:#0d0f13;border:1px solid var(--line2);border-radius:12px;padding:10px 13px 10px 36px;font-size:13.5px;outline:none;transition:border-color .2s,box-shadow .2s}
.search input:focus{border-color:rgba(214,242,75,.55);box-shadow:0 0 0 3px rgba(214,242,75,.1)}
.search::before{content:'';position:absolute;left:14px;top:50%;width:10px;height:10px;border:1.6px solid var(--mute);border-radius:50%;transform:translateY(-60%);pointer-events:none}
.search::after{content:'';position:absolute;left:23px;top:calc(50% + 2px);width:5px;height:1.6px;background:var(--mute);transform:rotate(45deg);pointer-events:none}
.tabs{display:flex;gap:6px;flex-wrap:wrap}
.tab{background:transparent;border:1px solid var(--line);border-radius:999px;padding:6px 11px;font-size:12px;font-weight:600;color:var(--soft);display:inline-flex;align-items:center;gap:6px;transition:border-color .2s,color .2s,background .2s}
.tab:hover{border-color:var(--line2);color:var(--ink)}
.tab.on{background:var(--lime);border-color:var(--lime);color:#0b0c0e}
.tab em{font-style:normal;font-family:var(--mono);font-size:10.5px;opacity:.75}
.list{overflow-y:auto;min-height:0}
.item{display:grid;grid-template-columns:10px 1fr auto;gap:12px;width:100%;text-align:left;background:transparent;border:0;border-bottom:1px solid var(--line);padding:15px 16px 15px 14px;transition:background .18s;position:relative;cursor:pointer}
.item:hover{background:var(--panel2)}
.item:focus-visible{outline:2px solid var(--lime);outline-offset:-2px}
.item.on{background:#171b21}
.item.picked{background:rgba(214,242,75,.07)}
.pick{width:15px;height:15px;margin:2px 0 0;accent-color:var(--lime);cursor:pointer;align-self:start;flex-shrink:0}
.bulk{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:2px}
.pick-all{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--soft);cursor:pointer;user-select:none}
.pick-all input{width:15px;height:15px;accent-color:var(--lime);cursor:pointer;margin:0}
.bulk-count{font-family:var(--mono);font-size:10.5px;color:var(--mute);letter-spacing:.04em;margin-right:auto}
.item.on::before{content:'';position:absolute;left:0;top:0;bottom:0;width:2px;background:var(--lime)}
.dot{width:8px;height:8px;border-radius:50%;margin-top:5px;background:transparent;border:1.5px solid var(--line2)}
.item.unread .dot{background:var(--lime);border-color:var(--lime);box-shadow:0 0 0 3px rgba(214,242,75,.14)}
.item-top{display:flex;align-items:baseline;gap:8px;min-width:0}
.item-name{font-weight:600;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.item.unread .item-name{font-weight:700}
.item-time{font-family:var(--mono);font-size:10.5px;color:var(--mute);white-space:nowrap}
.item-sub{display:flex;align-items:center;gap:7px;margin:3px 0 5px;min-width:0}
.pill{font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;padding:2px 7px;border-radius:999px;border:1px solid var(--line2);color:var(--soft);white-space:nowrap}
.item.unread .pill{border-color:rgba(214,242,75,.35);color:var(--lime)}
.item-preview{font-size:13px;color:var(--soft);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.item.unread .item-preview{color:#cfd3d9}
.list-empty{padding:38px 20px;text-align:center;color:var(--mute);font-size:13.5px}
.load-more{display:block;margin:14px auto 18px}

/* ---------- detail ---------- */
.detail{display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--bg);position:relative}
.detail-empty{flex:1;display:grid;place-items:center;text-align:center;padding:30px;color:var(--mute)}
.detail-empty .big{font-size:44px;color:var(--line2);line-height:1;margin-bottom:12px}
.detail-empty p{margin:4px 0;font-size:14px;max-width:300px}
.detail-body{flex:1;overflow-y:auto;padding:26px 30px 34px;min-height:0}
.d-head{display:flex;align-items:flex-start;gap:14px;margin-bottom:18px}
.d-back{display:none;flex-shrink:0;width:38px;height:38px;border-radius:50%;border:1px solid var(--line2);background:var(--panel);font-size:17px;line-height:1}
.d-title{min-width:0;flex:1}
.d-title h2{margin:0;font-size:25px;font-weight:600;letter-spacing:-.025em;line-height:1.15;overflow-wrap:anywhere}
.d-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;font-size:12.5px;color:var(--soft)}
.d-meta .pill{font-size:10px}
.badge{font-family:var(--mono);font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;padding:3px 8px;border-radius:999px}
.badge.unread{background:rgba(214,242,75,.14);color:var(--lime);border:1px solid rgba(214,242,75,.35)}
.badge.read{background:var(--panel2);color:var(--soft);border:1px solid var(--line2)}
.d-actions{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:22px;padding-bottom:20px;border-bottom:1px solid var(--line)}
.d-msg{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:22px 24px;font-size:15.5px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;color:#e6e8e2}
.d-foot{margin-top:18px;display:grid;gap:8px;font-size:12.5px;color:var(--mute)}
.d-foot b{color:var(--soft);font-weight:500}
.d-foot code{font-family:var(--mono);font-size:11.5px}

.toast{position:fixed;left:50%;bottom:22px;transform:translate(-50%,20px);background:var(--ink);color:#0b0c0e;font-size:13px;font-weight:600;padding:10px 16px;border-radius:999px;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;z-index:50;box-shadow:0 12px 30px rgba(0,0,0,.45)}
.toast.show{opacity:1;transform:translate(-50%,0)}

@media (max-width:920px){
  .top{padding:12px 14px;gap:10px;flex-wrap:wrap}
  .top .where,.top .sep{display:none}
  .top-stats{order:3;width:100%;margin-left:0}
  .top-actions{margin-left:auto}
  .main{grid-template-columns:1fr}
  .side{border-right:0}
  .detail{display:none}
  .main.has-detail .side{display:none}
  .main.has-detail .detail{display:flex;height:100%}
  .d-back{display:inline-flex;align-items:center;justify-content:center}
  .detail-body{padding:18px 16px 30px}
  .d-title h2{font-size:22px}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
</head>
<body>

<section class="login" id="login">
  <form class="login-card" id="loginForm" autocomplete="on" novalidate>
    <div class="brand"><span>rakit</span><i></i></div>
    <h1>Inbox brief</h1>
    <p>Masuk dengan akun admin untuk melihat brief yang dikirim dari situs.</p>
    <label for="userInput">Username</label>
    <input id="userInput" name="username" type="text" placeholder="Username" autocomplete="username" autocapitalize="none" spellcheck="false" required>
    <label for="passInput">Password</label>
    <input id="passInput" name="password" type="password" placeholder="Password" autocomplete="current-password" required>
    <p class="err" id="loginErr" role="alert"></p>
    <button class="btn" type="submit" id="loginBtn">Masuk</button>
  </form>
</section>

<section class="shell" id="app" hidden>
  <header class="top">
    <a class="brand" href="/admin" title="Muat ulang inbox"><span>rakit</span><i></i></a>
    <span class="sep">/</span>
    <span class="where">Inbox brief</span>
    <div class="top-stats">
      <span class="stat hot">Belum dibaca <b id="statUnread">0</b></span>
      <span class="stat">Hari ini <b id="statToday">0</b></span>
      <span class="stat">Total <b id="statTotal">0</b></span>
    </div>
    <div class="top-actions">
      <button class="btn btn-ghost btn-sm" type="button" id="refreshBtn" title="Muat ulang">↻ Muat ulang</button>
      <button class="btn btn-ghost btn-sm" type="button" id="logoutBtn">Keluar</button>
    </div>
  </header>

  <div class="main" id="main">
    <aside class="side">
      <div class="side-tools">
        <div class="search"><input id="searchInput" type="search" placeholder="Cari nama, subjek, pesan, atau kontak…" aria-label="Cari pesan"></div>
        <div class="tabs" id="tabs" role="tablist">
          <button class="tab on" type="button" data-status="all" role="tab" aria-selected="true">Semua <em id="cAll">0</em></button>
          <button class="tab" type="button" data-status="unread" role="tab" aria-selected="false">Belum dibaca <em id="cUnread">0</em></button>
          <button class="tab" type="button" data-status="read" role="tab" aria-selected="false">Sudah dibaca <em id="cRead">0</em></button>
        </div>
        <div class="bulk" id="bulkBar">
          <label class="pick-all"><input type="checkbox" id="pickAll"> Pilih semua</label>
          <span class="bulk-count" id="bulkCount">Pilih untuk menghapus massal</span>
          <button class="btn btn-sm btn-danger" type="button" id="bulkDeleteBtn" disabled>Hapus terpilih</button>
        </div>
      </div>
      <div class="list" id="list"></div>
      <div style="padding:10px 14px;border-top:1px solid var(--line);text-align:center">
        <button class="btn btn-ghost btn-sm" type="button" id="loadMore" hidden>Muat lebih banyak</button>
        <span id="listInfo" style="font-family:var(--mono);font-size:10.5px;color:var(--mute);letter-spacing:.06em"></span>
      </div>
    </aside>

    <section class="detail" id="detail" aria-live="polite">
      <div class="detail-empty" id="detailEmpty">
        <div>
          <div class="big">✉</div>
          <p>Pilih salah satu brief di samping untuk membacanya.</p>
        </div>
      </div>
      <div class="detail-body" id="detailBody" hidden></div>
    </section>
  </div>
</section>

<div class="toast" id="toast" role="status"></div>

<script>
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  var STATE = { authed: false, status: 'all', q: '', items: [], counts: { total: 0, unread: 0, read: 0, today: 0 }, total: 0, hasMore: false, selected: null, open: null, openName: '', picked: {}, busy: false };
  var PAGE = 20;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  function timeAgo(iso) {
    var d = new Date(iso); var s = Math.max(1, Math.round((Date.now() - d.getTime()) / 1000));
    if (s < 60) return 'baru saja';
    var m = Math.round(s / 60); if (m < 60) return m + ' mnt lalu';
    var h = Math.round(m / 60); if (h < 24) return h + ' jam lalu';
    var days = Math.round(h / 24); if (days === 1) return 'kemarin'; if (days < 7) return days + ' hari lalu';
    return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(d);
  }

  function fullDate(iso) {
    var d = new Date(iso);
    var f = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(d);
    return f + ' WIB';
  }

  function api(path, opts) {
    opts = opts || {};
    var headers = {};
    if (opts.body) headers['content-type'] = 'application/json';
    return fetch(path, { method: opts.method || 'GET', headers: headers, credentials: 'same-origin', body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          if (res.status === 401) {
            var err = new Error((data && data.error) || 'Sesi berakhir.');
            err.unauthorized = true;
            throw err;
          }
          if (!res.ok || !data || data.ok === false) throw new Error((data && data.error) || 'Permintaan gagal (' + res.status + ').');
          return data;
        });
      });
  }

  function fail(err) {
    if (err && err.unauthorized) { showLogin('Sesi berakhir. Silakan masuk lagi.'); return; }
    toast(err && err.message ? err.message : 'Terjadi kesalahan.');
  }

  /* ---------- auth (sesi cookie HttpOnly dari /api/login) ---------- */
  function resetFilters() {
    STATE.status = 'all'; STATE.q = '';
    var s = $('#searchInput'); if (s) s.value = '';
    $$('#tabs .tab').forEach(function (t) {
      var on = t.dataset.status === 'all';
      t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function showApp() {
    STATE.authed = true;
    $('#login').hidden = true; $('#app').hidden = false;
  }

  function showLogin(msg) {
    STATE.authed = false;
    STATE.items = []; STATE.selected = null; STATE.open = null; STATE.hasMore = false; STATE.total = 0; STATE.picked = {};
    STATE.counts = { total: 0, unread: 0, read: 0, today: 0 };
    resetFilters();
    $('#app').hidden = true; $('#login').hidden = false;
    $('#userInput').value = ''; $('#passInput').value = '';
    $('#loginErr').textContent = msg || '';
    document.title = 'Inbox Brief — rakit';
    $('#main').classList.remove('has-detail');
    renderDetail();
    setTimeout(function () { var u = $('#userInput'); if (u && !$('#login').hidden) u.focus(); }, 30);
  }

  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var username = $('#userInput').value.trim();
    var password = $('#passInput').value;
    if (!username || !password) { $('#loginErr').textContent = 'Username dan password wajib diisi.'; return; }
    var btn = $('#loginBtn'); btn.disabled = true; btn.textContent = 'Memeriksa…'; $('#loginErr').textContent = '';
    fetch('/api/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: username, password: password })
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        if (!res.ok || !data || data.ok !== true) throw new Error((data && data.error) || 'Gagal masuk (' + res.status + ').');
        $('#passInput').value = '';
        showApp();
        loadList(true);
      });
    }).catch(function (err) {
      var msg = err && err.message ? err.message : 'Gagal masuk.';
      if (err && err.name === 'TypeError') msg = 'Tidak bisa terhubung ke server. Coba lagi.';
      $('#loginErr').textContent = msg;
      $('#passInput').value = '';
      $('#passInput').focus();
    }).then(function () { btn.disabled = false; btn.textContent = 'Masuk'; });
  });

  $('#logoutBtn').addEventListener('click', function () {
    fetch('/api/logout', { method: 'POST', credentials: 'same-origin' }).catch(function () {}).then(function () { showLogin(''); });
  });
  $('#refreshBtn').addEventListener('click', function () { loadList(true).then(function () { if (STATE.selected) openItem(STATE.selected, true); toast('Inbox diperbarui'); }); });

  /* ---------- list ---------- */
  function loadList(reset) {
    if (reset) { STATE.items = []; }
    var offset = reset ? 0 : STATE.items.length;
    var qs = '?limit=' + PAGE + '&offset=' + offset + '&status=' + encodeURIComponent(STATE.status) + (STATE.q ? '&q=' + encodeURIComponent(STATE.q) : '');
    return api('/api/inbox' + qs).then(function (data) {
      STATE.items = reset ? data.items : STATE.items.concat(data.items);
      STATE.total = data.total; STATE.counts = data.counts; STATE.hasMore = STATE.items.length < data.total;
      // buang pilihan yang sudah tidak ada di daftar (mis. terhapus / keluar dari filter)
      var present = {};
      STATE.items.forEach(function (it) { present[it.id] = true; });
      Object.keys(STATE.picked).forEach(function (k) { if (!present[k]) delete STATE.picked[k]; });
      renderStats(); renderList();
    }).catch(fail);
  }

  function renderStats() {
    var c = STATE.counts;
    $('#statUnread').textContent = c.unread; $('#statToday').textContent = c.today; $('#statTotal').textContent = c.total;
    $('#cAll').textContent = c.total; $('#cUnread').textContent = c.unread; $('#cRead').textContent = c.read;
    document.title = (c.unread ? '(' + c.unread + ') ' : '') + 'Inbox Brief — rakit';
  }

  function pickedIds() {
    return Object.keys(STATE.picked).filter(function (k) { return STATE.picked[k]; }).map(Number);
  }

  function updateBulk() {
    var ids = pickedIds();
    var loaded = STATE.items.length;
    var pickedLoaded = STATE.items.filter(function (it) { return !!STATE.picked[it.id]; }).length;
    $('#bulkCount').textContent = ids.length ? ids.length + ' dipilih' : 'Pilih untuk menghapus massal';
    var del = $('#bulkDeleteBtn');
    del.disabled = ids.length === 0 || STATE.busy;
    del.textContent = ids.length ? 'Hapus terpilih (' + ids.length + ')' : 'Hapus terpilih';
    var all = $('#pickAll');
    all.disabled = loaded === 0 || STATE.busy;
    all.checked = loaded > 0 && pickedLoaded === loaded;
    all.indeterminate = pickedLoaded > 0 && pickedLoaded < loaded;
  }

  function renderList() {
    var list = $('#list');
    if (!STATE.items.length) {
      list.innerHTML = '<div class="list-empty">' + (STATE.q ? 'Tidak ada brief yang cocok dengan pencarian.' : STATE.status === 'unread' ? 'Semua brief sudah dibaca. 🎉' : STATE.status === 'read' ? 'Belum ada brief yang dibaca.' : 'Belum ada brief masuk.') + '</div>';
    } else {
      list.innerHTML = STATE.items.map(function (it) {
        var unread = it.status === 'unread';
        var picked = !!STATE.picked[it.id];
        return '<div class="item ' + (unread ? 'unread ' : '') + (STATE.selected === it.id ? 'on ' : '') + (picked ? 'picked' : '') + '" role="button" tabindex="0" data-id="' + it.id + '">' +
          '<span class="dot" aria-hidden="true"></span>' +
          '<span style="min-width:0">' +
            '<span class="item-top"><span class="item-name">' + esc(it.name) + '</span></span>' +
            '<span class="item-sub"><span class="pill">' + esc(it.project_type) + '</span><span class="item-time" style="margin-left:auto">' + esc(timeAgo(it.created_at)) + '</span></span>' +
            '<span class="item-preview">' + esc((it.subject ? it.subject + ' — ' : '') + it.message) + '</span>' +
          '</span>' +
          '<input class="pick" type="checkbox" data-id="' + it.id + '" aria-label="Pilih ' + esc(it.name) + '"' + (picked ? ' checked' : '') + '>' +
        '</div>';
      }).join('');
    }
    $('#loadMore').hidden = !STATE.hasMore;
    $('#listInfo').textContent = STATE.items.length ? 'Menampilkan ' + STATE.items.length + ' dari ' + STATE.total : '';
    updateBulk();
  }

  $('#list').addEventListener('click', function (e) {
    if (e.target.closest('.pick')) return;
    var btn = e.target.closest('.item'); if (!btn) return;
    openItem(Number(btn.dataset.id));
  });

  $('#list').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target.closest('.pick')) return;
    var btn = e.target.closest('.item'); if (!btn) return;
    e.preventDefault();
    openItem(Number(btn.dataset.id));
  });

  $('#list').addEventListener('change', function (e) {
    var pick = e.target.closest('.pick'); if (!pick) return;
    var id = Number(pick.dataset.id);
    if (pick.checked) STATE.picked[id] = true; else delete STATE.picked[id];
    var item = pick.closest('.item');
    if (item) item.classList.toggle('picked', pick.checked);
    updateBulk();
  });

  $('#pickAll').addEventListener('change', function (e) {
    var on = e.target.checked;
    STATE.items.forEach(function (it) { if (on) STATE.picked[it.id] = true; else delete STATE.picked[it.id]; });
    renderList();
  });

  $('#bulkDeleteBtn').addEventListener('click', function () { removePicked(); });

  $('#loadMore').addEventListener('click', function () { loadList(false); });

  $('#tabs').addEventListener('click', function (e) {
    var tab = e.target.closest('.tab'); if (!tab) return;
    STATE.status = tab.dataset.status;
    STATE.picked = {};
    $$('#tabs .tab').forEach(function (t) { var on = t === tab; t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
    loadList(true);
  });

  var searchTimer;
  $('#searchInput').addEventListener('input', function (e) {
    clearTimeout(searchTimer);
    var v = e.target.value.trim();
    searchTimer = setTimeout(function () { STATE.q = v; STATE.picked = {}; loadList(true); }, 280);
  });

  /* ---------- detail ---------- */
  function contactLinks(c) {
    if (!c) return '';
    var out = [];
    var digits = c.replace(/[^0-9]/g, '');
    if (digits.length >= 9 && digits.length <= 15 && !/@/.test(c)) {
      if (digits.charAt(0) === '0') digits = '62' + digits.slice(1);
      var wa = 'https://wa.me/' + digits + '?text=' + encodeURIComponent('Halo, terima kasih sudah mengirim brief lewat situs rakit. Saya ingin menindaklanjuti kebutuhan Anda.');
      out.push('<a class="btn btn-sm" href="' + wa + '" target="_blank" rel="noopener">Balas via WhatsApp ↗</a>');
    }
    if (/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(c)) {
      var mail = 'mailto:' + c + '?subject=' + encodeURIComponent('Balasan brief proyek rakit') + '&body=' + encodeURIComponent('Halo ' + (STATE.openName || '') + ',\\n\\nTerima kasih sudah mengirim brief. ');
      out.push('<a class="btn btn-sm btn-ghost" href="' + mail + '">Balas via email ↗</a>');
    }
    return out.join('');
  }

  function renderDetail() {
    var item = STATE.open;
    var main = $('#main');
    if (!item) {
      main.classList.remove('has-detail');
      $('#detailBody').hidden = true; $('#detailEmpty').hidden = false;
      $('#detailBody').innerHTML = '';
      return;
    }
    main.classList.add('has-detail');
    $('#detailEmpty').hidden = true; $('#detailBody').hidden = false;
    var unread = item.status === 'unread';
    var reply = contactLinks(item.contact);
    $('#detailBody').innerHTML =
      '<div class="d-head">' +
        '<button class="d-back" type="button" id="dBack" aria-label="Kembali ke daftar">←</button>' +
        '<div class="d-title">' +
          '<h2>' + esc(item.name) + '</h2>' +
          '<div class="d-meta">' +
            '<span class="badge ' + (unread ? 'unread' : 'read') + '">' + (unread ? 'Belum dibaca' : 'Sudah dibaca') + '</span>' +
            '<span class="pill">' + esc(item.project_type) + '</span>' +
            '<span>' + esc(fullDate(item.created_at)) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="d-actions">' +
        (item.contact && reply ? reply : '') +
        (item.contact ? '<button class="btn btn-sm btn-ghost" type="button" id="copyContact" data-c="' + esc(item.contact) + '">Salin kontak</button>' : '') +
        '<button class="btn btn-sm btn-ghost" type="button" id="toggleRead">' + (unread ? 'Tandai sudah dibaca' : 'Tandai belum dibaca') + '</button>' +
        '<button class="btn btn-sm btn-danger" type="button" id="deleteBtn">Hapus</button>' +
      '</div>' +
      '<div class="d-msg">' + esc(item.message) + '</div>' +
      '<div class="d-foot">' +
        (item.subject ? '<div><b>Subjek:</b> ' + esc(item.subject) + '</div>' : '') +
        (item.contact ? '<div><b>Kontak:</b> ' + esc(item.contact) + '</div>' : '<div><b>Kontak:</b> tidak dicantumkan</div>') +
        '<div><b>Diterima:</b> ' + esc(fullDate(item.created_at)) + (item.read_at ? ' · <b>Dibaca:</b> ' + esc(fullDate(item.read_at)) : '') + '</div>' +
        (item.source ? '<div><b>Sumber:</b> ' + esc(item.source) + '</div>' : '') +
        '<div><code>#' + item.id + '</code></div>' +
      '</div>';

    var back = $('#dBack'); if (back) back.addEventListener('click', function () { STATE.selected = null; STATE.open = null; renderList(); renderDetail(); });
    var copyBtn = $('#copyContact');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      navigator.clipboard.writeText(copyBtn.dataset.c).then(function () { toast('Kontak disalin'); }, function () { toast('Gagal menyalin'); });
    });
    $('#toggleRead').addEventListener('click', function () { setStatus(item.id, item.status === 'unread' ? 'read' : 'unread'); });
    $('#deleteBtn').addEventListener('click', function () { removeItem(item.id); });
  }

  function openItem(id, silent) {
    STATE.selected = id;
    renderList();
    return api('/api/inbox/' + id).then(function (data) {
      STATE.open = data.item; STATE.openName = data.item.name;
      // buka pesan unread → otomatis tandai sudah dibaca
      if (data.item.status === 'unread') return setStatus(id, 'read', true);
      renderDetail();
    }).catch(fail);
  }

  function setStatus(id, status, silent) {
    return api('/api/inbox/' + id, { method: 'PATCH', body: { status: status } }).then(function (data) {
      var it = STATE.items.filter(function (x) { return x.id === id; })[0];
      if (it) it.status = data.item.status;
      if (STATE.open && STATE.open.id === id) STATE.open = data.item;
      if (!silent) toast(status === 'read' ? 'Ditandai sudah dibaca' : 'Ditandai belum dibaca');
      renderDetail();
      // muat ulang daftar supaya filter & hitungan konsisten
      return loadList(true).then(function () { if (STATE.open && STATE.selected) renderDetail(); });
    }).catch(fail);
  }

  function removeItem(id) {
    if (!confirm('Hapus brief ini? Tindakan ini tidak bisa dibatalkan.')) return;
    api('/api/inbox/' + id, { method: 'DELETE' }).then(function () {
      STATE.selected = null; STATE.open = null; delete STATE.picked[id];
      toast('Brief dihapus');
      renderDetail();
      loadList(true);
    }).catch(fail);
  }

  function removePicked() {
    var ids = pickedIds();
    if (!ids.length || STATE.busy) return;
    if (!confirm('Hapus ' + ids.length + ' brief terpilih? Tindakan ini tidak bisa dibatalkan.')) return;
    STATE.busy = true;
    updateBulk();
    var chunks = [];
    for (var i = 0; i < ids.length; i += 100) chunks.push(ids.slice(i, i + 100));
    var deleted = 0;
    var chain = Promise.resolve();
    chunks.forEach(function (chunk) {
      chain = chain.then(function () {
        return api('/api/inbox', { method: 'DELETE', body: { ids: chunk } }).then(function (data) {
          deleted += Number(data.deleted || 0);
        });
      });
    });
    chain.then(function () {
      if (STATE.selected && ids.indexOf(STATE.selected) >= 0) { STATE.selected = null; STATE.open = null; }
      STATE.picked = {};
      toast(deleted + ' brief dihapus');
      renderDetail();
      return loadList(true);
    }).catch(function (err) {
      STATE.picked = {};
      loadList(true);
      fail(err);
    }).then(function () {
      STATE.busy = false;
      updateBulk();
      if (STATE.items.length) renderList();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && STATE.open) { STATE.selected = null; STATE.open = null; renderList(); renderDetail(); }
  });

  /* ---------- restore session (cookie HttpOnly) ---------- */
  fetch('/api/session', { credentials: 'same-origin' })
    .then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        return res.ok && data && data.ok === true;
      });
    })
    .catch(function () { return false; })
    .then(function (ok) {
      if (ok) { showApp(); loadList(true); }
      else { showLogin(''); }
    });
})();
</script>
</body>
</html>`;

export default ADMIN_HTML;
