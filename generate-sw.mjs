import { writeFileSync, readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const files = [
  'index.html',
  'icon-192.png',
  'icon-512.png',
  'manifest.webmanifest',
  ...['assets', 'reader'].flatMap((dir) => readdirSync('dist/' + dir).map((f) => dir + '/' + f)),
];
const hash = createHash('sha256');
for (const f of files) hash.update(readFileSync('dist/' + f));
const version = hash.digest('hex').slice(0, 12);
writeFileSync(
  'dist/sw.js',
  `
const key='splitbite-${version}';
const urls=${JSON.stringify(files)}.map(f=>new URL(f,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(cache=>cache.addAll(urls))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('splitbite-')&&name!==key)await caches.delete(name);
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url)
 if(url.pathname===new URL(self.registration.scope).pathname)url.pathname+='index.html';
 url.search='';
 if(urls.includes(url.href))e.respondWith(caches.open(key).then(async cache=>(await cache.match(url.href))||fetch(e.request)))
});
`
);
