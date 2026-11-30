const V='yomak-v23',FILES=['./','./index.html','./manifest.json','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>{const old=k.some(x=>x!==V);return Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x))).then(()=>self.clients.claim()).then(()=>old?self.clients.matchAll({type:'window'}):[]).then(l=>l.forEach(c=>{try{c.navigate(c.url)}catch(x){}}))}))});
// الشبكة أولًا (علشان التحديثات تظهر فورًا)، وعند عدم وجود نت يُقدَّم المحفوظ
// الصفحة الرئيسية: الشبكة أولًا. ملفات التطبيق (js/صور): من الذاكرة فورًا ثم تحديث في الخلفية، ولو الملف اتغير الصفحة تتحدّث مرة واحدة.
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  // versioned app files (?v=BUILD): cache first, instant. A new release changes the URL, so nothing stale is ever served.
  if(/\.js$/.test(u.pathname)&&/(^|&)v=\d+/.test(u.search)&&!/sw\.js$/.test(u.pathname)){
    e.respondWith(caches.open(V).then(ch=>ch.match(e.request).then(hit=>hit||fetch(e.request).then(n=>{if(n.ok){ch.keys().then(ks=>ks.forEach(k=>{const ku=new URL(k.url);if(ku.pathname===u.pathname&&ku.search!==u.search)ch.delete(k)}));ch.put(e.request,n.clone())}return n}).catch(()=>ch.match(e.request,{ignoreSearch:true})))));return}
  const stat=/\.(js|png|css|json)$/.test(u.pathname)&&!/sw\.js$/.test(u.pathname);
  if(!stat){e.respondWith((e.request.mode==='navigate'?fetch(e.request,{cache:'no-cache'}).catch(()=>fetch(e.request)):fetch(e.request)).then(n=>{if(n.ok){const c=n.clone();caches.open(V).then(ch=>ch.put(e.request,c))}return n}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))));return}
  // js/css/png: network first (3.5s), then the saved copy. New versions show up on the first open.
  e.respondWith(caches.open(V).then(ch=>{
    const net=fetch(e.request,{cache:'no-cache'}).then(n=>{if(n.ok)ch.put(e.request,n.clone());return n});
    const to=new Promise(r=>setTimeout(r,3500,null));
    return Promise.race([net.catch(()=>null),to]).then(n=>n||ch.match(e.request,{ignoreSearch:true}).then(o=>o||net))}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():clients.openWindow('./index.html')))});
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){}
  e.waitUntil(self.registration.showNotification(d.title||'يومك',{body:d.body||'',icon:'icons/icon-192.png',tag:d.tag||'yomak',renotify:true,requireInteraction:d.tag==='call',vibrate:d.tag==='call'?[400,200,400,200,400,200,400]:[100],dir:'rtl',lang:'ar',data:{url:d.url||'./index.html'}}))});
