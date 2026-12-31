/* بيحفظ غلاف التطبيق بس (الصفحة والأيقونات) عشان يفتح بسرعة ويقبل التثبيت — بيانات النظام نفسها دايمًا من النت */
var C = 'mnzi-shell-v15', PC = 'mnzi-push', FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png'];   // v15: 👁️ دخول القسم يقفل إشعاراته على شاشة الجوال (APP_VER 227) • v14: 🔔 إشعارات الجوال حتى والتطبيق مغلق (Web Push) • v13: الغلاف يفتح من الجهاز فورًا ويتحدّث من النت في الخلفية (بدل انتظار النت في كل فتحة) • v12: الدخول بالبصمة أو الوجه (WebAuthn من الغلاف) • v11: على أندرويد من متصفح غير Chrome: سطر «ثبّت من Google Chrome» مع زر فتح في Chrome ونسخ الرابط • v10: إعادة تحميل هادئة للنظام بعد التحديث (بدل الشريط البرتقالي) • v9: نافذة التثبيت فوق شاشة الفتح + خطوات الآيفون الأحدث • v8: حركة شعار سنا في شاشة الفتح لريبو sana • v7: نفس الملفات لسنا وMNZI (الرابط حسب الريبو) + زرار التثبيت الصغير
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== C && k !== PC; }).map(function (k) { return caches.delete(k); })); }));   // PC: إعداد الإشعارات (لا يُمسح مع تحديث الغلاف)
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // النظام نفسه (جوجل) مش بيعدي من هنا خالص
  /* ⚡ v13 (APP_VER 215): ملفات الغلاف تُعرض من الجهاز فورًا، وتُجلب نسختها الجديدة من النت في الخلفية للفتحة التالية.
     قبل ذلك كانت كل فتحة تنتظر رد GitHub أولًا، وعلى نت الموقع الضعيف يتأخر ظهور شاشة الفتح. أي تغيير في الغلاف يرفع رقم C فيُعاد تخزينه كله. */
  var net = fetch(e.request).then(function (r) { if (r && r.ok) { var cp = r.clone(); caches.open(C).then(function (c) { c.put(e.request, cp); }); } return r; });
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (m) {
    if (m) { e.waitUntil(net.catch(function () {})); return m; }
    return net.catch(function () { return caches.match('index.html'); });
  }));
});

/* 🔔 v14 (APP_VER 219): إشعارات الجوال حتى والتطبيق مغلق — مثل واتساب.
   السيرفر يرسل «إيقاظًا» بلا محتوى، وهنا نسأل النظام عن نص الإشعار برقم الجهاز (المحفوظ من صفحة التطبيق في PC)، ثم نعرضه.
   أندرويد والآيفون يشترطان ظهور إشعار مع كل إيقاظ، فإذا لم يصل نص (النت ضعيف) يظهر إشعار عام «لديك إشعار جديد». */
var IOS = /iphone|ipad|ipod|macintosh/i.test(self.navigator.userAgent || '');
var PTX = { ar: ['لديك إشعار جديد', 'افتح التطبيق للاطلاع عليه'], en: ['You have a new notification', 'Open the app to see it'], ur: ['آپ کے لیے نئی اطلاع ہے', 'دیکھنے کے لیے ایپ کھولیں'] };
function pcfg() { return caches.open(PC).then(function (c) { return c.match('push-cfg'); }).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; }); }
function pull(c, ep) {
  var ctl = self.AbortController ? new AbortController() : null, t = ctl ? setTimeout(function () { ctl.abort(); }, 20000) : 0;
  var url = c.u + (c.u.indexOf('?') < 0 ? '?' : '&') + 'push=' + encodeURIComponent(c.id) + (ep ? '&ep=' + encodeURIComponent(ep) : '');
  return fetch(url, { cache: 'no-store', credentials: 'omit', redirect: 'follow', signal: ctl ? ctl.signal : undefined })
    .then(function (r) { clearTimeout(t); return r.json(); }, function (x) { clearTimeout(t); throw x; });
}
function mine() {   // نوافذ هذا التطبيق فقط (سنا وMNZI على النطاق نفسه)
  var sc = self.registration.scope;
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (W) { return W.filter(function (w) { return String(w.url || '').indexOf(sc) === 0; }); });
}
function show(t, o) { o.icon = 'icon-192.png'; return self.registration.showNotification(t || ' ', o); }
self.addEventListener('push', function (e) {
  e.waitUntil(pcfg().then(function (c) {
    return (c && c.u && c.id ? pull(c).catch(function () { return {}; }) : Promise.resolve({})).then(function (d) {
      d = d || {}; var lg = d.lg || (c && c.lg) || 'ar', L = (d.items || []).slice(-4);
      if (d.gone && c) caches.open(PC).then(function (ca) { return ca.delete('push-cfg'); }).catch(function () {});
      return mine().then(function (W) {
        var fg = W.some(function (w) { return w.focused && w.visibilityState === 'visible'; });
        if (fg && !IOS) { L = L.filter(function (x) { return !x.chat; }); if (!L.length) return; }   // التطبيق مفتوح أمامه: رسائل المحادثة تظهر داخله
        if (!L.length) return self.registration.getNotifications().then(function (N) {
          if (N.length) { var n = N[N.length - 1]; return show(n.title, { body: n.body, tag: n.tag || 'mnzi', data: n.data || {}, silent: true, dir: n.dir, lang: n.lang }); }
          var tx = PTX[lg] || PTX.ar; return show(tx[0], { body: tx[1], tag: 'mnzi', dir: lg === 'en' ? 'ltr' : 'rtl', lang: lg });
        });
        return Promise.all(L.map(function (x) {
          return show(x.t, { body: x.b || '', tag: x.tag || undefined, renotify: !!x.tag, data: { go: x.go || '', fn: x.fn || '', room: x.room || '' }, dir: x.lg === 'en' ? 'ltr' : 'rtl', lang: x.lg || lg });
        }));
      });
    });
  }));
});
/* الجوال جدّد اشتراكه بنفسه ⇒ نخبر النظام بالعنوان الجديد */
self.addEventListener('pushsubscriptionchange', function (e) {
  e.waitUntil(pcfg().then(function (c) {
    var o = e.oldSubscription && e.oldSubscription.options; if (!c || !o || !o.applicationServerKey) return;
    return self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: o.applicationServerKey }).then(function (s) { return pull(c, s.endpoint); });
  }).catch(function () {}));
});
self.addEventListener('notificationclick', function (e) {   // الضغط على الإشعار بيفتح التطبيق (وعلى الصفحة المعنية إن وُجدت)
  var d = e.notification.data || {}; e.notification.close();
  var q = d.go ? '?go=' + encodeURIComponent(d.go) + (d.fn ? '&fn=' + encodeURIComponent(d.fn) : '') + (d.room ? '&room=' + encodeURIComponent(d.room) : '') : '';
  e.waitUntil(mine().then(function (l) {
    for (var i = 0; i < l.length; i++) if ('focus' in l[i]) { if (d.go) try { l[i].postMessage({ sana: 'go', go: d.go, fn: d.fn || '', room: d.room || '' }); } catch (x) {} return l[i].focus(); }
    return self.clients.openWindow('./' + q);
  }));
});
