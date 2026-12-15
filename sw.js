var CACHE='habitbook-v4';
var ASSETS=['./','./index.html','./doc.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./knowledge/','./knowledge/index.html','./knowledge/manifest.webmanifest','./knowledge/icon-192.png','./knowledge/icon-512.png','./knowledge/apple-touch-icon.png','./knowledge/fig/CBT理解与反馈.svg','./knowledge/fig/共同语言与实践.svg','./knowledge/fig/大脑喜欢这样学-学习过程.svg','./knowledge/fig/学习专案-Benchmark实例.svg','./knowledge/fig/学习专案-Benchmark闭环.svg','./knowledge/fig/学习教学-三个循环.svg','./knowledge/fig/学习教学-习惯回路与四法则.svg','./knowledge/fig/学习教学-当下到行动.svg','./knowledge/fig/学习教学-方向到专案.svg','./knowledge/fig/学习教学-模型与证据.svg','./knowledge/fig/学习教学-纸质连接.svg','./knowledge/fig/学习教学-解释到应用.svg','./knowledge/fig/学习理解与知识复用.svg','./knowledge/fig/学会学习-学生导航地图.svg','./knowledge/fig/学会学习-总览心智图.svg','./knowledge/fig/学会学习-模式识别图.svg','./knowledge/fig/少有人走的路-阅读地图.svg','./knowledge/fig/心流与学习-关系图.svg','./knowledge/fig/超速学习-学习循环.svg'];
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
  var html=e.request.mode==='navigate'||/\/(index\.html|sw\.js)?$/.test(url.pathname)||url.pathname.endsWith('/');
  if(html){
    e.respondWith(fetch(e.request).then(function(res){
      if(res&&res.ok){var copy=res.clone();caches.open(CACHE).then(function(c){c.put(e.request,copy)})}
      return res;
    }).catch(function(){
      return caches.match(e.request,{ignoreSearch:true}).then(function(hit){
        if(hit)return hit;
        if(url.pathname.indexOf('/knowledge')!==-1)return caches.match('./knowledge/index.html');
        return caches.match('./index.html');
      });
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
