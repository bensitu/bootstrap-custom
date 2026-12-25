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
const { output, demoFiles } = require('./pages')
const upstream = require('./cdn-integrity.json')
const { metadata } = require('./release-package')
const cdn = 'https://cdn.jsdelivr.net/npm/'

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

function checkDistribution() {
  const workspace = require('../../package.json')
  assert.equal(workspace.private, true)
  assert.equal(workspace.name, 'bootstrap-custom-workspace')
  assert.equal(metadata().tag, 'v' + version)
  assert.equal(workspace.devDependencies.bootstrap, bootstrap)
  assert.equal(require('../../node_modules/bootstrap/package.json').version, bootstrap)
  for (const [file, digest] of Object.entries(files)) {
    assert.equal(hash('dist/' + file), digest, 'Stale distribution asset: ' + file)
  }
  const expected = [
    'bootstrap/dist/css/bootstrap.min.css',
    'bootstrap/dist/js/bootstrap.min.js',
    'bootstrap/dist/js/bootstrap.bundle.min.js',
    'jquery/dist/jquery.slim.min.js',
    'popper.js/dist/umd/popper.min.js'
  ]
  const cdnFiles = new Map()
  for (const file of expected) {
    const [pkg, ...parts] = file.split('/')
    const installed = JSON.parse(read(`node_modules/${pkg}/package.json`))
    const url = pkg + '@' + installed.version + '/' + parts.join('/')
    assert.equal(upstream[url], hash('node_modules/' + file), 'CDN hash for ' + url)
    cdnFiles.set(cdn + url, path.join(root, 'node_modules', file))
    if (file.endsWith('.css')) {
      const readme = read('README.md')
      assert.ok(readme.includes(cdn + url) && readme.includes(upstream[url]), 'Check the README CDN example')
    }
  }
  assert.equal(Object.keys(upstream).length, expected.length)
  console.log('Verified release metadata, local assets and five pinned CDN hashes.')
  return cdnFiles
}

async function checkPages(page) {
  assert.ok(read('README.md').includes('src="demo/logo.svg"'), 'Missing README logo')
  assert.equal(hash(path.relative(root, path.join(output, 'logo.svg'))), hash('demo/logo.svg'), 'Wrong Pages logo')
  let references = 0
  for (const file of ['index.html', 'examples/overlay.html']) {
    const html = fs.readFileSync(path.join(output, file), 'utf8')
    // The comparison frames load stylesheets from an inert template.
    const tags = await page.evaluate(source => {
      const doc = new DOMParser().parseFromString(source, 'text/html')
      const roots = [doc, ...Array.from(doc.querySelectorAll('template'), el => el.content)]
      return roots.flatMap(root => Array.from(root.querySelectorAll('script[src], link[rel="stylesheet"]'), el => ({
        url: el.getAttribute('href') || el.getAttribute('src'),
        digest: el.getAttribute('integrity'),
        crossorigin: el.getAttribute('crossorigin')
      })))
    }, html)
    assert.ok(tags.length > 0, 'Empty page: ' + file)
    for (const { url, digest, crossorigin } of tags) {
      const target = new URL(url, 'https://pages.test/' + file)
      if (target.origin === 'https://pages.test') {
        const source = target.pathname.slice(1)
        const local = demoFiles.includes(source) ? 'demo/' + source : source
        assert.equal(hash(path.relative(root, path.join(output, source))), hash(local), 'Wrong Pages file: ' + url)
        assert.equal(digest, hash(local), 'Missing or stale integrity attribute: ' + url)
      } else {
        assert.ok(url.startsWith(cdn) && Object.hasOwn(upstream, url.slice(cdn.length)), 'Unexpected CDN file: ' + url)
        assert.equal(digest, upstream[url.slice(cdn.length)], 'Incorrect CDN integrity: ' + url)
        assert.equal(crossorigin, 'anonymous')
      }
      references++
    }
  }
  console.log('Verified ' + references + ' stylesheet and script references in the staged Pages demo and example.')
}

async function smokeTest(cdnFiles) {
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
    await checkPages(page)
    const example = read('examples/overlay.html')
    const framework = example.match(/<link rel="stylesheet" href="https:[^"]+bootstrap@[^"]+"[^>]*>/)[0]
    const scripts = example.match(/<script src="https:[^"]+"[^>]*><\/script>/g)
    assert.equal(scripts.length, 2)
    const sheets = ['bootstrap-custom-breakpoints', 'bootstrap-custom-styles',
      'bootstrap-custom-utilities', 'bootstrap-custom-components', 'bootstrap-custom-containers']
    const css = sheets.map(name => {
      const file = 'css/' + name + '.min.css'
      return '<link rel="stylesheet" href="/dist/' + file + '" integrity="' + files[file] + '">'
    }).join('')
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.href === 'https://release.test/') {
        return route.fulfill({ contentType: 'text/html', body: `<!doctype html>${framework}${css}
          <main class="container hstack gap-2"><button type="button" class="btn btn-primary rounded-3 btn-xs"
          data-toggle="button" aria-pressed="false">Toggle</button></main>${scripts.join('')}` })
      }
      if (cdnFiles.has(url.href)) {
        return route.fulfill({ path: cdnFiles.get(url.href),
          headers: { 'Access-Control-Allow-Origin': '*' } })
      }
      if (url.origin === 'https://release.test' && url.pathname.startsWith('/dist/') &&
          Object.hasOwn(files, url.pathname.slice('/dist/'.length))) {
        return route.fulfill({ path: path.join(root, url.pathname) })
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
const cdnFiles = checkDistribution()
smokeTest(cdnFiles).catch(error => {
  console.error(error)
  process.exitCode = 1
})
