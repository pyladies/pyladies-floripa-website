import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const frontendRoot = new URL('../', import.meta.url)

async function read(relativePath) {
  return readFile(new URL(relativePath, frontendRoot), 'utf8')
}

test('production build contains the SPA entry point', async () => {
  const html = await read('dist/index.html')
  assert.match(html, /<div id="root"><\/div>/)
  assert.match(html, /assets\/index-.*\.js/)
})

test('404 fallback redirects unknown paths to the SPA', async () => {
  const fallback = await read('dist/404.html')
  assert.match(fallback, /location\.replace/)
  assert.match(fallback, /\/\?\//)

  const index = await read('dist/index.html')
  assert.match(index, /location\.search\[1\] === '\/'/) 
})

test('custom domain CNAME is preserved in the build', async () => {
  const cname = await read('dist/CNAME')
  assert.equal(cname.trim(), 'floripa.pyladies.com')
})

test('robots.txt disallows the temporarily private portal', async () => {
  const robots = await read('dist/robots.txt')
  assert.match(robots, /Disallow:\s*\/portal/)
})

test('active sitemap entries do not include disabled events', async () => {
  const sitemap = await read('dist/sitemap.xml')
  const activeSitemap = sitemap.replace(/<!--.*?-->/gs, '')
  assert.doesNotMatch(activeSitemap, /<loc>[^<]*\/eventos<\/loc>/)
  assert.match(activeSitemap, /<loc>https:\/\/floripa\.pyladies\.com\/sobre<\/loc>/)
})

test('disabled portal and events routes are not active', async () => {
  const app = await read('src/App.tsx')
  const activeRouteLines = app
    .split('\n')
    .filter((line) => /^\s*<Route\b/.test(line))

  assert.doesNotMatch(activeRouteLines.join('\n'), /path="\/portal"/)
  assert.doesNotMatch(activeRouteLines.join('\n'), /path="\/eventos"/)
})
