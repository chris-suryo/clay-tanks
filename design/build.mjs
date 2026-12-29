import { mkdirSync, copyFileSync, readFileSync, writeFileSync, cpSync } from 'node:fs'
import { buildSync } from 'esbuild'
mkdirSync('dist-design', { recursive: true })
cpSync('public/licenses', 'dist-design/licenses', { recursive: true })
for (const name of ['index.html', 'lab.css']) copyFileSync('design/' + name, 'dist-design/' + name)
for (const name of ['blue', 'amber'])
  copyFileSync('public/lab/' + name + '.webp', 'dist-design/' + name + '.webp')
copyFileSync('public/plates/menu.webp', 'dist-design/menu.webp')
for (let i = 0; i < 10; i++)
  copyFileSync('public/lab/field' + i + '.png', 'dist-design/field' + i + '.png')
const fonts = [
  ['Lilita One', 'lilita-one', 400],
  ['DM Sans', 'dm-sans', 500],
  ['DM Sans', 'dm-sans', 700],
  ['Bungee', 'bungee', 400],
  ['Outfit', 'outfit', 600],
  ['Outfit', 'outfit', 800],
  ['Barlow Condensed', 'barlow-condensed', 700],
]
let css = ''
for (const [family, key, weight] of fonts) {
  const name = key + '-' + weight + '.woff2'
  copyFileSync('public/lab/' + name, 'dist-design/' + name)
  css +=
    '@font-face{font-family:"' +
    family +
    '";src:url(' +
    name +
    ') format("woff2");font-weight:' +
    weight +
    ';font-display:swap}\n'
}
writeFileSync('dist-design/lab.css', css + readFileSync('design/lab.css', 'utf8'))
buildSync({
  entryPoints: ['design/lab.js'],
  outfile: 'dist-design/lab.js',
  bundle: true,
  minify: true,
})
