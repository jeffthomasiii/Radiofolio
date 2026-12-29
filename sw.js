const name='radiofolio-shell-8070a7564cfe73d9'
const assets=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'].map(x=>new URL(x,self.registration.scope).href)
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(name)
 await cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('radiofolio-shell-')&&key!==name)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 url.search=''
 const key=url.href===self.registration.scope?assets[0]:url.href
 if(event.request.method!=='GET'||!assets.includes(key))return
 event.respondWith((async()=>{
 const cache=await caches.open(name)
 const saved=await cache.match(key)
 if(event.request.mode!=='navigate'&&saved)return saved
 try{
 const response=await fetch(event.request,{cache:'no-cache',signal:AbortSignal.timeout(5000)})
 if(response.ok&&response.headers.get('content-type')?.includes('text/html')&&key===assets[0]){
 event.waitUntil(cache.put(key,response.clone()))
 return response
 }
 return saved||response
 }catch{return saved||Response.error()}
 })())
})
