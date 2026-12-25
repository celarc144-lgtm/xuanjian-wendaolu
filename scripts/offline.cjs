// Run after npm run build. No CDN, app server, or external fonts required.
const fs = require('node:fs'),
  path = require('node:path');
const dist = path.join(__dirname, '..', 'dist');
const read = (name) => fs.readFileSync(path.join(dist, name), 'utf8');
const html = read('index.html');
const css = read(html.match(/href="([^"]+\.css)"/)[1]);
let js = read(html.match(/src="([^"]+\.js)"/)[1]);
const atlas = /new URL\("(community-atlas-[^"]+\.png)",import.meta.url\).href/;
if (!atlas.test(js)) throw Error('请确认 Vite 的地图资源输出格式。');
js = js.replace(atlas, (_, name) =>
  JSON.stringify('data:image/png;base64,' + fs.readFileSync(path.join(dist, 'assets', name)).toString('base64')),
);
if (js.includes('import.meta')) throw Error('存在其他外部资源，未完成离线打包');
const out = process.argv[2] || path.join(dist, '湖上争位.html');
fs.writeFileSync(
  out,
  '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>玄鉴仙族 · 湖上争位</title><style>' +
    css +
    '</style><body><div id="root"></div><script type="module">if(!location.hash)location.hash="court";\n' +
    js.replace(/<\/script/gi, '<\\/script') +
    '</script></body></html>',
);
console.log('离线试玩', out);
