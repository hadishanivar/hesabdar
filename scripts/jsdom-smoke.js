// jsdom smoke: load the built SPA (frontend/dist) in jsdom and verify that
// the Vue root actually mounts (#app gets children).
// Requires jsdom (npm install --no-save jsdom@24) reachable via NODE_PATH or
// from the same node_modules.
const fs = require('fs');
const path = require('path');

process.on('unhandledRejection', (e) => {
  console.error('FATAL (unhandledRejection):', e && e.stack || e);
  process.exit(1);
});

const { JSDOM, VirtualConsole, ResourceLoader } = require('jsdom');

const distDir = path.join(__dirname, '..', 'frontend', 'dist');
const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');

// Serve bundle requests from the dist folder (jsdom would otherwise try to
// fetch them over the network from the fake http://localhost/ origin).
class DiskLoader extends ResourceLoader {
  fetch(url) {
    try {
      const pathname = decodeURIComponent(new URL(url).pathname);
      const file = path.join(distDir, pathname);
      if (fs.existsSync(file)) return Promise.resolve(fs.readFileSync(file));
    } catch (e) { /* fall through */ }
    return Promise.resolve(Buffer.from(''));
  }
}

const vc = new VirtualConsole();
vc.on('log', (...a) => console.log('[page]', ...a));
vc.on('error', (...a) => console.error('[page-error]', ...a));
vc.on('jsdomError', (e) => {
  const msg = String((e && e.stack) || e);
  if (/Could not load|css/i.test(msg)) return; // styles/images: not important here
  console.error('[jsdomError]', msg);
});

const dom = new JSDOM(html, {
  runScripts: 'dangerously',
  resources: new DiskLoader(),
  url: 'http://localhost/',
  pretendToBeVisual: true,
  virtualConsole: vc
});
dom.window.addEventListener('error', (e) => {
  console.error('[window.onerror]', e && e.message, e && e.error && e.error.stack);
});

const deadline = Date.now() + 30000;
const timer = setInterval(() => {
  const app = dom.window.document.querySelector('#app');
  const n = app ? app.children.length : -1;
  if (n > 0) {
    console.log('SMOKE OK: #app mounted, children =', n);
    clearInterval(timer);
    process.exit(0);
  }
  if (Date.now() > deadline) {
    console.error('SMOKE FAIL: #app still empty after 30s');
    console.error('body len:', dom.window.document.body.innerHTML.length);
    process.exit(1);
  }
}, 250);
