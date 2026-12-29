import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import pug from 'pug'
import stylus from 'stylus'
import lang from './src/data/en.json' with { type: 'json' }

const icon = 'https://electerm.org/apple-touch-icon.png'
const html = pug.renderFile('src/views/index.pug', { lang, icon })
const styles = await readFile('src/css/home.styl', 'utf8')
const css = stylus(styles).set('filename', 'src/css/home.styl').set('include css', true).render()

await mkdir('public', { recursive: true })
await Promise.all([
  writeFile('public/index.html', html),
  writeFile('public/style.css', css),
  copyFile('src/static/_headers', 'public/_headers'),
  build({
    entryPoints: ['src/js/pages/home.js'],
    bundle: true,
    minify: true,
    target: 'es2020',
    outfile: 'public/status.js'
  })
])
