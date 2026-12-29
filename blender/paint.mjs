// Paints finished renders in oil: node paint.mjs noon-view dusk-mootz@4 ...
// Reads build/<name>-art.png and build/<name>-guide.png (finish.py makes both), writes build/<name>-painted.png.
// @4 means the picture is a lean-in, four times closer than the whole view, and gets a lighter brush.
// The brush itself lives in github.com/dills122/capitol-park-detroit: clone it beside this repository, or set CAPITOL_PARK to where it is.
import { createServer } from 'node:http'
import { createReadStream, existsSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url)), brush = join(resolve(process.env.CAPITOL_PARK || join(here, '../../capitol-park-detroit')), 'live')
if (!existsSync(join(brush, 'paint.js'))) { console.error(`No brush at ${brush}. Clone capitol-park-detroit beside this repository, or set CAPITOL_PARK.`); process.exit(1) }
const names = process.argv.slice(2)
if (!names.length) { console.error('Which pictures? For example: node paint.mjs noon-view dusk-mootz@4'); process.exit(1) }

const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' }
const server = createServer((ask, answer) => {
  const path = normalize(decodeURIComponent(new URL(ask.url, 'http://x').pathname)), [root, file] = path.startsWith('/brush/') ? [brush, path.slice(6)] : [here, path], full = join(root, file)
  if (!full.startsWith(root + sep) || !existsSync(full)) { answer.statusCode = 404; return answer.end() }
  answer.setHeader('content-type', types[extname(full)] || 'application/octet-stream'); createReadStream(full).pipe(answer)
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
let chromium
try { ({ chromium } = createRequire(import.meta.url)('playwright')) } catch { console.error('Painting needs Playwright: npm install --no-save playwright && npx playwright install chromium'); process.exit(1) }
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
let failed = 0
for (const job of names) {
  const [name, lean = 1] = job.split('@'), start = Date.now(), page = await browser.newPage()
  const night = /dusk|snow/.test(name) ? .8 : 0
  await page.goto(`http://127.0.0.1:${server.address().port}/paint.html?name=${encodeURIComponent(name)}&night=${night}&lean=${lean}`)
  await page.waitForFunction('window.painted || window.failed', null, { timeout: 240000 })
  const wrong = await page.evaluate('window.failed')
  if (wrong) { console.error(name, wrong); failed = 1 } else {
    writeFileSync(join(here, 'build', `${name}-painted.png`), Buffer.from((await page.evaluate('window.painted')).split(',')[1], 'base64'))
    console.log('painted', name, ((Date.now() - start) / 1000).toFixed(1), 's')
  }
  await page.close()
}
await browser.close(); server.close(); process.exit(failed)
