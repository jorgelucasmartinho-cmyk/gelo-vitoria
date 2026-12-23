// Service worker do Gelo Vitória
// - Arquivos do app: busca na internet primeiro (sempre a versão mais nova) e guarda cópia
//   para abrir rápido / sem sinal.
// - Dados (Supabase) NUNCA passam pelo cache: sempre vêm direto do banco.
// Ao publicar mudanças grandes, aumente a VERSAO.
const VERSAO = 'gelo-v9';
const BASE = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/db.js', 'js/app.js',
  'manifest.webmanifest', 'icon.svg', 'img/logo.png', 'img/favicon.png', 'img/icon-192.png', 'img/logo-termica.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.hostname.endsWith('supabase.co') || url.pathname.includes('__teste')) return; // dados: sempre online

  // Bibliotecas e fontes de fora (CDN): usa a cópia e atualiza por trás
  if (url.origin !== location.origin) {
    e.respondWith(caches.open(VERSAO).then(async c => {
      const cached = await c.match(req);
      const rede = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => cached);
      return cached || rede;
    }));
    return;
  }

  // Arquivos do próprio app: internet primeiro, cópia se estiver sem sinal
  // cache: 'no-cache' confere com o servidor, em vez de usar a cópia do navegador (até 10 min no GitHub Pages)
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(VERSAO).then(c => c.put(req, cp)); }
    return r;
  }).catch(async () => (await caches.match(req)) || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});

// Toque na notificação: abre (ou traz para frente) o app
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(x => 'focus' in x);
    return w ? w.focus() : self.clients.openWindow('./');
  }));
});
