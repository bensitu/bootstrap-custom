'use strict'

const assert = require('node:assert/strict')
const path = require('node:path')
const forEachBrowser = require('./browsers')
const { output } = require('./pages')
const bootstrap = require('./upstream').at(-1)

// Project Pages sites live under a repository path, even inside iframe.srcdoc.
const base = 'https://demo.test/bootstrap-custom/'
const cdn = 'https://cdn.jsdelivr.net/npm/'
const framework = `${cdn}bootstrap@${bootstrap.version}/dist/`
const css = framework + 'css/bootstrap.min.css'

async function checkAddons(page, check) {
  const sample = async (demo, sheet, pattern) => {
    await page.click(`[data-demo="${demo}"]`)
    await page.locator(`[data-demo="${demo}"][aria-pressed="true"]`).waitFor()
    assert.equal(page.url(), base + '#' + demo)
    assert.equal(await page.locator('#sheet').textContent(), `bootstrap-custom-${sheet}.min.css`)
    const [original, extended] = await page.locator('iframe').evaluateAll(frames =>
      frames.map(frame => {
        const root = frame.contentDocument.querySelector('#example')
        return [root.className, root.innerHTML, root.offsetWidth]
      }))
    assert.deepEqual(extended, original, 'Add-ons use identical HTML and container widths')
    assert.equal(extended[0], 'container')
    assert.equal(await page.locator('#expand').getAttribute('aria-expanded'), 'false')
    await page.click('#expand')
    await page.click('#copy')
    const copied = await page.evaluate(() => window.copied)
    assert.match(copied, pattern)
    assert.equal(await page.locator('#markup').textContent(), copied)
    await page.click('#expand')
  }

  await sample('gutters', 'utilities', /row-cols-md-3 g-2 g-md-3 g-xl-4/)
  await check('30px across · 0px down', '24px across · 24px down', 'Row gap from 0px to 24px')
  await page.click('[data-preset="MD"]')
  await check('30px across · 0px down', '16px across · 16px down', 'Row gap from 0px to 16px')
  await page.click('#less')
  await check('30px across · 0px down', '8px across · 8px down', 'Row gap from 0px to 8px')
  await page.click('[data-preset="XXXL"]')
  await sample('stacks', 'utilities', /hstack flex-wrap gap-2 gap-md-3 gap-xl-4/)
  await check('3 rows · 0px gap', '1 row · 24px gap', '3 rows to 1 row')

  const original = page.frameLocator('#base iframe')
  const extended = page.frameLocator('#custom iframe')
  await sample('cards', 'containers', /bc-container[\s\S]*bc-grid bc-cols-sm-2 bc-cols-md-3[\s\S]*Sidebar/)
  await check('Main 1 · Sidebar 1', 'Main 3 · Sidebar 1', '3 columns beside 1')
  await page.click('[data-preset="SM"]')
  await check('Main 1 · Sidebar 1', 'Main 2 · Sidebar 2', '2 columns in each panel')
  await page.click('[data-preset="XS"]')
  await check('Main 1 · Sidebar 1', 'Main 1 · Sidebar 1', 'Same layout at this width')
  await sample('filters', 'containers', /bc-container[\s\S]*bc-stack bc-row-md[\s\S]*w-100 bc-w-md-auto/)
  await check('Stacked controls', 'Stacked controls', '16px between controls')
  await page.click('[data-preset="MD"]')
  await check('Stacked controls', 'One row', 'Filter and reset in one row')
  await original.getByLabel('Order status').selectOption('Packed')
  assert.equal(await extended.getByLabel('Order status').inputValue(), 'Packed')
  await extended.getByRole('button', { name: 'Reset filters' }).click()
  assert.equal(await original.getByLabel('Order status').inputValue(), 'All orders')
  assert.equal(await extended.getByLabel('Order status').inputValue(), 'All orders')
  await page.click('[data-preset="XXXL"]')
  await sample('labels', 'forms', /form-floating[\s\S]*placeholder=" "[\s\S]*for="owner"/)
  await check('Labels below fields', 'Labels inside fields', 'Labels float on focus or input')
  const label = extended.locator('label[for="owner"]')
  const fontSize = () => label.evaluate(node => parseFloat(getComputedStyle(node).fontSize))
  const initial = await fontSize()
  await extended.getByLabel('Owner').focus()
  assert.ok(await fontSize() < initial)
  await extended.getByLabel('Owner').fill('Sample')
  await original.getByLabel('Owner').focus()
  assert.equal(await original.getByLabel('Owner').inputValue(), 'Sample')
  assert.ok(await fontSize() < initial)
  await page.click('#copy')
  assert.doesNotMatch(await page.evaluate(() => window.copied), /Sample/)
  await original.getByLabel('Owner').fill('')
  assert.equal(await fontSize(), initial)

  await sample('table', 'tables', /table-responsive[\s\S]*table-sticky-header[\s\S]*<tbody>/)
  await check('Header out of view', 'Header visible', 'Column headings stay visible')
  await original.getByRole('region').evaluate(region => {
    region.scrollTop = 0
  })
  await check('Header visible', 'Header visible', 'Scroll to compare headers')
  assert.equal(await extended.getByRole('region').evaluate(region => region.scrollTop), 0)
  await extended.getByRole('region').evaluate(region => {
    region.scrollTop = region.scrollHeight
  })
  await check('Header out of view', 'Header visible', 'Column headings stay visible')
  const offsets = await page.locator('iframe').evaluateAll(frames =>
    frames.map(frame => frame.contentDocument.querySelector('.table-responsive').scrollTop))
  assert.ok(offsets[0] > 0 && offsets[0] === offsets[1])
}

async function test(browser) {
  const desktop = { width: 1440, height: 960 }
  const mobile = { width: 320, height: 800 }
  const page = await browser.newPage({ viewport: desktop })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('requestfailed', request => errors.push(request.url()))
  await page.route(base + '**', route => {
    const file = route.request().url().slice(base.length) || 'index.html'
    return route.fulfill({ path: path.join(output, file) })
  })
  if (!process.argv.includes('--live')) {
    const assets = [
      [css, path.join(bootstrap.dist, 'css/bootstrap.min.css')],
      [framework + 'js/bootstrap.bundle.min.js', path.join(bootstrap.dist, 'js/bootstrap.bundle.min.js')],
      [cdn + 'jquery@3.5.1/dist/jquery.slim.min.js', require.resolve('jquery/dist/jquery.slim.min.js')]
    ]
    for (const [url, file] of assets) {
      await page.route(url, route => route.fulfill({ path: file, headers: { 'Access-Control-Allow-Origin': '*' } }))
    }
  }

  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText(text) {
        window.copied = text
      }
    } })
  })
  await page.goto(base)
  const logo = page.locator('.brand img')
  await logo.evaluate(img => img.decode())
  assert.equal(await logo.evaluate(img => img.currentSrc), base + 'logo.svg')
  assert.equal(await page.locator('link[rel="icon"]').evaluate(link => link.href), base + 'logo.svg')
  const check = async (original, overlay, summary) => {
    await page.waitForFunction(([a, b, text]) =>
      document.querySelector('#base .stats').textContent.includes(a) &&
      document.querySelector('#custom .stats').textContent.includes(b) &&
      document.querySelector('#measure').textContent === text, [original, overlay, summary])
  }
  assert.deepEqual(errors, [])
  assert.equal(await page.locator('html').getAttribute('lang'), 'en')
  await page.waitForFunction(() => !document.querySelector('#measure').textContent.startsWith('Loading'))
  assert.notEqual(await page.locator('#measure').textContent(), 'CSS unavailable', 'Failed to load the preview stylesheets')
  const checkDefaultGrid = () => check('1140px container · 2 columns · 6 rows', '1540px container · 4 columns · 3 rows', '3 fewer rows for 12 items')
  await checkDefaultGrid()
  const resize = async viewport => {
    await page.setViewportSize(viewport)
    // WebKit can still report the previous layout immediately after a resize.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  }
  const edges = selector => page.locator(selector).evaluate(node => {
    const { left, right } = node.getBoundingClientRect()
    return [left, right]
  })
  const desktopEdges = await edges('main .site-panel')
  const [original, overlay] = await page.locator('iframe').evaluateAll(frames => frames.map(frame => ({
    language: frame.contentDocument.documentElement.lang,
    sheets: Array.from(frame.contentDocument.styleSheets, sheet => sheet.href).filter(Boolean),
    markup: frame.contentDocument.querySelector('#example').innerHTML
  })))
  assert.equal(original.language, 'en')
  assert.equal(overlay.language, 'en')
  assert.equal(original.markup, overlay.markup)
  assert.deepEqual(original.sheets, [css])
  const extensions = ['overlay', 'styles', 'utilities', 'containers', 'forms', 'tables']
  assert.deepEqual(overlay.sheets, [css, ...extensions.map(name => base + 'dist/css/bootstrap-custom-' + name + '.min.css')])
  assert.equal(await page.locator('#difference').textContent(), '396px less vertical space')
  assert.equal(await page.locator('[data-preset="XXXL"]').getAttribute('aria-pressed'), 'true')
  await page.click('#copy')
  assert.match(await page.evaluate(() => window.copied), /container container-xxl[\s\S]*row-cols-xxxl-4/)
  await page.click('[data-mode="base"]')
  assert.equal(await page.locator('#custom').isVisible(), false)
  assert.equal(await page.locator('#base').isVisible(), true)
  await page.click('[data-mode="custom"]')
  assert.equal(await page.locator('#base').isVisible(), false)
  assert.equal(await page.locator('#custom').isVisible(), true)
  await page.click('[data-mode="compare"]')
  await page.click('#less')
  await check('2 columns · 6 rows', '1320px container · 3 columns · 4 rows', '2 fewer rows for 12 items')
  await page.click('[data-demo="list"]')
  await check('Vertical', 'Vertical', '180px wider container')
  await page.click('#more')
  await check('Vertical', 'Horizontal', '4 list items in one row')
  await page.click('[data-demo="width"]')
  await check('100% · 1110px bar', '50% · 755px bar', '755px available beside the bar')
  await page.click('[data-preset="XXXXL"]')
  await check('100%', '1800px container · 25%', '1328px available beside the bar')
  await checkAddons(page, check)
  await resize(mobile)
  const mobileEdges = await edges('main .site-panel')
  await page.click('[data-demo="width"]')
  await page.click('[data-preset="XS"]')
  await check('375px container · 100%', '375px container · 100%', 'Same layout at this width')
  await page.click('[data-demo="grid"]')
  await check('1 column · 12 rows', '1 column · 12 rows', 'Same layout at this width')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
  await page.click('#zoom')
  await page.locator('#zoom[aria-pressed="true"]').waitFor()
  assert.equal(await page.locator('#custom .preview').evaluate(node => node.offsetWidth), 375)
  await page.click('#help')
  assert.equal(await page.locator('#guide a').evaluate(link => link.href), base + 'examples/overlay.html')
  assert.equal(await page.locator('.note a').evaluate(link => link.href), base + 'examples/overlay.html')
  assert.deepEqual(await page.locator('#guide dt code').allTextContents(), extensions.map(name => 'bootstrap-custom-' + name + '.min.css'))
  await page.keyboard.press('Escape')
  await page.locator('#guide').waitFor({ state: 'hidden' })
  const header = page.locator('.site-header')
  const headerHeight = await header.evaluate(el => el.offsetHeight)
  await page.locator('.note a').click()
  await page.waitForURL(base + 'examples/overlay.html')
  await logo.evaluate(img => img.decode())
  assert.equal(await header.evaluate(el => el.offsetHeight), headerHeight, 'Consistent mobile header height')
  for (const [viewport, expected] of [[desktop, desktopEdges], [mobile, mobileEdges]]) {
    await resize(viewport)
    for (const selector of ['.site-intro h1', '#orders .site-panel', '#stylesheets .site-panel']) {
      assert.deepEqual(await edges(selector), expected, `${selector} must align with the demo at ${viewport.width}px`)
    }
  }
  await page.getByRole('link', { name: 'Back to demo' }).click()
  await page.waitForURL(base)
  await checkDefaultGrid()
  // Open the deep link in a fresh document. Reloading immediately after a
  // hash change can cancel Chrome's pending favicon request.
  await page.goto('about:blank')
  await page.goto(base + '#table')
  await check('Header out of view', 'Header visible', 'Column headings stay visible')
  assert.equal(await page.inputValue('#px'), '375')
  await page.click('#more')
  await page.click('[data-demo="labels"]')
  await check('Labels below fields', 'Labels inside fields', 'Labels float on focus or input')
  assert.equal(await page.inputValue('#px'), '376')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
  assert.deepEqual(errors, [])
  if (!process.argv.includes('--live')) {
    await page.route(css, route => route.abort())
    await page.reload()
    await page.getByText('CSS unavailable', { exact: true }).waitFor()
    assert.equal(await page.locator('#copy').isDisabled(), true)
  }
  console.log('Verified nine Pages comparisons, add-on interactions, direct links and copied HTML.')
}

forEachBrowser(test).catch(error => {
  console.error(error)
  process.exitCode = 1
})
