'use strict'

const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const forEachBrowser = require('./browsers')
const upstream = require('./upstream')

const staged = process.argv.includes('--pages')
const archive = process.argv.indexOf('--archive-root')
let root = path.resolve(__dirname, '../..')
if (archive !== -1) {
  assert.ok(!staged && process.argv[archive + 1], 'Expected an extracted ZIP directory')
  root = path.resolve(process.argv[archive + 1])
} else if (staged) {
  root = require('./pages').output
}
const site = 'https://overlay.test/bootstrap-custom/'
const example = 'examples/overlay.html'
const html = fs.readFileSync(path.join(root, example), 'utf8')
const cdn = 'https://cdn.jsdelivr.net/npm/'
const live = process.argv.includes('--live')
const shared = staged ? '' : 'demo/'
const logo = shared + 'logo.svg'
const stylesheets = [
  ...['overlay', 'styles', 'utilities', 'components', 'containers'].map(name => `dist/css/bootstrap-custom-${name}.min.css`),
  shared + 'site.css',
  'examples/overlay.css'
]

function asset(pkg, file, source) {
  const url = `${cdn}${pkg}/dist/${file}`
  const body = fs.readFileSync(source)
  const digest = createHash('sha384').update(body).digest('base64')
  const attributes = `integrity="sha384-${digest}" crossorigin="anonymous"`
  const tag = file.endsWith('.css') ?
    `<link rel="stylesheet" href="${url}" ${attributes}>` :
    `<script src="${url}" ${attributes}></script>`
  return { url, tag, body }
}

const jquery = asset('jquery@3.5.1', 'jquery.slim.min.js', require.resolve('jquery/dist/jquery.slim.min.js'))
const popper = asset('popper.js@1.16.1', 'umd/popper.min.js', require.resolve('popper.js/dist/umd/popper.min.js'))

function bootstrap({ version, dist }, bundle) {
  const file = bundle ? 'js/bootstrap.bundle.min.js' : 'js/bootstrap.min.js'
  return ['css/bootstrap.min.css', file].map(name => asset(`bootstrap@${version}`, name, path.join(dist, name)))
}

// Verify the shipped markup before substituting other official releases.
const [baseCss, baseJs] = bootstrap(upstream.at(-1), true)
for (const { tag } of [baseCss, jquery, baseJs]) {
  assert.ok(html.includes(tag), `Missing or incorrect jsDelivr tag: ${tag}`)
}

async function test(browser, release, bundle) {
  const [css, js] = bootstrap(release, bundle)
  const scripts = bundle ? [js] : [popper, js]
  const assets = [css, jquery, ...scripts]
  const markup = html.replace(baseCss.tag, css.tag).replace(baseJs.tag, scripts.map(item => item.tag).join('\n'))
  // Open the unmodified downloadable example directly, without an HTTP server.
  const local = !staged && release === upstream.at(-1) && bundle
  const base = local ? pathToFileURL(root + path.sep).href : site
  const page = await browser.newPage({ viewport: { width: 1399, height: 1000 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('requestfailed', request => errors.push(`${request.url()}: ${request.failure().errorText}`))
  page.on('console', message => {
    if (message.type() === 'error') {
      errors.push(message.text())
    }
  })
  try {
    await page.route(site + '**', route => {
      const file = route.request().url().slice(site.length)
      if (file === example) {
        return route.fulfill({ contentType: 'text/html', body: markup })
      }
      if (stylesheets.includes(file) || file === logo) {
        return route.fulfill({ path: path.join(root, file) })
      }
      return route.abort()
    })
    if (!live) {
      await page.route(cdn + '**', route => {
        const file = assets.find(item => item.url === route.request().url())
        return file ? route.fulfill({
          body: file.body,
          contentType: file === css ? 'text/css' : 'text/javascript',
          headers: { 'Access-Control-Allow-Origin': '*' }
        }) : route.abort()
      })
    }
    await page.goto(base + example)
    assert.deepEqual(errors, [])
    assert.deepEqual(await page.evaluate(() => Array.from(document.styleSheets, sheet => sheet.href)),
      [css.url, ...stylesheets.map(file => base + file)])
    const brand = page.locator('.brand img')
    await brand.evaluate(img => img.decode())
    assert.equal(await brand.evaluate(img => img.currentSrc), base + logo)
    assert.equal(await page.locator('link[rel="icon"]').evaluate(link => link.href), base + logo)
    const back = page.getByRole('link', { name: 'Back to demo' })
    assert.equal(await back.evaluate(link => link.href), staged ? site : 'https://bensitu.github.io/bootstrap-custom/')
    assert.deepEqual(await page.evaluate(() => Array.from(document.scripts, script => script.src)),
      assets.slice(1).map(item => item.url))
    assert.equal(await page.evaluate(() => window.jQuery.fn.modal.Constructor.VERSION), release.version)
    const toggle = page.locator('.navbar-toggler')
    const navigation = page.locator('#navigation')
    assert.equal(await navigation.isVisible(), false)
    await toggle.click()
    await page.locator('#navigation.show').waitFor()
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
    await toggle.click()
    await page.locator('#navigation.collapse:not(.show)').waitFor({ state: 'attached' })
    assert.equal(await navigation.isVisible(), false)
    await page.setViewportSize({ width: 1600, height: 1000 })
    assert.equal(await toggle.isVisible(), false)
    assert.equal(await navigation.isVisible(), true)
    const width = selector => page.locator(selector).evaluate(node => node.getBoundingClientRect().width)
    assert.equal(await width('#original'), 1140)
    assert.equal(await width('#extended'), 1540)
    assert.deepEqual(await page.locator('#orders .bc-grid').evaluateAll(grids =>
      grids.map(grid => [...grid.children].filter(item => item.offsetTop === grid.firstElementChild.offsetTop).length)), [3, 1])
    assert.equal(await width('#extended .col:first-child'), (await width('#extended .row')) / 4)
    assert.deepEqual(await page.locator('#extended .border').evaluate(node => {
      const style = getComputedStyle(node)
      return [style.borderTopWidth, style.borderTopLeftRadius]
    }), ['2px', '8px'])
    await page.locator('#sections').click()
    assert.equal(await page.locator('.dropdown-menu.show').evaluate(node => getComputedStyle(node).right), '0px')
    await page.locator('#sections').click()
    await page.locator('[data-toggle="modal"]').click()
    assert.equal(await width('#details.show .modal-dialog'), 1540)
    await page.locator('[data-dismiss="modal"]').click()
    await page.locator('#details').waitFor({ state: 'hidden' })
    await page.locator('[data-target="#components"]').click()
    await page.locator('#components.show').waitFor()
    await page.locator('#utilities').waitFor({ state: 'hidden' })
    assert.equal(await page.locator('[data-target="#utilities"]').getAttribute('aria-expanded'), 'false')
    await page.setViewportSize({ width: 320, height: 700 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    assert.ok(await back.isVisible() && await toggle.isVisible())
    const inOneRow = await page.locator('.brand img, .example-back, .navbar-toggler').evaluateAll(elements => {
      const bounds = elements.map(el => el.getBoundingClientRect())
      return Math.max(...bounds.map(box => box.top)) < Math.min(...bounds.map(box => box.bottom))
    })
    assert.ok(inOneRow, 'The logo, demo link and menu must fit in the same row')
    await page.setViewportSize({ width: 375, height: 700 })
    assert.equal(await page.locator('#extended .col').first().evaluate(el => getComputedStyle(el).paddingLeft), '4px')
    await page.locator('[data-toggle="modal"]').click()
    assert.equal(await width('#details.show .modal-dialog'), 375)
    assert.equal(await page.locator('#details .modal-content').evaluate(el => el.offsetHeight), 700)
    await page.getByLabel('Project name').fill('A')
    assert.equal(await page.locator('label[for="project"]').evaluate(el => getComputedStyle(el).fontSize), '13px')
    await page.keyboard.press('Escape')
    await page.locator('#details').waitFor({ state: 'hidden' })
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('data-toggle')), 'modal')
    assert.deepEqual(errors, [])
    console.log(`Passed Bootstrap ${release.version} with ${bundle ? 'bundle' : 'separate Popper'}`)
  } finally {
    await page.close()
  }
}

forEachBrowser(async browser => {
  console.log(`Using ${live ? 'live jsDelivr' : 'locked npm files'}`)
  if (archive !== -1) {
    // Exercise the shipped file and its relative paths without substituting other versions.
    await test(browser, upstream.at(-1), true)
    return
  }
  for (const release of upstream) {
    await test(browser, release, true)
    await test(browser, release, false)
  }
}).catch(error => {
  console.error(error)
  process.exitCode = 1
})
