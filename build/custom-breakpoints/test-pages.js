'use strict'

const assert = require('node:assert/strict')
const path = require('node:path')
const forEachBrowser = require('./browsers')
const { output } = require('./pages')
const bootstrap = require('./upstream').at(-1)

// Project Pages sites live under a repository path, even inside iframe.srcdoc.
const base = 'https://demo.test/bootstrap-custom/'
const css = `https://cdn.jsdelivr.net/npm/bootstrap@${bootstrap.version}/dist/css/bootstrap.min.css`

async function test(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('requestfailed', request => errors.push(request.url()))
  await page.route(base + '**', route => {
    const file = route.request().url().slice(base.length) || 'index.html'
    return route.fulfill({ path: path.join(output, file) })
  })
  if (!process.argv.includes('--live')) {
    await page.route(css, route => route.fulfill({
      path: path.join(bootstrap.dist, 'css/bootstrap.min.css'),
      headers: { 'Access-Control-Allow-Origin': '*' }
    }))
  }

  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText(text) {
        window.copied = text
      }
    } })
  })
  await page.goto(base)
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
  await check('1140px container · 2 columns · 6 rows', '1540px container · 4 columns · 3 rows', '3 fewer rows for 12 items')
  const [original, overlay] = await page.locator('iframe').evaluateAll(frames => frames.map(frame => ({
    language: frame.contentDocument.documentElement.lang,
    sheets: Array.from(frame.contentDocument.styleSheets, sheet => sheet.href).filter(Boolean),
    markup: frame.contentDocument.querySelector('#example').innerHTML
  })))
  assert.equal(original.language, 'en')
  assert.equal(overlay.language, 'en')
  assert.equal(original.markup, overlay.markup)
  assert.deepEqual(original.sheets, [css])
  assert.deepEqual(overlay.sheets, [css, base + 'dist/css/bootstrap-custom-overlay.min.css', base + 'dist/css/bootstrap-custom-styles.min.css'])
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
  await page.setViewportSize({ width: 320, height: 800 })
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
  await page.keyboard.press('Escape')
  await page.locator('#guide').waitFor({ state: 'hidden' })
  assert.deepEqual(errors, [])
  if (!process.argv.includes('--live')) {
    await page.route(css, route => route.abort())
    await page.reload()
    await page.getByText('CSS unavailable', { exact: true }).waitFor()
    assert.equal(await page.locator('#copy').isDisabled(), true)
  }
  console.log('Verified Pages paths, original and extended layouts, controls and copied markup.')
}

forEachBrowser(test).catch(error => {
  console.error(error)
  process.exitCode = 1
})
