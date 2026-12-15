var CACHE='habitbook-v3';
var ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
function cacheAssets(cache){
  return Promise.all(ASSETS.map(function(url){
    return fetch(new Request(url,{cache:'reload'})).then(function(res){
      if(res&&res.ok)return cache.put(url,res);
    });
  }));
}
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(cacheAssets).then(function(){return self.skipWaiting()}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}));
  }).then(function(){return self.clients.claim()}));
});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  var url=new URL(e.request.url);
  if(url.origin!==location.origin)return;
  var html=e.request.mode==='navigate'||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/sw.js')||url.pathname.endsWith('/');
  if(html){
    e.respondWith(fetch(e.request).then(function(res){
      if(res&&res.ok){var copy=res.clone();caches.open(CACHE).then(function(c){c.put(e.request,copy)})}
      return res;
    }).catch(function(){
      return caches.match(e.request,{ignoreSearch:true}).then(function(hit){return hit||caches.match('./index.html')});
    }));
    return;
  }
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(function(hit){
    var net=fetch(e.request).then(function(res){
      if(res&&res.ok){var copy=res.clone();caches.open(CACHE).then(function(c){c.put(e.request,copy)})}
      return res;
    }).catch(function(){return hit});
    return hit||net;
  }));
});
