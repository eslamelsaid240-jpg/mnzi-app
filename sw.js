/* بيحفظ غلاف التطبيق بس (الصفحة والأيقونات) عشان يفتح بسرعة ويقبل التثبيت — بيانات النظام نفسها دايمًا من النت */
var C = 'mnzi-shell-v12', FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png'];   // v12: الدخول بالبصمة أو الوجه (WebAuthn من الغلاف) • v11: على أندرويد من متصفح غير Chrome: سطر «ثبّت من Google Chrome» مع زر فتح في Chrome ونسخ الرابط • v10: إعادة تحميل هادئة للنظام بعد التحديث (بدل الشريط البرتقالي) • v9: نافذة التثبيت فوق شاشة الفتح + خطوات الآيفون الأحدث • v8: حركة شعار سنا في شاشة الفتح لريبو sana • v7: نفس الملفات لسنا وMNZI (الرابط حسب الريبو) + زرار التثبيت الصغير
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // النظام نفسه (جوجل) مش بيعدي من هنا خالص
  e.respondWith(fetch(e.request).then(function (r) { var cp = r.clone(); caches.open(C).then(function (c) { c.put(e.request, cp); }); return r; })
    .catch(function () { return caches.match(e.request).then(function (m) { return m || caches.match('index.html'); }); }));
});
self.addEventListener('notificationclick', function (e) {   // الضغط على الإشعار بيفتح التطبيق
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (l) {
    for (var i = 0; i < l.length; i++) if ('focus' in l[i]) return l[i].focus();
    return self.clients.openWindow('./');
  }));
});
