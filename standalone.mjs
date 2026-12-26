// Bundle the production entry and its dynamic imports for use from a file URL.
import { readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
const read = (file) => readFileSync(file, 'utf8');
const source = read('dist/index.html');
const entry = source.match(/src="\/(assets\/index-[^"]+\.js)"/)[1];
const css = source.match(/href="\/(assets\/index-[^"]+\.css)"/)[1];
const bundle = await build({
  entryPoints: ['dist/' + entry],
  bundle: true,
  minify: true,
  format: 'esm',
  write: false,
});
const code = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const style = read('dist/' + css).replace(
  /url\((['"]?)\/(assets\/[^'")]+\.woff2)\1\)/g,
  (_, q, path) =>
    'url(data:font/woff2;base64,' + readFileSync('dist/' + path).toString('base64') + ')'
);
const html = source
  .replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]+>/g, '')
  .replace(/<link[^>]*href="\/assets\/[^>]+>/g, '')
  .replace(/<script type="module"[^>]*><\/script>/, () => '<style>' + style + '</style>')
  .replace('</body>', () => '<script type="module">' + code + '</script></body>');

// A file URL cannot fetch sibling model files. Package the models in the worker
// and resolve only its language requests from memory.
const packs = Object.fromEntries(
  ['eng', 'tha', 'mya'].map((key) => [
    key,
    readFileSync('dist/reader/' + key + '.traineddata.gz').toString('base64'),
  ])
);
const modelLoader = `const models=${JSON.stringify(packs)};
 const originalFetch=self.fetch.bind(self);
 self.fetch=(url,...args)=>{
 const code=String(url).split('/').pop().split('.')[0];
 if(Object.hasOwn(models,code)) return Promise.resolve(new Response(Uint8Array.from(atob(models[code]),c=>c.charCodeAt(0))));
 return originalFetch(url,...args);
 };`;
const worker = [read('dist/reader/core.js'), modelLoader, read('dist/reader/worker.js')].join(';\n');
const setup = `<script>
window.splitAssets={'worker.js':URL.createObjectURL(new Blob([${JSON.stringify(worker).replace(/<\/script/gi, '<\\/script')}],{type:'application/javascript'}))};
</script>`;
writeFileSync(
  'dist/Open-SplitBite.html',
  html.replace('<body', () => setup + '<body')
);
