// Build an offline edition from the same sources. Inline local resources only.
import { build } from 'esbuild'
import { readFileSync as read, readdirSync, writeFileSync } from 'node:fs'
const data = (file, mime) => 'data:' + mime + ';base64,' + read('dist/' + file).toString('base64')
const images = {}
for (const name of readdirSync('dist/plates'))
  if (
    /^(?:[0-9]|cover[0-9]|piece[1-9]|blue|menu|amber|coal|red|mint|ivory|plum|brown|gold|extras)\.webp$/.test(
      name,
    )
  )
    images[name.slice(0, -5)] = data('plates/' + name, 'image/webp')
const js = await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  plugins: [
    {
      name: 'embed',
      setup(b) {
        b.onLoad({ filter: /src\/(main|sound|view|ui)\.ts$/ }, ({ path }) => {
          let s = read(path, 'utf8')
            .replace("import './style.css'", '')
            .replaceAll(/'\.\/plates\/' \+ (.*?) \+ '\.webp'/g, 'pictures[$1]')
            .replace("'./' + name + '.mp3'", "tracks[name]")
            .replace(/\.\/plates\/' \+\s*([ki]) \+\s*'\.webp/g, "' + pictures[$1] + '")
            .replace("./plates/piece' + save.hat + '.webp", "' + pictures['piece'+save.hat] + '")
            .replace("btn('share', sharing ? 'Stop sharing' : 'Share results')", "''")
            .replace(/Sharing sends future[^']+reload\./, 'Offline edition. Export a copy to share.')
          if (s.includes('./plates/')) throw Error('Missed an asset in ' + path)
          return { contents: s, loader: 'ts' }
        })
      },
    },
  ],
})
const css = read('dist/assets/' + readdirSync('dist/assets').find((x) => x.endsWith('.css')), 'utf8')
  .replaceAll('../plates/blue.webp', images.blue)
  .replaceAll('../plates/menu.webp', images.menu)
  .replace(
    /url\(\.\/([^)]+\.woff2?)\)/g,
    (_, name) => 'url(' + data('assets/' + name, 'font/' + name.split('.').pop()) + ')',
  )
let html = read('dist/index.html', 'utf8')
  .replace(/<script type="module".*?<\/script>|<link [^>]*>/g, '')
  .replace('./plates/menu.webp', images.menu)
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    '</body>',
    () =>
      '<script>const pictures=' +
      JSON.stringify(images) + ',tracks=' + JSON.stringify(Object.fromEntries(['clear','march','pulse'].map(k=>[k,data(k+'.mp3','audio/mpeg')]))) +
      ';' +
      js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') +
      '</script></body>',
  )
const license = readdirSync('dist/licenses')
  .map((n) => read('dist/licenses/' + n, 'utf8'))
  .join('\n')
writeFileSync('Clay-Tanks-Alpha-2.2.html', html + '<!--' + license.replaceAll('--', '—') + '-->')
