'use strict'

const assert = require('node:assert/strict')
const { chromium, firefox, webkit } = require('playwright')

module.exports = async function forEachBrowser(test) {
  const engines = { chromium, firefox, webkit }
  const browsers = (process.env.PLAYWRIGHT_BROWSERS || 'chromium').trim().split(/\s+/)
  for (const engine of browsers) {
    assert.ok(Object.hasOwn(engines, engine), `Unknown Playwright engine: ${engine}`)
    const channel = engine === 'chromium' ? process.env.PLAYWRIGHT_CHANNEL : undefined
    const browser = await engines[engine].launch({ channel })
    try {
      console.log(`Testing ${channel || engine} ${browser.version()}`)
      await test(browser)
    } finally {
      await browser.close()
    }
  }
  return browsers.length
}
