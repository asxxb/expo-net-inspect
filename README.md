# expo-net-inspect

> Real-time network inspector for Expo apps — intercepts every `fetch` and XHR request and streams it to a live browser dashboard.

---

## Install

```bash
npm install --save-dev expo-net-inspect
# or
yarn add -D expo-net-inspect
```

---

## Usage

### Step 1 — Start the inspector server

```bash
npx expo-net-inspect
```

This will:
- Auto-detect your machine's LAN IP
- Write `EXPO_PUBLIC_NET_INSPECT_URL` to `.env.local`
- Start the WebSocket relay server on port **3737**
- Open the dashboard at **http://localhost:3737** in your browser

### Step 2 — Add one line to your app

At the very top of `App.js` (or `_layout.tsx` for Expo Router):

```js
import 'expo-net-inspect/interceptor';
```

### Step 3 — Restart your Expo dev server

```bash
npx expo start --clear
```

That's it. Every `fetch` and `XMLHttpRequest` (axios, etc.) in your app will now appear live in the dashboard.

---

## Dashboard

| Feature | Details |
|---|---|
| **Live updates** | Requests appear the moment they fire |
| **Method filter** | Toggle GET / POST / PUT / PATCH / DELETE |
| **URL search** | Filter by partial URL match |
| **Status badges** | Color-coded 2xx / 3xx / 4xx / 5xx / Error |
| **Timing bar** | Visual latency with fast / medium / slow color |
| **Request headers** | Every header sent |
| **Request body** | JSON-highlighted or raw |
| **Response headers** | Full response headers |
| **Response body** | Syntax-highlighted JSON viewer |
| **Clear** | Wipe all captured requests |

---

## Options

### Custom port

```bash
NET_INSPECT_PORT=4000 npx expo-net-inspect
```

### Advanced interceptor control

If you need more control, you can call the install function manually instead of using the auto-install import:

```js
// App.js
if (__DEV__) {
  const { default: install } = await import('expo-net-inspect/interceptor');
  // interceptor auto-installs on import — nothing else needed
}
```

---

## How it works

```
Expo App
  └── interceptor.js  (patches fetch + XHR)
        │  WebSocket (ws://YOUR_IP:3737?type=app)
        ▼
  relay server (node server.js)
        │  WebSocket (ws://localhost:3737?type=dashboard)
        ▼
  Browser Dashboard (http://localhost:3737)
```

The interceptor connects to the relay server over WebSocket. The server broadcasts every message to all open dashboards in real time.

---

## Security

The interceptor captures **full request/response bodies**, including auth tokens and cookies. It is automatically disabled in production builds (`__DEV__ === false`). Never ship this to users.

---

## Troubleshooting

**"No server URL found" warning in the app**
→ Run `npx expo-net-inspect` first, then restart Expo with `--clear`.

**Requests not appearing in the dashboard**
→ Make sure your phone and computer are on the **same Wi-Fi network**.
→ Check that `.env.local` has `EXPO_PUBLIC_NET_INSPECT_URL=ws://YOUR_IP:3737?type=app`.

**Port already in use**
```bash
NET_INSPECT_PORT=3738 npx expo-net-inspect
```

**Native module requests not captured**
→ Only JavaScript-level `fetch` and `XHR` are interceptable. Native networking (e.g. some video/image libraries) bypasses JS and cannot be captured this way.
