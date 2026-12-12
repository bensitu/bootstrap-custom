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
  const check = async (width, measurement) => {
    await page.waitForFunction(([w, text]) =>
      document.querySelector('#containerWidth').textContent === w + 'px' &&
      document.querySelector('#measure').textContent === text, [width, measurement])
  }
  assert.deepEqual(errors, [])
  assert.equal(await page.locator('html').getAttribute('lang'), 'en')
  await check(1540, '4 columns')
  assert.equal(await page.frameLocator('#frame').locator('html').getAttribute('lang'), 'en')
  await page.click('#copy')
  assert.match(await page.evaluate(() => window.copied), /container container-xxl[\s\S]*row-cols-xxxl-4/)
  await page.click('[data-mode="base"]')
  await check(1140, '2 columns')
  await page.click('[data-mode="custom"]')
  await check(1540, '4 columns')
  await page.click('#less')
  await check(1320, '3 columns')
  await page.click('[data-demo="list"]')
  await check(1320, 'Vertical')
  await page.click('#more')
  await check(1540, 'Horizontal')
  await page.click('[data-preset="XXXXL"]')
  await page.click('[data-demo="width"]')
  await check(1800, '25% wide')
  await page.setViewportSize({ width: 320, height: 800 })
  await page.click('[data-preset="XS"]')
  await check(375, '100% wide')
  await page.click('[data-demo="grid"]')
  await check(375, '1 column')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
  await page.click('#zoom')
  await page.locator('#zoom[aria-pressed="true"]').waitFor()
  assert.equal(await page.locator('#preview').evaluate(node => node.offsetWidth), 375)
  await page.click('#help')
  assert.equal(await page.locator('#guide a').evaluate(link => link.href), base + 'examples/overlay.html')
  await page.keyboard.press('Escape')
  await page.locator('#guide').waitFor({ state: 'hidden' })
  assert.deepEqual(errors, [])
  console.log('Verified Pages paths, original and extended layouts, controls and copied markup.')
}

forEachBrowser(test).catch(error => {
  console.error(error)
  process.exitCode = 1
})
