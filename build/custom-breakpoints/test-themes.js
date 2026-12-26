'use strict'

const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const forEachBrowser = require('./browsers')
const checkTheme = require('./theme-checks')

const themeDir = path.join(__dirname, 'themes/node_modules/bootswatch/dist')
const themes = fs.readdirSync(themeDir, { withFileTypes: true }).filter(item => item.isDirectory())

// Do not install AdminLTE's unrelated JS plugins. Both sources must serve the pinned CSS.
async function adminCss() {
  const integrity = 'sha384-qrt37eUXKQgF1p6OlpdB29OTyKryxbxdJHkvfVN4suujWnn6PibIvbnygcK4uJfA'
  for (const origin of ['https://cdn.jsdelivr.net/npm/', 'https://unpkg.com/']) {
    try {
      const response = await fetch(origin + 'admin-lte@3.2.0/dist/css/adminlte.min.css',
        { integrity, signal: AbortSignal.timeout(20000) })
      if (response.ok) {
        const bytes = Buffer.from(await response.arrayBuffer())
        assert.equal('sha384-' + createHash('sha384').update(bytes).digest('base64'), integrity)
        return bytes.toString('utf8')
      }
    } catch (error) {
      console.warn(origin, error.message)
    }
  }
  throw new Error('Unable to load verified AdminLTE 3.2.0 CSS')
}

async function main() {
  assert.equal(themes.length, 21)
  const admin = await adminCss()
  await forEachBrowser(async browser => {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.route('**/*', route => route.abort())
    for (const { name } of themes) {
      await checkTheme(page, name, fs.readFileSync(path.join(themeDir, name, 'bootstrap.min.css'), 'utf8'))
    }
    await checkTheme(page, 'AdminLTE', admin, { checkButtons: true })
    console.log('Verified 21 Bootswatch themes and AdminLTE 3.2.0')
    await page.close()
  })
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
