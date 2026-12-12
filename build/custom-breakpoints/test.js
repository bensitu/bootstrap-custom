'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { execFileSync } = require('node:child_process')
const { chromium, firefox, webkit } = require('playwright')
const sass = require('sass')

const root = path.resolve(__dirname, '../..')
const directory = path.join(root, 'dist/css')
const breakpoints = { xxl: 1400, xxxl: 1600, xxxxl: 2000 }
const originalBreakpoints = { xs: 0, sm: 576, md: 768, lg: 992, xl: 1200 }
const widths = [375, 575, 576, 767, 768, 991, 992, 1199, 1200, 1399, 1400, 1599, 1600, 1999, 2000, 2560]
const name = 'bootstrap-custom-breakpoints'
let checks = 0

function equal(actual, expected, message) {
  assert.deepEqual(actual, expected, message)
  checks++
}

function near(actual, expected, message) {
  assert.ok(Math.abs(actual - expected) < 0.1, `${message}: ${actual} != ${expected}`)
  checks++
}

function originalHashes() {
  return Object.fromEntries(fs.readdirSync(directory)
    .filter(file => /^bootstrap(?:-grid|-reboot)?(?:\.min)?\.css(?:\.map)?$/.test(file))
    .map(file => [file, crypto.createHash('sha256').update(fs.readFileSync(path.join(directory, file))).digest('hex')]))
}

function testSassImports() {
  const compile = source => sass.compileString(source, {
    charset: false,
    loadPaths: [path.join(root, 'scss')],
    logger: sass.Logger.silent
  }).css
  const styles = 'bootstrap-custom-styles'
  const bootstrap = compile('@use "bootstrap";')
  const radii = compile(`@use "${styles}";`)
  for (const order of [['bootstrap', name, styles], [styles, name, 'bootstrap']]) {
    const css = compile(order.map(source => `@import "${source}";`).join('\n'))
    equal(css.includes(bootstrap), true, `Bootstrap Sass is unchanged with ${order.join(', ')}`)
    equal(css.includes(radii), true, 'Radius defaults are independent of Bootstrap variables')
    equal(css.includes('.col-xxxxl-12'), true, 'Combined Sass includes the extended grid')
  }
  const modules = compile(`@use "bootstrap"; @use "${name}"; @use "${styles}";`)
  equal(modules.includes(bootstrap) && modules.includes(radii), true, 'Dart Sass module integration')
  const custom = compile(`@use "${name}" with (
    $grid-columns: 6, $custom-grid-breakpoints: (wide: 1500px), $custom-container-max-widths: (wide: 1450px)
  );`)
  equal(custom.includes('.col-wide-6') && !custom.includes('.col-wide-7'), true, 'Configurable grid column count')
  equal(custom.includes('min-width: 1500px') && custom.includes('max-width: 1450px'), true, 'Custom tier and container')
  assert.throws(() => compile(`@use "${name}" with ($custom-grid-breakpoints: (wide: 1500px));`), /same ordered keys/)
  assert.throws(() => compile(`@use "${name}" with (
    $custom-grid-breakpoints: (xl: 1600px), $custom-container-max-widths: (xl: 1500px)
  );`), /ascending order/)
  assert.throws(() => compile(`@use "${name}" with (
    $custom-grid-breakpoints: (wide: 1600px), $custom-container-max-widths: (wide: 1650px)
  );`), /without exceeding/)
}

function regressionFixture(bp) {
  const autoColumns = Object.keys(originalBreakpoints).map(key => {
    const col = key === 'xs' ? 'col-auto' : `col-${key}-auto`
    return `<div class="row"><div class="${col}">Test</div><div class="${col} col-${bp}-6">Test</div></div>`
  }).join('')
  return `<div id="regression-${bp}" class="container-fluid">
    <div class="auto-columns">${autoColumns}</div>
    <div class="row-${bp} no-gutters"><div class="col-${bp}-6">Flush</div></div>
    <div class="text-wrap text-${bp}-truncate" style="width: 60px">Long text to truncate</div>
    <nav class="navbar navbar-expand-lg"><div class="container-xl"></div><div class="container-${bp}"></div></nav>
  </div>`
}

async function testRegressions(page, bp, width, active) {
  const values = await page.locator(`#regression-${bp}`).evaluate(section => {
    const read = (element, keys) => keys.map(key => getComputedStyle(element)[key])
    return {
      columns: Array.from(section.querySelectorAll('.auto-columns .row'), row =>
        [row, ...row.children].map(element => element.getBoundingClientRect().width)),
      gutters: read(section.querySelector('.no-gutters'), ['marginLeft', 'marginRight']),
      text: read(section.querySelector('.text-wrap'), ['whiteSpace', 'overflow', 'textOverflow']),
      navbar: Array.from(section.querySelectorAll('.navbar > div'), element =>
        read(element, ['display', 'flexWrap', 'justifyContent', 'alignItems', 'paddingLeft', 'paddingRight']))
    }
  })
  const label = `${bp} at ${width}px`
  values.columns.forEach(([row, reference, mixed], index) => {
    const key = Object.keys(originalBreakpoints)[index]
    near(mixed, active ? row / 2 : reference, `${key} auto width with ${label}`)
  })
  equal(values.gutters, ['0px', '0px'], `No gutters on responsive row ${label}`)
  equal(values.text, active ? ['nowrap', 'hidden', 'ellipsis'] : ['normal', 'visible', 'clip'], `Truncation ${label}`)
  equal(values.navbar[1], values.navbar[0], `Navbar container ${label}`)
}

function fixture() {
  return `<div class="container-fluid" data-baseline="fluid">
    <div class="row" data-baseline="row"><div class="col-sm-6 col-lg-4" data-baseline="column">Original grid</div></div>
    <div class="d-none d-md-block" data-baseline="display">Original display</div>
    <div class="d-sm-none d-lg-flex" data-baseline="display-combination">Original display combination</div>
    <div class="mt-md-3 mb-lg-n2 text-md-center flex-lg-grow-1" data-baseline="utilities">Original utilities</div>
    <div class="border rounded rounded-lg btn btn-primary" data-baseline="components">Original border, radius and button</div>
  </div>
  <div id="container" class="container">Container</div>
  <div id="cross-display" class="d-none d-xxl-none d-xxxl-block">Cross-breakpoint display</div>
  <div id="print-hidden" class="d-xxl-flex d-print-none">Print hidden</div>
  <div id="print-visible" class="d-none d-xxxxl-block d-print-block">Print visible</div>
  ${Object.keys(breakpoints).map(bp => `<div class="container-${bp}" id="container-${bp}">
    <div class="row" id="equal-${bp}"><div class="col-${bp}">Short</div><div class="col-${bp}">A much longer column label</div></div>
    <div class="row" id="number-${bp}"><div class="col-${bp}-6">Half</div><div class="col-${bp}-6">Half</div></div>
    <div class="row row-cols-1 row-cols-${bp}-3" id="row-cols-${bp}"><div class="col">1</div><div class="col">2</div><div class="col">3</div></div>
    <div class="row"><div id="offset-${bp}" class="col-${bp}-3 offset-${bp}-3 order-${bp}-last">Offset and order</div></div>
    <div id="utility-${bp}" class="d-none d-${bp}-flex flex-${bp}-grow-1 mt-${bp}-3 text-${bp}-center w-${bp}-50">Utility</div>
    <div class="row" id="auto-${bp}"><div class="col-${bp}-auto">Auto</div></div>
    <div class="row" id="mixed-${bp}"><div class="col-md-4 col-${bp}-6">Existing and new grid</div></div>
  </div>`).join('')}`
}

async function snapshot(page) {
  return page.locator('[data-baseline]').evaluateAll(elements => elements.map(element => {
    const style = getComputedStyle(element)
    return Object.fromEntries(Array.from(style, property => [property, style.getPropertyValue(property)]))
  }))
}

async function styles(page, selector) {
  return page.locator(selector).evaluate(element => {
    const style = getComputedStyle(element)
    return {
      width: element.getBoundingClientRect().width,
      display: style.display,
      grow: style.flexGrow,
      basis: style.flexBasis,
      order: style.order,
      marginTop: style.marginTop,
      marginLeft: style.marginLeft,
      textAlign: style.textAlign,
      maxWidth: style.maxWidth
    }
  })
}

async function test(browser, filename) {
  const context = await browser.newContext({ viewport: { width: 375, height: 4000 } })
  try {
    const baseline = await context.newPage()
    const page = await context.newPage()
    const original = fs.readFileSync(path.join(directory, 'bootstrap.css'), 'utf8')
    for (const target of [baseline, page]) {
      await target.setContent(`<style>${original}</style>${fixture()}${Object.keys(breakpoints).map(regressionFixture).join('')}`)
    }
    await page.addStyleTag({ content: fs.readFileSync(path.join(directory, filename), 'utf8') })
    for (const width of widths) {
      await baseline.setViewportSize({ width, height: 4000 })
      await page.setViewportSize({ width, height: 4000 })
      equal(await snapshot(page), await snapshot(baseline), `${filename}: original styles at ${width}px`)
      const container = await styles(page, '#container')
      const expectedMax = width >= 2000 ? 1800 : width >= 1600 ? 1540 : width >= 1400 ? 1320 : null
      equal(container.maxWidth, expectedMax ? `${expectedMax}px` : (await styles(baseline, '#container')).maxWidth,
        `${filename}: container at ${width}px`)
      equal((await styles(page, '#cross-display')).display, width >= 1600 ? 'block' : 'none', 'Display cascade')
      for (const [bp, minimum] of Object.entries(breakpoints)) {
        const active = width >= minimum
        await testRegressions(page, bp, width, active)
        const row = await styles(page, `#number-${bp}`)
        const number = await styles(page, `#number-${bp} > :first-child`)
        near(number.width, row.width * (active ? 0.5 : 1), `${bp}: numeric column at ${width}px`)
        const columns = await page.locator(`#equal-${bp} > div`).evaluateAll(elements =>
          elements.map(element => element.getBoundingClientRect().width))
        near(columns[0], columns[1], `${bp}: equal columns at ${width}px`)
        const equalColumn = await styles(page, `#equal-${bp} > :first-child`)
        equal(equalColumn.grow, active ? '1' : '0', `${bp}: equal column growth`)
        const rowCols = await styles(page, `#row-cols-${bp}`)
        near((await styles(page, `#row-cols-${bp} > :first-child`)).width,
          rowCols.width / (active ? 3 : 1), `${bp}: row columns`)
        const offset = await styles(page, `#offset-${bp}`)
        near(parseFloat(offset.marginLeft), active ? row.width * 0.25 : 0, `${bp}: offset`)
        equal(offset.order, active ? '13' : '0', `${bp}: ordering`)
        const utility = await styles(page, `#utility-${bp}`)
        equal(utility.display, active ? 'flex' : 'none', `${bp}: display`)
        equal(utility.grow, active ? '1' : '0', `${bp}: flex growth`)
        equal(utility.marginTop, active ? '16px' : '0px', `${bp}: spacing`)
        equal(utility.textAlign, active ? 'center' : 'left', `${bp}: text alignment`)
        if (active) {
          equal((await styles(page, `#auto-${bp} > :first-child`)).grow, '0', `${bp}: automatic column growth`)
          const mixed = await styles(page, `#mixed-${bp}`)
          near((await styles(page, `#mixed-${bp} > :first-child`)).width, mixed.width * 0.5, `${bp}: mixed columns`)
        }
      }
    }
    await page.emulateMedia({ media: 'print' })
    await baseline.emulateMedia({ media: 'print' })
    equal(await snapshot(page), await snapshot(baseline), `${filename}: original print styles`)
    equal((await styles(page, '#print-hidden')).display, 'none', 'Print hidden utility')
    equal((await styles(page, '#print-visible')).display, 'block', 'Print visible utility')
  } finally {
    await context.close()
  }
}

async function testCustomStyles(browser, filename) {
  const context = await browser.newContext()
  try {
    const baseline = await context.newPage()
    const page = await context.newPage()
    const html = `<style>${fs.readFileSync(path.join(directory, 'bootstrap.css'), 'utf8')}</style>${fixture()}
      ${[1, 2, 3, 4, 5].map(value => `<div id="border-${value}" class="border border-${value}">Border</div>
        <div id="radius-${value}" class="rounded-${value}">Radius</div>`).join('')}
      <div id="radius-xl" class="rounded-xl">Radius XL</div><div id="radius-xxl" class="rounded-xxl">Radius XXL</div>`
    for (const target of [baseline, page]) {
      await target.setContent(html)
    }
    await page.addStyleTag({ content: fs.readFileSync(path.join(directory, filename), 'utf8') })
    equal(await snapshot(page), await snapshot(baseline), `${filename}: existing components unchanged`)
    for (const value of [1, 2, 3, 4, 5]) {
      equal(await page.locator(`#border-${value}`).evaluate(element => getComputedStyle(element).borderTopWidth),
        `${value}px`, `${filename}: border-${value}`)
    }
    for (const [suffix, radius] of Object.entries({ 1: 4, 2: 6, 3: 8, 4: 16, 5: 32, xl: 16, xxl: 32 })) {
      equal(await page.locator(`#radius-${suffix}`).evaluate(element => getComputedStyle(element).borderTopLeftRadius),
        `${radius}px`, `${filename}: rounded-${suffix}`)
    }
    await baseline.emulateMedia({ media: 'print' })
    await page.emulateMedia({ media: 'print' })
    equal(await snapshot(page), await snapshot(baseline), `${filename}: existing print components unchanged`)
  } finally {
    await context.close()
  }
}

async function main() {
  testSassImports()
  const hashes = originalHashes()
  equal(Object.keys(hashes).length, 12, 'All original CSS and map files are protected')
  execFileSync(process.execPath, [path.join(__dirname, 'build.js')], { stdio: 'inherit' })
  equal(originalHashes(), hashes, 'Building the extension leaves original CSS and maps unchanged')
  for (const stylesheet of [name, 'bootstrap-custom-styles']) {
    for (const suffix of ['css', 'min.css']) {
      const map = JSON.parse(fs.readFileSync(path.join(directory, `${stylesheet}.${suffix}.map`), 'utf8'))
      equal(map.file, `${stylesheet}.${suffix}`, 'Source map filename')
      assert.ok(map.sources.every(source => !path.isAbsolute(source) && !source.includes('\\') && !source.startsWith('file:')),
        'Source maps must be portable')
      checks++
      const scss = map.sources.filter(source => source.endsWith('.scss'))
      assert.ok(scss.length > 0, `${map.file} maps to Sass`)
      for (const source of scss) {
        const expected = fs.readFileSync(path.join(directory, source), 'utf8').replace(/\r\n/g, '\n')
        equal(map.sourcesContent[map.sources.indexOf(source)], expected, `${map.file} includes current ${source}`)
      }
    }
  }
  const engines = { chromium, firefox, webkit }
  const browsers = (process.env.PLAYWRIGHT_BROWSERS || 'chromium').trim().split(/\s+/)
  for (const engine of browsers) {
    assert.ok(Object.hasOwn(engines, engine), `Unknown Playwright engine: ${engine}`)
    const channel = engine === 'chromium' ? process.env.PLAYWRIGHT_CHANNEL : undefined
    const browser = await engines[engine].launch({ channel })
    try {
      console.log(`Testing ${channel || engine} ${browser.version()}`)
      for (const suffix of ['css', 'min.css']) {
        await test(browser, `${name}.${suffix}`)
        await testCustomStyles(browser, `bootstrap-custom-styles.${suffix}`)
      }
    } finally {
      await browser.close()
    }
  }
  console.log(`Passed ${checks} checks across ${browsers.length} browser(s), ${widths.length} viewport widths, original styles and print.`)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
