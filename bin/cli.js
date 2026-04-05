#!/usr/bin/env node
'use strict';

/**
 * expo-net-inspect CLI
 * Run with: npx expo-net-inspect
 */

const http    = require('http');
const os      = require('os');
const fs      = require('fs');
const path    = require('path');
const { exec } = require('child_process');
const WebSocket = require('ws');

const PORT = process.env.NET_INSPECT_PORT ? parseInt(process.env.NET_INSPECT_PORT) : 3737;

// ─── ANSI colours ────────────────────────────────────────────────────────────
const c = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  dim:    '\x1b[2m',
  green:  '\x1b[32m',
  cyan:   '\x1b[36m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  white:  '\x1b[97m',
  bgCyan: '\x1b[46m\x1b[30m',
};
const tag = (color, label) => `${color}${c.bold} ${label} ${c.reset}`;

// ─── LAN IP detection ─────────────────────────────────────────────────────────
function getLanIP() {
  const ifaces = os.networkInterfaces();
  const candidates = [];

  for (const name of Object.keys(ifaces)) {
    for (const iface of ifaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        // Prefer common home/office ranges
        if (/^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(iface.address)) {
          candidates.unshift(iface.address); // put preferred first
        } else {
          candidates.push(iface.address);
        }
      }
    }
  }
  return candidates[0] || 'localhost';
}

// ─── .env.local writer ───────────────────────────────────────────────────────
function writeEnvConfig(wsUrl) {
  const KEY = 'EXPO_PUBLIC_NET_INSPECT_URL';
  const envPath = path.join(process.cwd(), '.env.local');

  let content = '';
  if (fs.existsSync(envPath)) {
    content = fs.readFileSync(envPath, 'utf8');
    // Remove any existing key line
    content = content.replace(new RegExp(`^${KEY}=.*$\\n?`, 'm'), '');
    content = content.trimEnd();
  }
  content = (content ? content + '\n' : '') + `${KEY}=${wsUrl}\n`;
  fs.writeFileSync(envPath, content, 'utf8');
}

// ─── Browser opener ──────────────────────────────────────────────────────────
function openBrowser(url) {
  const cmd =
    process.platform === 'win32'  ? `start "" "${url}"` :
    process.platform === 'darwin' ? `open "${url}"` :
    `xdg-open "${url}"`;
  exec(cmd, (err) => {
    if (err) console.log(`${tag(c.yellow,'WARN')} Could not open browser: ${err.message}`);
  });
}

// ─── Dashboard HTML (loaded from lib/) ───────────────────────────────────────
const DASHBOARD_HTML = require(path.join(__dirname, '../lib/dashboard'));

// ─── Main ────────────────────────────────────────────────────────────────────
const ip     = getLanIP();
const wsUrl  = `ws://${ip}:${PORT}?type=app`;
const dashUrl = `http://localhost:${PORT}`;

// Write env so Expo picks it up automatically
try {
  writeEnvConfig(wsUrl);
  console.log(`${tag(c.green,'ENV')} Wrote ${c.cyan}EXPO_PUBLIC_NET_INSPECT_URL${c.reset} → ${c.dim}.env.local${c.reset}`);
} catch (e) {
  console.warn(`${tag(c.yellow,'WARN')} Could not write .env.local: ${e.message}`);
}

// ─── HTTP + WS server ────────────────────────────────────────────────────────
const server = http.createServer((req, res) => {
  if (req.method === 'GET' && (req.url === '/' || req.url === '')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(DASHBOARD_HTML);
  } else {
    res.writeHead(404); res.end();
  }
});

const wss = new WebSocket.Server({ server });
const dashboardClients = new Set();
const appClients       = new Set();
let   totalRequests    = 0;

wss.on('connection', (ws, req) => {
  let type = 'unknown';
  try {
    type = new URL(req.url, `http://localhost`).searchParams.get('type') || 'unknown';
  } catch {}

  if (type === 'dashboard') {
    dashboardClients.add(ws);
    process.stdout.write(`\r${tag(c.cyan,'DASH')} Browser connected     (${dashboardClients.size} open)\n`);
    ws.on('close', () => {
      dashboardClients.delete(ws);
    });

  } else if (type === 'app') {
    appClients.add(ws);
    process.stdout.write(`\r${tag(c.green,' APP')} Expo app connected     (${appClients.size} device${appClients.size !== 1 ? 's' : ''})\n`);

    ws.on('message', (data) => {
      totalRequests++;
      const raw = data.toString();

      // Relay to all dashboard clients
      for (const client of dashboardClients) {
        if (client.readyState === WebSocket.OPEN) client.send(raw);
      }

      // Pretty-print to terminal
      try {
        const msg = JSON.parse(raw);
        if (msg.type === 'request') {
          process.stdout.write(
            `  ${c.dim}#${String(totalRequests).padStart(4)}${c.reset}  ` +
            `${methodColor(msg.method)}${msg.method.padEnd(7)}${c.reset}  ` +
            `${c.dim}${trimUrl(msg.url)}${c.reset}\n`
          );
        } else if (msg.type === 'response') {
          process.stdout.write(
            `        ${statusColor(msg.status)}${msg.status}${c.reset}  ` +
            `${c.dim}${msg.duration}ms${c.reset}\n`
          );
        } else if (msg.type === 'error') {
          process.stdout.write(
            `        ${c.red}ERR${c.reset}  ${c.dim}${msg.error}${c.reset}\n`
          );
        }
      } catch {}
    });

    ws.on('close', () => {
      appClients.delete(ws);
      process.stdout.write(`\r${tag(c.yellow,'APP')} Device disconnected    (${appClients.size} remaining)\n`);
    });

    ws.on('error', (e) => {
      console.warn(`${tag(c.red,' ERR')} App WS error: ${e.message}`);
    });

  } else {
    ws.close();
  }
});

function methodColor(m) {
  return { GET:'32', POST:'34', PUT:'33', PATCH:'35', DELETE:'31' }[m]
    ? `\x1b[${{ GET:'32', POST:'34', PUT:'33', PATCH:'35', DELETE:'31' }[m]}m`
    : c.white;
}
function statusColor(s) {
  if (s >= 500) return c.red;
  if (s >= 400) return c.yellow;
  if (s >= 300) return '\x1b[36m';
  return c.green;
}
function trimUrl(url) {
  try {
    const u = new URL(url);
    const s = u.pathname + u.search;
    return s.length > 60 ? s.slice(0, 57) + '…' : s;
  } catch { return url.slice(0, 60); }
}

// ─── Start ────────────────────────────────────────────────────────────────────
server.listen(PORT, '0.0.0.0', () => {
  console.log('');
  console.log(`  ${c.bgCyan} expo-net-inspect ${c.reset}`);
  console.log('');
  console.log(`  ${c.bold}Dashboard${c.reset}   ${c.cyan}${dashUrl}${c.reset}`);
  console.log(`  ${c.bold}Device IP${c.reset}   ${c.cyan}${ip}${c.reset}`);
  console.log(`  ${c.bold}Port${c.reset}        ${PORT}`);
  console.log('');
  console.log(`  ${c.dim}Your app will auto-connect via .env.local${c.reset}`);
  console.log(`  ${c.dim}Just restart your Expo dev server if it's already running.${c.reset}`);
  console.log('');
  console.log(`  ${c.green}✓${c.reset} Add one line to your ${c.bold}App.js${c.reset}:`);
  console.log('');
  console.log(`    ${c.cyan}import 'expo-net-inspect/interceptor';${c.reset}`);
  console.log('');
  console.log(`  ${c.dim}Press Ctrl+C to stop.${c.reset}`);
  console.log('  ' + '─'.repeat(48));
  console.log('');

  // Open browser after a short delay
  setTimeout(() => openBrowser(dashUrl), 800);
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`\n${tag(c.red,'ERR')} Port ${PORT} is already in use.`);
    console.error(`    Try: NET_INSPECT_PORT=3738 npx expo-net-inspect\n`);
  } else {
    console.error(`\n${tag(c.red,'ERR')} ${e.message}\n`);
  }
  process.exit(1);
});

process.on('SIGINT', () => {
  console.log(`\n\n  ${c.dim}Shutting down…${c.reset}\n`);
  process.exit(0);
});
