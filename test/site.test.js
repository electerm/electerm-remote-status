import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Script } from 'node:vm'
import '../build.js'

const read = name => readFileSync('public/' + name, 'utf8')
const html = read('index.html')

test('header and favicon share the electerm.org logo', () => {
  const logo = 'https://electerm.org/apple-touch-icon.png'
  assert.ok(html.includes('<link rel="icon" href="' + logo + '">'))
  assert.ok(html.includes('<img src="' + logo + '"'))
  assert.ok(read('_headers').includes('img-src ' + logo + ';'))
})

test('the dashboard bundles its own scripts and styles and keeps the same public URLs', () => {
  assert.ok(html.includes('<link rel="stylesheet" href="/style.css">'))
  assert.ok(html.includes('<script src="/status.js" defer></script>'))
  assert.ok(html.includes('href="/api/status"'))
  const js = read('status.js')
  assert.doesNotThrow(() => new Script(js))
  assert.ok(js.includes('/api/status'))
  assert.ok(!js.includes('remote.electerm.org'))
  assert.ok(read('_headers').includes("connect-src 'self';"))
  const css = read('style.css')
  for (const selector of ['.banner', '.metric', '.systems', 'prefers-color-scheme', 'prefers-reduced-motion']) {
    assert.ok(css.includes(selector), selector)
  }
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(match => match[1])
  assert.equal(new Set(ids).size, ids.length)
  for (const id of ['refresh', 'title', 'available', 'traffic', 'broker', 'relay', 'meter']) {
    assert.ok(ids.includes(id), id)
  }
})
