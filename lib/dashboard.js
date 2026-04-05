'use strict';

// Full dashboard HTML for the browser UI
module.exports = /* html */`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>expo-net-inspect</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600;700&family=Syne:wght@400;700;800&display=swap" rel="stylesheet" />
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg:        #0b0c0f;
    --bg2:       #111318;
    --bg3:       #181b22;
    --border:    #1e2330;
    --border2:   #2a3040;
    --text:      #c8d0dc;
    --dim:       #4a5568;
    --mid:       #7a8fa8;
    --accent:    #00e5b0;
    --accent-bg: #00e5b012;
    --green:     #22c55e;
    --yellow:    #f59e0b;
    --red:       #ef4444;
    --blue:      #38bdf8;
    --purple:    #a78bfa;
    --orange:    #fb923c;
  }

  html, body { height: 100%; overflow: hidden; background: var(--bg); }

  body {
    color: var(--text);
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px;
    line-height: 1.5;
    display: flex;
    flex-direction: column;
  }

  /* ── Header ─────────────────────────────────────────────────────────── */
  header {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 14px;
    height: 46px;
    border-bottom: 1px solid var(--border);
    background: var(--bg2);
    flex-shrink: 0;
  }

  .logo {
    font-family: 'Syne', sans-serif;
    font-weight: 800;
    font-size: 13px;
    color: var(--accent);
    letter-spacing: -0.5px;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .logo em { color: var(--dim); font-style: normal; font-weight: 400; }

  .conn-indicator {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 3px 8px;
    border-radius: 20px;
    background: var(--bg3);
    border: 1px solid var(--border2);
    flex-shrink: 0;
  }
  .conn-dot {
    width: 6px; height: 6px; border-radius: 50%;
    background: var(--dim);
    transition: background 0.3s, box-shadow 0.3s;
  }
  .conn-dot.on  { background: var(--accent); box-shadow: 0 0 6px var(--accent); animation: blink 2.5s ease-in-out infinite; }
  .conn-dot.err { background: var(--red); }
  @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.35} }
  .conn-label { font-size: 10px; color: var(--mid); white-space: nowrap; }

  .spacer { flex: 1; min-width: 0; }

  /* Method pills */
  .method-pills { display: flex; gap: 3px; flex-shrink: 0; }
  .pill {
    padding: 3px 8px;
    border-radius: 3px;
    border: 1px solid var(--border2);
    font-family: inherit;
    font-size: 10px;
    font-weight: 700;
    color: var(--dim);
    cursor: pointer;
    background: transparent;
    letter-spacing: 0.3px;
    transition: all 0.12s;
  }
  .pill:hover { color: var(--text); border-color: var(--mid); }
  .pill.active { color: var(--accent); border-color: var(--accent); background: var(--accent-bg); }

  /* Search */
  .search-box {
    display: flex; align-items: center; gap: 6px;
    background: var(--bg3);
    border: 1px solid var(--border2);
    border-radius: 4px;
    padding: 4px 10px;
    width: 200px;
    flex-shrink: 0;
  }
  .search-box svg { color: var(--dim); flex-shrink: 0; }
  .search-box input {
    background: transparent; border: none; outline: none;
    color: var(--text); font-family: inherit; font-size: 11px; width: 100%;
  }
  .search-box input::placeholder { color: var(--dim); }

  /* Buttons */
  .hdr-btn {
    padding: 4px 10px; border-radius: 4px;
    border: 1px solid var(--border2);
    background: transparent; color: var(--mid);
    font-family: inherit; font-size: 11px; cursor: pointer;
    transition: all 0.12s; flex-shrink: 0; white-space: nowrap;
  }
  .hdr-btn:hover { color: var(--text); border-color: var(--mid); }
  .hdr-btn.danger:hover { color: var(--red); border-color: var(--red); }

  /* ── Stats bar ───────────────────────────────────────────────────────── */
  .stats-bar {
    display: flex; align-items: center; gap: 16px;
    padding: 4px 14px;
    border-bottom: 1px solid var(--border);
    background: var(--bg);
    font-size: 10px;
    color: var(--dim);
    flex-shrink: 0;
  }
  .stat { display: flex; align-items: center; gap: 4px; }
  .stat b { font-weight: 700; }
  .stat.s2 b { color: var(--green); }
  .stat.s3 b { color: var(--blue); }
  .stat.s4 b { color: var(--orange); }
  .stat.s5 b { color: var(--red); }
  .stat.se b { color: var(--red); }

  /* ── Layout ──────────────────────────────────────────────────────────── */
  .workspace { display: flex; flex: 1; overflow: hidden; }

  /* ── Request list ────────────────────────────────────────────────────── */
  .req-list {
    width: 400px; flex-shrink: 0;
    border-right: 1px solid var(--border);
    display: flex; flex-direction: column;
    overflow: hidden;
  }

  .list-head {
    display: grid;
    grid-template-columns: 54px 1fr 48px 66px;
    padding: 5px 12px;
    border-bottom: 1px solid var(--border);
    background: var(--bg2);
    font-size: 9px; font-weight: 700;
    text-transform: uppercase; letter-spacing: 0.8px;
    color: var(--dim);
    flex-shrink: 0;
  }
  .list-head span:last-child { text-align: right; }

  .list-scroll { overflow-y: auto; flex: 1; }
  .list-scroll::-webkit-scrollbar { width: 3px; }
  .list-scroll::-webkit-scrollbar-thumb { background: var(--border2); border-radius: 2px; }

  /* ── Row ─────────────────────────────────────────────────────────────── */
  .row {
    display: grid;
    grid-template-columns: 54px 1fr 48px 66px;
    align-items: center;
    padding: 7px 12px;
    border-bottom: 1px solid var(--border);
    cursor: pointer;
    gap: 4px;
    min-height: 42px;
    transition: background 0.08s;
    animation: rowIn 0.2s ease;
  }
  @keyframes rowIn { from { opacity: 0; transform: translateX(-4px); } to { opacity: 1; } }
  .row:hover { background: var(--bg3); }
  .row.active { background: #0a1e32; border-left: 2px solid var(--accent); padding-left: 10px; }
  .row.pending { opacity: 0.6; }

  .row-method { font-size: 10px; font-weight: 700; letter-spacing: 0.3px; }
  .GET    { color: #22c55e; }
  .POST   { color: #38bdf8; }
  .PUT    { color: #f59e0b; }
  .PATCH  { color: #a78bfa; }
  .DELETE { color: #ef4444; }
  .OTHER  { color: var(--mid); }

  .row-url { font-size: 11px; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .row-url .host { color: var(--dim); }

  .badge {
    font-size: 10px; font-weight: 700;
    border-radius: 3px; padding: 2px 4px;
    text-align: center; white-space: nowrap;
  }
  .b1 { color: var(--mid);    background: #1a2030; }
  .b2 { color: var(--green);  background: #041a0e; }
  .b3 { color: var(--blue);   background: #04162a; }
  .b4 { color: var(--orange); background: #1a0e00; }
  .b5 { color: var(--red);    background: #200505; }
  .be { color: var(--red);    background: #200505; }
  .bp { color: var(--dim);    background: var(--bg3); }

  .row-dur { font-size: 10px; text-align: right; }
  .fast   { color: var(--green); }
  .medium { color: var(--yellow); }
  .slow   { color: var(--red); }

  /* ── Empty ───────────────────────────────────────────────────────────── */
  .empty {
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    height: 100%; gap: 14px;
    color: var(--dim); text-align: center; padding: 40px;
  }
  .empty svg { opacity: 0.25; }
  .empty p { font-size: 11px; line-height: 1.8; }
  .empty code { color: var(--accent); font-size: 10px; background: var(--bg3); padding: 2px 6px; border-radius: 3px; }

  /* ── Detail ──────────────────────────────────────────────────────────── */
  .detail { flex: 1; display: flex; flex-direction: column; overflow: hidden; }

  .no-sel {
    display: flex; align-items: center; justify-content: center;
    flex: 1; color: var(--dim); font-size: 11px; flex-direction: column; gap: 10px;
  }
  .no-sel svg { opacity: 0.15; }

  .detail-inner { display: flex; flex-direction: column; flex: 1; overflow: hidden; }

  /* Summary */
  .d-summary {
    padding: 12px 18px;
    border-bottom: 1px solid var(--border);
    background: var(--bg2);
    flex-shrink: 0;
  }
  .d-url { font-size: 12px; word-break: break-all; color: var(--text); margin-bottom: 8px; }
  .d-url .host { color: var(--mid); }
  .d-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .chip {
    padding: 3px 8px; border-radius: 3px; font-size: 11px; font-weight: 600;
    border: 1px solid var(--border2); color: var(--mid); background: var(--bg3);
  }

  /* Timing bar */
  .d-timing {
    padding: 8px 18px;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }
  .timing-labels { display: flex; justify-content: space-between; font-size: 10px; color: var(--dim); margin-bottom: 4px; }
  .timing-track { height: 3px; background: var(--border2); border-radius: 2px; overflow: hidden; }
  .timing-fill  { height: 100%; border-radius: 2px; transition: width 0.5s ease; }

  /* Tabs */
  .tabs { display: flex; border-bottom: 1px solid var(--border); background: var(--bg2); flex-shrink: 0; }
  .tab {
    padding: 9px 14px; font-size: 11px; font-weight: 500;
    color: var(--dim); cursor: pointer;
    border-bottom: 2px solid transparent;
    transition: all 0.12s; white-space: nowrap;
  }
  .tab:hover { color: var(--text); }
  .tab.active { color: var(--accent); border-bottom-color: var(--accent); }

  /* Tab body */
  .tab-body { flex: 1; overflow-y: auto; padding: 16px 18px; }
  .tab-body::-webkit-scrollbar { width: 3px; }
  .tab-body::-webkit-scrollbar-thumb { background: var(--border2); border-radius: 2px; }

  .section-label {
    font-size: 9px; font-weight: 700; letter-spacing: 0.8px;
    text-transform: uppercase; color: var(--dim);
    margin-bottom: 8px; padding-bottom: 5px;
    border-bottom: 1px solid var(--border);
  }

  .kv { width: 100%; border-collapse: collapse; }
  .kv tr { border-bottom: 1px solid var(--border); }
  .kv tr:last-child { border-bottom: none; }
  .kv td { padding: 5px 0; vertical-align: top; font-size: 11px; }
  .kv td:first-child { color: var(--dim); width: 190px; padding-right: 10px; white-space: nowrap; }
  .kv td:last-child  { color: var(--text); word-break: break-all; }

  .json-box {
    background: var(--bg2);
    border: 1px solid var(--border);
    border-radius: 4px;
    padding: 12px;
    font-size: 11px; line-height: 1.7;
    white-space: pre-wrap; word-break: break-all;
    overflow-x: auto;
  }
  .jk { color: var(--blue); }
  .js { color: var(--green); }
  .jn { color: var(--purple); }
  .jb { color: var(--orange); }
  .jz { color: var(--dim); }

  .none { color: var(--dim); font-style: italic; font-size: 11px; padding: 6px 0; }
  .err-box { background: #1a0505; border: 1px solid #5a0e0e; border-radius: 4px; padding: 10px 12px; color: var(--red); font-size: 11px; }
</style>
</head>
<body>

<header>
  <div class="logo">expo<em>/</em>net-inspect</div>

  <div class="conn-indicator">
    <div class="conn-dot" id="dot"></div>
    <span class="conn-label" id="conn-label">Waiting…</span>
  </div>

  <div class="spacer"></div>

  <div class="method-pills" id="method-pills">
    <button class="pill active" data-m="ALL">ALL</button>
    <button class="pill" data-m="GET">GET</button>
    <button class="pill" data-m="POST">POST</button>
    <button class="pill" data-m="PUT">PUT</button>
    <button class="pill" data-m="PATCH">PATCH</button>
    <button class="pill" data-m="DELETE">DEL</button>
  </div>

  <div class="search-box">
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
    <input id="search" type="text" placeholder="Filter URL…" />
  </div>

  <button class="hdr-btn danger" id="clear-btn">Clear</button>
</header>

<div class="stats-bar">
  <span class="stat">Total <b id="ct">0</b></span>
  <span class="stat s2">2xx <b id="c2">0</b></span>
  <span class="stat s3">3xx <b id="c3">0</b></span>
  <span class="stat s4">4xx <b id="c4">0</b></span>
  <span class="stat s5">5xx <b id="c5">0</b></span>
  <span class="stat se">Err <b id="ce">0</b></span>
  <span class="stat" style="margin-left:auto;color:var(--dim)" id="app-status">No app connected</span>
</div>

<div class="workspace">

  <div class="req-list">
    <div class="list-head">
      <span>Method</span><span>URL</span><span>Status</span><span style="text-align:right">Time</span>
    </div>
    <div class="list-scroll" id="list-scroll">
      <div class="empty" id="empty">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.41 2 2 0 0 1 3.6 1h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 8.78a16 16 0 0 0 6 6l.85-.93a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 21.48 16z"/>
        </svg>
        <p>No requests yet.<br/>
          Make sure the server is running and<br/>
          <code>import 'expo-net-inspect/interceptor'</code><br/>
          is at the top of your <code>App.js</code>.</p>
      </div>
    </div>
  </div>

  <div class="detail" id="detail">
    <div class="no-sel" id="no-sel">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
      <span>Select a request to inspect</span>
    </div>
    <div class="detail-inner" id="detail-inner" style="display:none">
      <div class="d-summary" id="d-summary"></div>
      <div class="d-timing" id="d-timing">
        <div class="timing-labels"><span>Response time</span><span id="t-val"></span></div>
        <div class="timing-track"><div class="timing-fill" id="t-fill"></div></div>
      </div>
      <div class="tabs" id="tabs">
        <div class="tab active" data-tab="overview">Overview</div>
        <div class="tab" data-tab="req-h">Req Headers</div>
        <div class="tab" data-tab="req-b">Req Body</div>
        <div class="tab" data-tab="res-h">Res Headers</div>
        <div class="tab" data-tab="res-b">Res Body</div>
      </div>
      <div class="tab-body" id="tab-body"></div>
    </div>
  </div>

</div>

<script>
// ── State ────────────────────────────────────────────────────────────────────
const reqs = new Map();
let sel = null, method = 'ALL', query = '', tab = 'overview';
let cnt = { t:0, '2':0, '3':0, '4':0, '5':0, e:0 };
let maxDur = 1000, appCount = 0;

// ── WebSocket ─────────────────────────────────────────────────────────────────
const dot = document.getElementById('dot');
const lbl = document.getElementById('conn-label');

function connect() {
  const ws = new WebSocket(\`ws://\${location.host}?type=dashboard\`);
  ws.onopen  = () => { dot.className = 'conn-dot on'; lbl.textContent = 'Dashboard connected'; };
  ws.onclose = () => { dot.className = 'conn-dot err'; lbl.textContent = 'Reconnecting…'; setTimeout(connect, 2000); };
  ws.onmessage = ({ data }) => { try { handle(JSON.parse(data)); } catch {} };
}
connect();

// ── Handle messages ───────────────────────────────────────────────────────────
function handle(msg) {
  if (msg.type === 'request') {
    reqs.set(msg.id, { req: msg, res: null, err: null });
    cnt.t++;
    updateStats();
    appendRow(msg.id);
  } else if (msg.type === 'response') {
    const e = reqs.get(msg.id);
    if (!e) return;
    e.res = msg;
    const s = String(msg.status)[0];
    if (cnt[s] !== undefined) cnt[s]++;
    if (msg.duration > maxDur) maxDur = msg.duration;
    updateStats();
    refreshRow(msg.id);
    if (sel === msg.id) renderDetail();
  } else if (msg.type === 'error') {
    const e = reqs.get(msg.id);
    if (!e) return;
    e.err = msg;
    cnt.e++;
    updateStats();
    refreshRow(msg.id);
    if (sel === msg.id) renderDetail();
  } else if (msg.type === '__meta') {
    // internal: app connection count
    appCount = msg.appCount || 0;
    document.getElementById('app-status').textContent =
      appCount ? \`\${appCount} device\${appCount>1?'s':''} connected\` : 'No app connected';
  }
}

// ── Stats ─────────────────────────────────────────────────────────────────────
function updateStats() {
  document.getElementById('ct').textContent = cnt.t;
  document.getElementById('c2').textContent = cnt['2'];
  document.getElementById('c3').textContent = cnt['3'];
  document.getElementById('c4').textContent = cnt['4'];
  document.getElementById('c5').textContent = cnt['5'];
  document.getElementById('ce').textContent = cnt.e;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function mc(m) { return ['GET','POST','PUT','PATCH','DELETE'].includes(m) ? m : 'OTHER'; }

function fmtUrl(url) {
  try {
    const u = new URL(url);
    return \`<span class="host">\${u.host}</span>\${u.pathname}\${u.search}\`;
  } catch { return url; }
}

function fmtDur(ms) {
  if (ms == null) return '—';
  return ms < 1000 ? ms+'ms' : (ms/1000).toFixed(2)+'s';
}

function durClass(ms) {
  if (!ms) return '';
  if (ms < 300) return 'fast'; if (ms < 1000) return 'medium'; return 'slow';
}

function badgeClass(entry) {
  if (entry.err) return 'be';
  if (!entry.res) return 'bp';
  const s = entry.res.status;
  if (s >= 500) return 'b5'; if (s >= 400) return 'b4';
  if (s >= 300) return 'b3'; if (s >= 200) return 'b2'; return 'b1';
}

function badgeText(entry) {
  if (entry.err) return '✗';
  if (!entry.res) return '…';
  return entry.res.status;
}

function visible(entry) {
  if (method !== 'ALL' && entry.req.method !== method) return false;
  if (query && !entry.req.url.toLowerCase().includes(query)) return false;
  return true;
}

// ── List ──────────────────────────────────────────────────────────────────────
function appendRow(id) {
  const entry = reqs.get(id);
  if (!visible(entry)) return;
  document.getElementById('empty').style.display = 'none';
  const el = makeRowEl(id, entry);
  document.getElementById('list-scroll').appendChild(el);
  // Auto-scroll if near bottom
  const sc = document.getElementById('list-scroll');
  if (sc.scrollHeight - sc.scrollTop < sc.clientHeight + 80) sc.scrollTop = sc.scrollHeight;
}

function makeRowEl(id, entry) {
  const dur = entry.res?.duration ?? entry.err?.duration;
  const el = document.createElement('div');
  el.className = \`row\${entry.res || entry.err ? '' : ' pending'}\${sel === id ? ' active' : ''}\`;
  el.dataset.id = id;
  el.innerHTML = rowHTML(entry, dur);
  el.addEventListener('click', () => selectRow(id));
  return el;
}

function rowHTML(entry, dur) {
  const m = entry.req.method;
  return \`
    <span class="row-method \${mc(m)}">\${m}</span>
    <span class="row-url" title="\${entry.req.url}">\${fmtUrl(entry.req.url)}</span>
    <span class="badge \${badgeClass(entry)}">\${badgeText(entry)}</span>
    <span class="row-dur \${durClass(dur)}">\${fmtDur(dur)}</span>
  \`;
}

function refreshRow(id) {
  const el = document.querySelector(\`.row[data-id="\${id}"]\`);
  if (!el) return;
  const entry = reqs.get(id);
  const dur = entry.res?.duration ?? entry.err?.duration;
  el.classList.remove('pending');
  el.innerHTML = rowHTML(entry, dur);
}

function selectRow(id) {
  sel = id;
  document.querySelectorAll('.row').forEach(el => el.classList.toggle('active', Number(el.dataset.id) === id));
  document.getElementById('no-sel').style.display = 'none';
  document.getElementById('detail-inner').style.display = 'flex';
  renderDetail();
}

// ── Detail ────────────────────────────────────────────────────────────────────
function renderDetail() {
  const entry = reqs.get(sel);
  if (!entry) return;
  const { req, res, err } = entry;
  const dur = res?.duration ?? err?.duration;

  // Summary
  const bClass = badgeClass(entry);
  const statusText = err ? '✗ Error' : res ? \`\${res.status} \${res.statusText}\` : '…';
  document.getElementById('d-summary').innerHTML = \`
    <div class="d-url">\${fmtUrl(req.url)}</div>
    <div class="d-meta">
      <span class="row-method \${mc(req.method)}" style="font-size:12px">\${req.method}</span>
      <span class="badge \${bClass}" style="font-size:11px;padding:3px 8px">\${statusText}</span>
      \${dur != null ? \`<span class="chip">⏱ \${fmtDur(dur)}</span>\` : ''}
    </div>
  \`;

  // Timing
  if (dur != null) {
    document.getElementById('d-timing').style.display = '';
    document.getElementById('t-val').textContent = fmtDur(dur);
    const pct = Math.min(100, (dur / Math.max(maxDur, dur)) * 100);
    const fill = document.getElementById('t-fill');
    fill.style.width = pct + '%';
    fill.style.background = dur < 300 ? 'var(--green)' : dur < 1000 ? 'var(--yellow)' : 'var(--red)';
  } else {
    document.getElementById('d-timing').style.display = 'none';
  }

  renderTab();
}

function renderTab() {
  const entry = reqs.get(sel);
  if (!entry) return;
  const { req, res, err } = entry;
  const body = document.getElementById('tab-body');

  switch (tab) {
    case 'overview':
      body.innerHTML = \`
        <div class="section-label">Request</div>
        <table class="kv">
          <tr><td>URL</td><td>\${req.url}</td></tr>
          <tr><td>Method</td><td>\${req.method}</td></tr>
          <tr><td>Time</td><td>\${new Date(req._ts).toLocaleTimeString([], {hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit',fractionalSecondDigits:3})}</td></tr>
        </table>
        \${res ? \`<br><div class="section-label">Response</div>
          <table class="kv">
            <tr><td>Status</td><td>\${res.status} \${res.statusText}</td></tr>
            <tr><td>Duration</td><td>\${fmtDur(res.duration)}</td></tr>
          </table>\` : ''}
        \${err ? \`<br><div class="err-box">⚠ \${err.error}</div>\` : ''}
      \`;
      break;
    case 'req-h':
      body.innerHTML = renderKV(req.headers);
      break;
    case 'req-b':
      body.innerHTML = req.body != null
        ? \`<div class="section-label">Request Body</div>\${renderBody(req.body)}\`
        : '<p class="none">No request body</p>';
      break;
    case 'res-h':
      body.innerHTML = res ? renderKV(res.headers) : err
        ? \`<div class="err-box">⚠ \${err.error}</div>\`
        : '<p class="none">Waiting for response…</p>';
      break;
    case 'res-b':
      body.innerHTML = res?.body != null
        ? \`<div class="section-label">Response Body</div>\${renderBody(res.body)}\`
        : err ? \`<div class="err-box">⚠ \${err.error}</div>\`
        : '<p class="none">No response body</p>';
      break;
  }
}

function renderKV(obj) {
  if (!obj || !Object.keys(obj).length) return '<p class="none">No headers</p>';
  return \`<table class="kv">\${Object.entries(obj).sort(([a],[b])=>a.localeCompare(b))
    .map(([k,v]) => \`<tr><td>\${esc(k)}</td><td>\${esc(String(v))}</td></tr>\`).join('')}</table>\`;
}

function renderBody(body) {
  if (body === null || body === undefined) return '<p class="none">Empty</p>';
  const str = typeof body === 'object' ? JSON.stringify(body, null, 2) : String(body);
  return \`<div class="json-box">\${highlight(esc(str))}</div>\`;
}

function esc(s) { return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

function highlight(s) {
  return s
    .replace(/"((?:\\\\.|[^"\\\\])*)"\s*:/g, m => \`<span class="jk">\${m.slice(0,-1)}</span>:\`)
    .replace(/:\s*"((?:\\\\.|[^"\\\\])*)"/g, m => \`: <span class="js">"\${m.slice(m.indexOf('"')+1)}</span>\`)
    .replace(/:\s*(-?\\d+\\.?\\d*)/g, m => \`: <span class="jn">\${m.trim()}</span>\`)
    .replace(/:\s*(true|false)/g, m => \`: <span class="jb">\${m.trim()}</span>\`)
    .replace(/:\s*null/g, ': <span class="jz">null</span>');
}

// ── Controls ──────────────────────────────────────────────────────────────────
document.getElementById('method-pills').addEventListener('click', e => {
  const btn = e.target.closest('.pill');
  if (!btn) return;
  method = btn.dataset.m;
  document.querySelectorAll('.pill').forEach(b => b.classList.toggle('active', b === btn));
  rebuildList();
});

document.getElementById('search').addEventListener('input', e => {
  query = e.target.value.toLowerCase();
  rebuildList();
});

document.getElementById('clear-btn').addEventListener('click', () => {
  reqs.clear();
  cnt = { t:0,'2':0,'3':0,'4':0,'5':0,e:0 };
  maxDur = 1000; sel = null;
  updateStats();
  document.querySelectorAll('.row').forEach(el => el.remove());
  document.getElementById('empty').style.display = 'flex';
  document.getElementById('no-sel').style.display = 'flex';
  document.getElementById('detail-inner').style.display = 'none';
});

document.getElementById('tabs').addEventListener('click', e => {
  const t = e.target.closest('.tab');
  if (!t) return;
  tab = t.dataset.tab;
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === t));
  renderTab();
});

function rebuildList() {
  document.querySelectorAll('.row').forEach(el => el.remove());
  const visible_entries = [...reqs.values()].filter(visible);
  document.getElementById('empty').style.display = visible_entries.length ? 'none' : 'flex';
  visible_entries.forEach(e => appendRow(e.req.id));
}
</script>
</body>
</html>`;
