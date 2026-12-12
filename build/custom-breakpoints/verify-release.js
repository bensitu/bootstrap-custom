'use strict'

const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')
const { files, version, bootstrap } = require('../../dist/integrity.json')

const root = path.resolve(__dirname, '../..')
const read = file => fs.readFileSync(path.join(root, file), 'utf8')
const hash = file => 'sha384-' + crypto.createHash('sha384').update(fs.readFileSync(path.join(root, file))).digest('base64')
const docs = '/docs/4.6/dist/'

function checkMaps() {
  const assets = Object.keys(files).map(file => 'dist/' + file)
  const plugins = fs.readdirSync(path.join(root, 'js/src')).filter(file => file.endsWith('.js'))
  for (const file of plugins) {
    assets.push('js/dist/' + file)
  }
  for (const file of assets) {
    const source = read(file)
    const name = path.basename(file)
    const map = JSON.parse(read(file + '.map'))
    assert.equal(map.file, name)
    assert.equal(map.version, 3)
    assert.ok(map.mappings.length && map.sources.length, file)
    assert.equal(map.sources.length, map.sourcesContent.length)
    assert.deepEqual(source.match(/sourceMappingURL=[^\s*]+/g), [`sourceMappingURL=${name}.map`])
    for (const [index, ref] of map.sources.entries()) {
      assert.ok(!/[:\\]/.test(ref) && !path.isAbsolute(ref), `Nonportable source in ${file}: ${ref}`)
      const target = path.resolve(root, path.dirname(file), ref)
      assert.ok(target.startsWith(root + path.sep) && fs.statSync(target).isFile(), target)
      // PostCSS embeds the intermediate CSS before the prefixing pass.
      if (!ref.endsWith('.css')) {
        const expected = fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n')
        assert.ok(map.sourcesContent[index] === expected, `Stale source in ${file}: ${ref}`)
      }
    }
  }
  console.log(`Verified ${assets.length} source maps and their embedded sources.`)
}

function checkDocs() {
  const latest = read('CHANGELOG.md').match(/^## \[(\d+\.\d+\.\d+)\](?: - \d{4}-\d{2}-\d{2})?\r?$/m)
  assert.equal(latest && latest[1], version, 'Latest changelog entry')
  assert.equal(require('../../node_modules/bootstrap/package.json').version, bootstrap)
  const config = read('config.yml')
  const upstream = {
    css: 'bootstrap/dist/css/bootstrap.min.css',
    js: 'bootstrap/dist/js/bootstrap.min.js',
    js_bundle: 'bootstrap/dist/js/bootstrap.bundle.min.js',
    jquery: 'jquery/dist/jquery.slim.min.js',
    popper: 'popper.js/dist/umd/popper.min.js'
  }
  for (const [key, file] of Object.entries(upstream)) {
    const digest = config.match(new RegExp(`^ +${key}_hash: +"([^"]+)"`, 'm'))
    assert.equal(digest && digest[1], hash('node_modules/' + file), `CDN hash for ${file}`)
  }
  for (const [file, digest] of Object.entries(files)) {
    assert.equal(hash('_site' + docs + file), digest, `Stale documentation asset: ${file}`)
  }
  const pages = fs.readdirSync(path.join(root, '_site'), { recursive: true }).filter(file => file.endsWith('.html'))
  let references = 0
  for (const file of pages) {
    const html = read('_site/' + file)
    for (const [tag, asset] of html.matchAll(/<(?:link|script) [^>]*?(?:src|href)="\/docs\/4\.6\/dist\/([^"]+)"[^>]*>/g)) {
      const digest = tag.match(/ integrity="([^"]+)"/)
      assert.ok(digest && files[asset] && digest[1].replace(/&#43;/g, '+') === files[asset],
        `Incorrect local integrity attribute in ${file}: ${asset}`)
      references++
    }
  }
  assert.ok(references > 0)
  console.log(`Checked ${references} local references across ${pages.length} pages and five pinned CDN hashes.`)
}

async function smokeTest() {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') {
        errors.push(message.text())
      }
    })
    // Use the generated tags verbatim and serve the locked bytes without contacting a CDN.
    const html = read('_site/index.html')
    const css = html.match(/<link href="\/docs\/4\.6\/dist\/css\/bootstrap\.min\.css"[^>]*>/)[0]
    const jquery = html.match(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/jquery@[^"]+"[^>]*><\/script>/)[0]
    const bundle = html.match(/<script src="\/docs\/4\.6\/dist\/js\/bootstrap\.bundle\.min\.js"[^>]*><\/script>/)[0]
    const extensions = ['breakpoints', 'styles', 'utilities', 'components'].map(name => {
      const file = `css/bootstrap-custom-${name}.min.css`
      return `<link rel="stylesheet" href="${docs}${file}" integrity="${files[file]}">`
    }).join('')
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.href === 'https://release.test/') {
        return route.fulfill({ contentType: 'text/html', body: `<!doctype html>${css}${extensions}
          <main class="container hstack gap-2"><button type="button" class="btn btn-primary rounded-3 btn-xs"
          data-toggle="button" aria-pressed="false">Toggle</button></main>${jquery}${bundle}` })
      }
      if (url.href === jquery.match(/src="([^"]+)"/)[1]) {
        return route.fulfill({ path: path.join(root, 'node_modules/jquery/dist/jquery.slim.min.js'),
          headers: { 'Access-Control-Allow-Origin': '*' } })
      }
      if (url.origin === 'https://release.test' && url.pathname.startsWith(docs) &&
          Object.hasOwn(files, url.pathname.slice(docs.length))) {
        return route.fulfill({ path: path.join(root, '_site', url.pathname) })
      }
      return route.abort()
    })
    await page.goto('https://release.test/')
    const button = page.getByRole('button')
    await button.click()
    assert.deepEqual(errors, [])
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    assert.equal(await button.evaluate(node => getComputedStyle(node).borderTopLeftRadius), '8px')
    assert.equal(await button.evaluate(node => getComputedStyle(node).fontSize), '12px')
    assert.equal(await page.locator('main').evaluate(node => getComputedStyle(node).gap), '8px')
    assert.equal(await page.locator('main').evaluate(node => node.offsetWidth), 1320)
    assert.equal(await page.evaluate(() => window.jQuery.fn.button.Constructor.VERSION), bootstrap)
    console.log('Chromium loaded the minified release with integrity checks and toggled a Bootstrap button.')
  } finally {
    await browser.close()
  }
}

checkMaps()
checkDocs()
smokeTest().catch(error => {
  console.error(error)
  process.exitCode = 1
})
