// 마스토덱 서비스 워커: 마스토돈 푸시 알림을 띄우는 일만 한다 (페이지를 캐시하지 않음)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const tokHash = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));

// 페이지가 저장해 둔 '토큰 해시 → 계정' 표 (어느 계정에 온 알림인지 표시용)
async function accMap() {
  try { const r = await (await caches.open('mastodeck')).match('acc-map'); return r ? await r.json() : {}; }
  catch { return {}; }
}

self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let d = {};
    try { d = e.data ? e.data.json() : {}; } catch { d = { title: '마스토덱', body: e.data ? e.data.text() : '' }; }
    let who = null;
    if (d.access_token) { const map = await accMap(); who = map[await tokHash(d.access_token)] || null; }
    const body = (d.body || '') + (who ? `\n→ @${who.acct}` : '');
    await self.registration.showNotification(d.title || '마스토덱', {
      body, icon: d.icon || 'icon-192.png', tag: 'md-' + (d.notification_id || Date.now()),
      data: { acc: who ? who.id : '', type: d.notification_type || '' }
    });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const { acc = '', type = '' } = e.notification.data || {};
  const home = new URL('./', self.location).href;
  const url = home + (acc ? `?acc=${encodeURIComponent(acc)}&nt=${encodeURIComponent(type)}` : '');
  e.waitUntil((async () => {
    // 이미 열린 마스토덱 창이 있으면 그 창을 앞으로. 안드로이드에서는 백그라운드 탭·멈춘 앱 창을
    // 앞으로 가져오기가 조용히 실패할 때가 있어서, 하나씩 시도하고 다 안 되면 새로 연다.
    try {
      const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const wins = list.filter(c => c.url.startsWith(home)).sort((a, b) => (b.focused - a.focused) || ((b.visibilityState === 'visible') - (a.visibilityState === 'visible')));
      for (const w of wins) {
        try { const f = await w.focus(); if (f) { f.postMessage({ md: 'open', acc, type }); return; } } catch {}
      }
    } catch {}
    try { await self.clients.openWindow(url); } catch {}
  })());
});
