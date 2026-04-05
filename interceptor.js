/**
 * expo-net-inspect — interceptor
 *
 * Usage (top of App.js, before anything else):
 *   import 'expo-net-inspect/interceptor';
 *
 * The CLI writes your server URL to .env.local automatically.
 * Restart your Expo dev server after running `npx expo-net-inspect`.
 *
 * Only activates in __DEV__ mode — zero overhead in production.
 */

// Guard: only run in development
if (typeof __DEV__ === 'undefined' || __DEV__) {
  const SERVER_URL =
    // Expo Router / SDK 49+ exposes EXPO_PUBLIC_* vars at runtime
    (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_NET_INSPECT_URL) ||
    null;

  if (!SERVER_URL) {
    console.warn(
      '[expo-net-inspect] No server URL found.\n' +
      '  Run `npx expo-net-inspect` in your project root,\n' +
      '  then restart your Expo dev server.'
    );
  } else {
    _install(SERVER_URL);
  }
}

// ─── Core installer ──────────────────────────────────────────────────────────

function _install(wsUrl) {
  let ws = null;
  let counter = 0;
  let pending = [];

  function connect() {
    try {
      ws = new WebSocket(wsUrl);
      ws.onopen  = () => {
        console.log('[expo-net-inspect] Connected ✓');
        pending.forEach(m => ws.send(m));
        pending = [];
      };
      ws.onerror = () => {};
      ws.onclose = () => setTimeout(connect, 3000);
    } catch (e) {
      setTimeout(connect, 3000);
    }
  }

  function send(payload) {
    const msg = JSON.stringify({ ...payload, _ts: Date.now() });
    if (ws && ws.readyState === /* OPEN */ 1) {
      ws.send(msg);
    } else if (pending.length < 300) {
      pending.push(msg);
    }
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  function hdrsToObj(h) {
    if (!h) return {};
    if (typeof h.entries === 'function') return Object.fromEntries(h.entries());
    if (Array.isArray(h)) return Object.fromEntries(h);
    return { ...h };
  }

  function tryJSON(text) {
    if (!text) return null;
    try { return JSON.parse(text); } catch { return text; }
  }

  async function readBody(body) {
    if (body == null) return null;
    if (typeof body === 'string') return tryJSON(body);
    if (body instanceof URLSearchParams) return body.toString();
    if (body instanceof FormData) return '[FormData]';
    if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) return '[Binary]';
    try { return tryJSON(await body.text()); } catch { return '[Unreadable]'; }
  }

  // ── Patch fetch ───────────────────────────────────────────────────────────

  const _fetch = globalThis.fetch;

  globalThis.fetch = async function netInspectFetch(input, init = {}) {
    const id  = ++counter;
    const url = input instanceof Request ? input.url : String(input);
    const method = ((init?.method) || (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const t0 = Date.now();

    const reqBody = init?.body != null ? await readBody(init.body).catch(() => '[Error]') : null;

    send({ type: 'request', id, url, method, headers: hdrsToObj(init?.headers), body: reqBody });

    let res;
    try {
      res = await _fetch(input, init);
    } catch (err) {
      send({ type: 'error', id, error: err.message, duration: Date.now() - t0 });
      throw err;
    }

    const duration = Date.now() - t0;
    let resBody = null;
    try { resBody = tryJSON(await res.clone().text()); } catch {}

    send({ type: 'response', id, status: res.status, statusText: res.statusText, headers: hdrsToObj(res.headers), body: resBody, duration });
    return res;
  };

  // ── Patch XHR (used by axios and older libs) ──────────────────────────────

  const _XHR = globalThis.XMLHttpRequest;

  function PatchedXHR() {
    const xhr = new _XHR();
    const id  = ++counter;
    let _m = 'GET', _u = '', _reqH = {}, _t0 = null, _userCb = null;

    const proxy = new Proxy(xhr, {
      get(t, prop) {
        if (prop === 'open') return (method, url, ...rest) => {
          _m = (method || 'GET').toUpperCase();
          _u = url;
          return xhr.open(method, url, ...rest);
        };
        if (prop === 'setRequestHeader') return (k, v) => {
          _reqH[k] = v;
          return xhr.setRequestHeader(k, v);
        };
        if (prop === 'send') return (body) => {
          _t0 = Date.now();
          readBody(body).then(b => send({ type: 'request', id, url: _u, method: _m, headers: _reqH, body: b }));

          xhr.onreadystatechange = function () {
            if (xhr.readyState === 4) {
              const dur = Date.now() - _t0;
              let resBody = null;
              try { resBody = tryJSON(xhr.responseText); } catch {}
              const rawH = xhr.getAllResponseHeaders() || '';
              const resH = {};
              rawH.trim().split(/[\r\n]+/).forEach(line => {
                const idx = line.indexOf(': ');
                if (idx > 0) resH[line.slice(0, idx).toLowerCase()] = line.slice(idx + 2);
              });
              if (xhr.status === 0) {
                send({ type: 'error', id, error: 'Network error or request aborted', duration: dur });
              } else {
                send({ type: 'response', id, status: xhr.status, statusText: xhr.statusText, headers: resH, body: resBody, duration: dur });
              }
              if (_userCb) _userCb.call(this);
            }
          };
          return xhr.send(body);
        };
        if (prop === 'onreadystatechange') return _userCb;
        const val = t[prop];
        return typeof val === 'function' ? val.bind(t) : val;
      },
      set(t, prop, value) {
        if (prop === 'onreadystatechange') { _userCb = value; return true; }
        t[prop] = value; return true;
      },
    });

    return proxy;
  }

  // Copy static members
  try { Object.assign(PatchedXHR, _XHR); } catch {}

  globalThis.XMLHttpRequest = PatchedXHR;

  connect();
}
