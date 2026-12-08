/* 어닝톡 푸시 알림 (홈 화면 아이콘으로 쓰는 사람만) — 새 메시지 알림 + 아이콘 숫자 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// 1208: 안 읽은 수를 서비스워커 쪽에도 저장 (꺼졌다 켜져도 남도록 Cache에)
const BK = '/__badge__';
async function getN(){ try { const c = await caches.open('ep-badge'); const r = await c.match(BK); return r ? (+(await r.text()) || 0) : 0; } catch(_) { return 0; } }
async function setN(n){ try { const c = await caches.open('ep-badge'); await c.put(BK, new Response(String(n))); } catch(_) {} }
self.addEventListener('message', e => { const d = e.data || {}; if (d.t !== 'badge') return;
  e.waitUntil((async () => { const n = Math.max(0, +d.n || 0); await setN(n);
    try { if (self.navigator.setAppBadge) n ? await self.navigator.setAppBadge(n) : await self.navigator.clearAppBadge(); } catch(_) {}
    if (!n) { try { (await self.registration.getNotifications()).forEach(x => x.close()); } catch(_) {} } })()); });

self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch(_) { d = {body: e.data ? e.data.text() : ''}; }
  e.waitUntil((async () => {
    await self.registration.showNotification(d.title || '어닝톡', {
      body: d.body || '새 메시지가 왔어요', tag: d.tag || 'talk', renotify: true,
      icon: '/talk-192.png', badge: '/talk-192.png', data: {url: d.url || '/'}
    });
    try { for (const c of await self.clients.matchAll({type: 'window', includeUncontrolled: true})) c.postMessage({t: 'push', tag: d.tag || ''}); } catch(_) {}   // 1130 열려 있는 화면도 바로 새로고침
    // 1208: 아이콘 숫자 = 앱이 마지막으로 알려준 '진짜 안 읽은 수' + 새로 온 것 (예전: 알림 배너 개수 → 이미 읽은 것도 남아 있었음)
    try { const n = (await getN()) + 1; await setN(n); if (self.navigator.setAppBadge) await self.navigator.setAppBadge(n); } catch(_) {}
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
    for (const c of all) { if ('focus' in c) { try { await c.navigate(url); } catch(_) {} return c.focus(); } }
    return self.clients.openWindow(url);
  })());
});
