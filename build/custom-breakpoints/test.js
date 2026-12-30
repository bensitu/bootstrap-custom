'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { execFileSync } = require('node:child_process')
const forEachBrowser = require('./browsers')
const sass = require('sass')
const postcss = require('postcss')
const selectors = require('postcss-selector-parser')()
const { componentFixture, readComponents, checkComponents } = require('./components')
const { version } = require('./package.json')
const upstream = require('./upstream')
const stylesheets = require('./stylesheets')
const { testAddons, addons } = require('./test-addons')

const root = path.resolve(__dirname, '../..')
const directory = path.join(root, 'dist/css')
const allVersions = process.argv.includes('--upstream') || process.env.USE_UPSTREAM_CSS === 'true'
const frameworks = (allVersions ? upstream : upstream.slice(-1)).map(item => path.join(item.dist, 'css'))
const breakpoints = { xxl: 1400, xxxl: 1600, xxxxl: 2000 }
const originalBreakpoints = { xs: 0, sm: 576, md: 768, lg: 992, xl: 1200 }
const tiers = { ...originalBreakpoints, ...breakpoints }
const widths = [320, 375, 390, 575, 576, 767, 768, 991, 992, 1199, 1200, 1399, 1400, 1599, 1600, 1920, 1999, 2000, 2560, 3440, 3840]
const bundle = 'bootstrap-custom'
const name = 'bootstrap-custom-breakpoints'
const overlay = 'bootstrap-custom-overlay'
const styles = 'bootstrap-custom-styles'
let checks = 0

function equal(actual, expected, message) {
  assert.deepEqual(actual, expected, message)
  checks++
}

function near(actual, expected, message) {
  assert.ok(Math.abs(actual - expected) < 0.1, `${message}: ${actual} != ${expected}`)
  checks++
}

function frameworkHashes(base) {
  const hashes = {}
  const digest = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(base, file))).digest('hex')
  // The repository also retains Bootstrap's module entry, omitted from the npm package.
  if (base === root) {
    hashes['js/index.js'] = digest('js/index.js')
  }
  for (const folder of ['js/dist', 'js/src', 'scss']) {
    for (const entry of fs.readdirSync(path.join(base, folder), { recursive: true })) {
      const file = path.join(folder, entry).split(path.sep).join('/')
      if (base === root && /^scss\/(bootstrap-custom(?:-|\.scss$)|custom\/)/.test(file)) {
        continue
      }
      if (fs.statSync(path.join(base, file)).isFile()) {
        hashes[file] = digest(file)
      }
    }
  }
  return hashes
}

function frameworkCss(framework, filename) {
  const file = filename.endsWith('.min.css') ? 'bootstrap.min.css' : 'bootstrap.css'
  return fs.readFileSync(path.join(framework, file), 'utf8')
}

// A class inside :not() does not opt in. Every branch of :is() or :where() must opt in.
function requiresNewClass(selector, original) {
  return selector.nodes.some(node => {
    if (node.type === 'class') {
      return !original.has(node.value)
    }
    return node.type === 'pseudo' && [':is', ':where'].includes(node.value) &&
      node.nodes.length > 0 && node.nodes.every(branch => requiresNewClass(branch, original))
  })
}

function testSelectorGuard() {
  const original = new Set(['btn', 'active'])
  const guarded = value => selectors.astSync(value).nodes.every(branch => requiresNewClass(branch, original))
  assert.ok(guarded('.btn:where(.extra, .other), .extra .btn'))
  assert.ok(!guarded('.btn:not(.extra)'))
  assert.ok(!guarded('.btn:is(.extra, .active)'))
  assert.ok(!guarded('.extra, .btn'))
}

// Each module is checked separately for selectors that affect original Bootstrap markup.
function testBundle(suffix) {
  const read = entry => fs.readFileSync(path.join(directory, `${entry}.${suffix}`), 'utf8')
    .replace(/\/\*# sourceMappingURL=[^*]+\*\/\s*$/, '').trim()
  let remaining = read(bundle)
  for (const entry of [overlay, styles, ...addons]) {
    const css = read(entry)
    assert.ok(remaining.startsWith(css), `${bundle}.${suffix} must include ${entry} in loading order`)
    remaining = remaining.slice(css.length).trimStart()
  }
  equal(remaining.length, 0, 'The bundle must contain only the five overlay modules')
}

function testBreakpointCoverage(framework, suffix) {
  const classes = (base, filename, original) => {
    const sheet = postcss.parse(fs.readFileSync(path.join(base, filename), 'utf8'))
    const names = new Set()
    if (original) {
      sheet.walkAtRules(rule => {
        if (filename.startsWith('bootstrap-custom-containers.') && rule.name === 'container') {
          assert.match(rule.params, /^bc-layout\s*\(min-width:\s*(24|36|48)rem\)$/)
          assert.equal(rule.parent.name, 'media')
          assert.equal(rule.parent.params, 'screen')
          return
        }
        if (/^bootstrap-custom-(components|loading)\./.test(filename) && /^(?:-webkit-)?keyframes$/.test(rule.name)) {
          assert.match(rule.params, /^bc-placeholder-(glow|wave)$/)
          return
        }
        assert.equal(rule.name, 'media', `Unexpected at-rule in ${filename}`)
      })
    }
    sheet.walkRules(rule => {
      if (original && /keyframes$/.test(rule.parent.name)) {
        assert.match(rule.selector, /^\d+%$/)
        return
      }
      if (original && !filename.startsWith(styles)) {
        const media = rule.parent.name === 'container' ? rule.parent.parent : rule.parent
        assert.ok(media.name === 'media' && /^screen(?: and |$)/.test(media.params),
          `${rule.selector} must only apply to screens`)
      }
      const parsed = selectors.astSync(rule.selector)
      parsed.walkClasses(node => {
        // In ".a, .a:is(.b)" only .a is provided by this module. Still check both
        // selector branches below and keep every original Bootstrap class protected.
        const parent = node.parent.parent
        if (original && parent.value === ':is' && rule.selectors.includes(parent.prev()?.toString().trim())) {
          return
        }
        names.add(node.value)
      })
      for (const branch of parsed.nodes) {
        if (!original || requiresNewClass(branch, original)) {
          continue
        }
        const selector = branch.toString().trim()
        if (selector === ':root' && (filename.startsWith(name) || filename.startsWith(overlay))) {
          rule.walkDecls(decl => assert.match(decl.prop, /^--breakpoint-x{2,4}l$/))
          continue
        }
        // Only the historical entry point can change an unmodified container.
        assert.ok(filename.startsWith(name) && /^\.container(?:-sm|-md|-lg|-xl)?$/.test(selector),
          `${filename} targets existing Bootstrap markup: ${selector}`)
        assert.match(rule.parent.params, /min-width:\s*(1400|1600|2000)px/)
        rule.walkDecls(decl => assert.equal(decl.prop, 'max-width'))
      }
    })
    return names
  }
  const original = classes(framework, `bootstrap.${suffix}`)
  const existing = new Set([...original, ...classes(directory, `${styles}.${suffix}`, original)])
  const xl = [...original].filter(key => /-xl(?:-|$)/.test(key))
  for (const entry of [name, overlay]) {
    const extension = classes(directory, `${entry}.${suffix}`, original)
    extension.forEach(token => existing.add(token))
    for (const bp of Object.keys(breakpoints)) {
      const variants = xl.map(key => key.replace(/-xl(?=-|$)/, '-' + bp))
      equal(variants.filter(key => !extension.has(key)), [], `Missing ${bp} equivalents of Bootstrap xl classes`)
    }
  }
  const componentParts = new Set()
  for (const part of stylesheets.filter(entry => ![bundle, name, overlay, styles, ...addons].includes(entry))) {
    const added = classes(directory, `${part}.${suffix}`, existing)
    added.forEach(token => componentParts.add(token))
  }
  for (const addon of addons) {
    const added = classes(directory, `${addon}.${suffix}`, existing)
    if (addon === 'bootstrap-custom-components') {
      equal(componentParts, added, 'Standalone files cover the same classes as the component bundle')
    }
    added.forEach(token => existing.add(token))
  }
}

function testSassImports() {
  const compile = source => sass.compileString(source, {
    charset: false,
    loadPaths: [path.join(root, 'scss')],
    logger: sass.Logger.silent
  }).css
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
  const layered = compile(['bootstrap', overlay, styles, ...addons].map(source => `@use "${source}";`).join('\n'))
  equal(compile(`@use "bootstrap"; @use "${bundle}";`) === layered, true, 'Sass bundle matches the individual modules')
  equal(layered.includes(bootstrap) && layered.includes(radii), true, 'All optional modules preserve compiled Bootstrap Sass')
  equal(layered.includes('.modal-fullscreen-xxxxl-down') && layered.includes('.g-xxxxl-5'), true, 'Combined add-on build')
  const custom = compile(`@use "${name}" with (
    $grid-columns: 6, $custom-grid-breakpoints: (wide: 1500px), $custom-container-max-widths: (wide: 1450px)
  );`)
  equal(custom.includes('.col-wide-6') && !custom.includes('.col-wide-7'), true, 'Configurable grid column count')
  equal(custom.includes('min-width: 1500px') && custom.includes('max-width: 1450px'), true, 'Custom tier and container')
  const partial = compile(`@use "${styles}" with ($custom-border-radii: (1: 1px, 4: 24px));`)
  const containers = compile('@use "bootstrap-custom-containers" with ($bc-container-breakpoints: (panel: 30rem));')
  assert.match(containers, /@container bc-layout \(min-width: 30rem\)/)
  assert.ok(containers.includes('.bc-cols-panel-6') && !containers.includes('.bc-cols-sm-'))
  for (const invalid of ['a: 1', 'a: 1px', 'a: 0rem', 'a: 24rem, b: 18rem']) {
    assert.throws(() => compile(`@use "bootstrap-custom-containers" with ($bc-container-breakpoints: (${invalid}));`), /ascending rem/)
  }
  const api = compile(`@use "bootstrap-custom-utilities" with (
    $custom-grid-breakpoints: (wide: 1500px), $enable-custom-gutters: false,
    $custom-utilities: ("cursor": false, "measure": (class: measure, property: max-width, responsive: true, values: (narrow: 40ch)))
  );`)
  assert.match(api, /\.measure-wide-narrow \{\s+max-width: 40ch !important;/)
  equal(/\.cursor-|\.gx-|\.gap-xxl-/.test(api), false, 'Disabled families and replaced tiers')
  assert.throws(() => compile('@use "bootstrap-custom-utilities" with ($custom-utilities: ("broken": (property: width)));'),
    /requires property and values/)
  equal(partial.includes('.rounded-xl {\n  border-radius: 24px !important;'), true, 'Configured radius alias')
  equal(partial.includes('.rounded-xxl'), false, 'No empty alias for an omitted radius')
  for (const [width, container] of [['1500', '1400px'], ['1500px', '1400']]) {
    assert.throws(() => compile(`@use "${name}" with (
      $custom-grid-breakpoints: (wide: ${width}), $custom-container-max-widths: (wide: ${container})
    );`), /length units/)
  }
  for (const [width, container] of [['90rem', '1400px'], ['1500px', '85rem']]) {
    assert.throws(() => compile(`@use "${name}" with (
      $custom-grid-breakpoints: (wide: ${width}), $custom-container-max-widths: (wide: ${container})
    );`), /wide must use units compatible with px/)
  }
  for (const key of ['fluid', 'auto', 'print', 'first', 'last', 'cols']) {
    assert.throws(() => compile(`@use "${name}" with (
      $custom-grid-breakpoints: (${key}: 1500px), $custom-container-max-widths: (${key}: 1400px)
    );`), /conflicts with a Bootstrap class/)
  }
  assert.throws(() => compile(`@use "${name}" with ($custom-grid-breakpoints: (wide: 1500px));`), /same ordered keys/)
  assert.throws(() => compile(`@use "${name}" with (
    $custom-grid-breakpoints: (xl: 1600px), $custom-container-max-widths: (xl: 1500px)
  );`), /ascending order/)
  assert.throws(() => compile(`@use "${name}" with (
    $custom-grid-breakpoints: (wide: 1600px), $custom-container-max-widths: (wide: 1650px)
  );`), /without exceeding/)
}

function testOfficialSass() {
  for (const { version, dist } of upstream) {
    // Resolve scss/bootstrap in the locked official package, not the bundled Sass tree.
    const compile = source => sass.compileString(source, {
      charset: false,
      loadPaths: [path.dirname(dist), path.join(root, 'scss')],
      logger: sass.Logger.silent
    }).css
    for (const directive of ['use', 'import']) {
      const framework = `@${directive} "scss/bootstrap";`
      const extensions = [overlay, styles, ...addons].map(entry => `@${directive} "${entry}";`).join('\n')
      const baseline = compile(framework)
      const combined = `@${directive} "${bundle}";`
      for (const order of [[framework, extensions], [extensions, framework], [framework, combined], [combined, framework]]) {
        const result = compile(order.join('\n'))
        equal(result.split(baseline).length, 2, `Bootstrap ${version} emitted exactly once with @${directive}`)
        equal(result.includes('.gap-md-3') && result.includes('.modal-fullscreen-md-down'), true, 'Utilities and components compile together')
      }
    }

    const host = '$families: example; $primary: #700; $grid-columns: 8; @import "scss/bootstrap";'
    const probe = '.probe { font-family: $families; color: $primary; width: $grid-columns * 1px; }'
    const original = compile(host + probe)
    const result = compile(host + '@import "bootstrap-custom-utilities";' + probe)
    equal(result.slice(result.lastIndexOf('.probe')), original.slice(original.lastIndexOf('.probe')),
      `Bootstrap ${version} and application variables survive the utilities import`)
  }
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

function utilityFixture() {
  return `<div style="width: 200px; height: 100px">
    <div id="cascade" class="w-100 w-md-75 w-lg-50 w-xxl-25 w-xxxxl-0 border border-md-0 border-lg border-xxl-0 fs-6 fs-md-4 fs-xxl-2"></div>
    <div id="logical-border" dir="rtl" class="border-start border-md-0 border-lg border-right-xxl-0"></div>
    <div id="colored" class="border-primary border-md border-lg-0 border-right-xxl"></div>
    <div id="truncation" class="text-truncate text-md-wrap text-xl-truncate text-xxl-nowrap text-xxxxl-truncate">Text</div>
    ${Object.keys(tiers).slice(1).map(bp => `
      <div data-tier="${bp}" class="w-100 w-${bp}-50 h-100 h-${bp}-25 border border-top-${bp}-0 border-left-${bp}-0
        position-static position-${bp}-relative visible invisible-${bp} font-weight-normal font-weight-${bp}-bold
        fs-6 fs-${bp}-3 text-nowrap text-${bp}-wrap"></div>
      <div id="limits-${bp}" class="min-w-100 min-h-100 min-w-${bp}-0 min-h-${bp}-0 mw-${bp}-100 mh-${bp}-100
        border-right-${bp} border-bottom-${bp} invisible visible-${bp}"></div>`).join('')}
  </div>`
}

async function testUtilities(page, width, preserve, print = false) {
  const result = await page.evaluate(names => {
    const read = (element, keys) => {
      const style = getComputedStyle(element)
      return keys.map(key => style[key])
    }
    const root = getComputedStyle(document.documentElement)
    return {
      variables: names.map(bp => root.getPropertyValue(`--breakpoint-${bp}`).trim()),
      cascade: read(document.querySelector('#cascade'), ['width', 'borderTopWidth', 'fontSize']),
      logicalBorder: read(document.querySelector('#logical-border'), ['borderLeftWidth', 'borderRightWidth']),
      border: read(document.querySelector('#colored'), ['borderTopWidth', 'borderRightWidth', 'borderRightColor']),
      truncation: read(document.querySelector('#truncation'), ['whiteSpace', 'overflow', 'textOverflow']),
      tiers: Array.from(document.querySelectorAll('[data-tier]'), element => {
        const bp = element.dataset.tier
        return {
          bp,
          style: read(element, ['width', 'height', 'borderTopWidth', 'borderLeftWidth', 'position', 'visibility',
            'fontWeight', 'fontSize', 'whiteSpace']),
          limits: read(document.getElementById(`limits-${bp}`), ['minWidth', 'minHeight', 'maxWidth', 'maxHeight',
            'borderRightWidth', 'borderBottomWidth', 'visibility'])
        }
      })
    }
  }, Object.keys(breakpoints))
  equal(result.variables, Object.values(breakpoints).map(px => print ? '' : `${px}px`), 'Root breakpoint values')
  const truncate = print || width < 768 || (width >= 1200 && width < 1400) || width >= 2000
  equal(result.truncation, truncate ? ['nowrap', 'hidden', 'ellipsis'] : [width < 1200 ? 'normal' : 'nowrap', 'visible', 'clip'],
    `Switching truncation off and back on at ${width}px`)
  if (print) {
    equal(result.cascade, ['200px', '1px', '16px'], 'Responsive utilities do not apply in print')
    return
  }
  if (preserve) {
    equal(result.logicalBorder, [width >= 992 ? '1px' : '0px', width < 768 || (width >= 992 && width < 1400) ? '1px' : '0px'],
      'Responsive borders override logical sides and allow later tiers to restore them')
  }
  const full = width >= 768 && width < 992
  equal(result.border.slice(0, 2), [full ? '1px' : '0px', full || width >= 1400 ? '1px' : '0px'], 'Responsive colored borders')
  if (full || width >= 1400) {
    equal(result.border[2], 'rgb(0, 123, 255)', 'Explicit theme color survives the responsive border shorthand')
  }
  equal(result.cascade, [
    width >= 2000 ? '0px' : width >= 1400 ? '50px' : width >= 992 ? '100px' : width >= 768 ? '150px' : '200px',
    width >= 1400 || (width >= 768 && width < 992) ? '0px' : '1px',
    width >= 1400 ? '32px' : width >= 768 ? '24px' : '16px'
  ], `Utility cascade at ${width}px`)
  for (const { bp, style, limits } of result.tiers) {
    const active = width >= tiers[bp]
    equal(style, active ?
      ['100px', '25px', '0px', '0px', 'relative', 'hidden', '700', '28px', 'normal'] :
      ['200px', '100px', '1px', '1px', 'static', 'visible', '400', '16px', 'nowrap'],
    `${bp} responsive utilities at ${width}px`)
    equal(limits, active ?
      ['0px', '0px', '100%', '100%', '1px', '1px', 'visible'] :
      ['100%', '100%', 'none', 'none', '0px', '0px', 'hidden'],
    `${bp} limits and borders at ${width}px`)
  }
}

async function snapshot(page) {
  return page.locator('[data-baseline]').evaluateAll(elements => elements.map(element => {
    const style = getComputedStyle(element)
    // The three new inherited root variables are checked separately.
    return Object.fromEntries(Array.from(style)
      .filter(property => !/^--breakpoint-x{2,4}l$/.test(property))
      .map(property => [property, style.getPropertyValue(property)]))
  }))
}

// Read each geometry once per viewport instead of a browser round trip per assertion.
async function measureGrid(page) {
  return page.evaluate(names => {
    const styles = selector => {
      const element = document.querySelector(selector)
      const style = getComputedStyle(element)
      return {
        width: element.getBoundingClientRect().width,
        display: style.display,
        grow: style.flexGrow,
        order: style.order,
        marginTop: style.marginTop,
        marginLeft: style.marginLeft,
        textAlign: style.textAlign,
        maxWidth: style.maxWidth
      }
    }
    const grid = {}
    for (const bp of names) {
      grid[bp] = {
        row: styles('#number-' + bp),
        number: styles('#number-' + bp + ' > :first-child'),
        first: styles('#equal-' + bp + ' > :first-child'),
        second: styles('#equal-' + bp + ' > :last-child'),
        rowCols: styles('#row-cols-' + bp),
        rowChild: styles('#row-cols-' + bp + ' > :first-child'),
        offset: styles('#offset-' + bp),
        utility: styles('#utility-' + bp),
        auto: styles('#auto-' + bp + ' > :first-child'),
        mixed: styles('#mixed-' + bp + ' > :first-child')
      }
    }
    return {
      grid,
      container: styles('#container'),
      crossDisplay: styles('#cross-display').display,
      printHidden: styles('#print-hidden').display,
      printVisible: styles('#print-visible').display
    }
  }, Object.keys(breakpoints))
}

async function test(browser, framework, filename) {
  const preserve = !filename.startsWith(name)
  const context = await browser.newContext({ viewport: { width: 375, height: 4000 } })
  try {
    const baseline = await context.newPage()
    const page = await context.newPage()
    const original = frameworkCss(framework, filename)
    const originalMarkup = ['', '-sm', '-md', '-lg', '-xl'].map(infix =>
      `<div class="container${infix}" data-original-container><div class="row"><div class="col-6">Original</div></div></div>`).join('')
    const html = `<!doctype html><style>${original}</style>${fixture()}${utilityFixture()}
      ${originalMarkup}
      <div id="opt-in" class="container container-xxl">Opt in</div>
      ${Object.keys(breakpoints).map(regressionFixture).join('')}
      ${Object.keys(breakpoints).map(componentFixture).join('')}`
    for (const target of [baseline, page]) {
      await target.setContent(html)
    }
    await page.addStyleTag({ content: fs.readFileSync(path.join(directory, filename), 'utf8') })
    if (filename.startsWith(overlay)) {
      for (const extra of [styles, ...addons]) {
        await page.addStyleTag({ content: fs.readFileSync(path.join(directory, filename.replace(overlay, extra)), 'utf8') })
      }
    }
    const containers = target => target.locator('[data-original-container]').evaluateAll(nodes =>
      nodes.map(node => [node.offsetWidth, getComputedStyle(node).maxWidth, node.querySelector('.col-6').offsetWidth]))
    for (const width of widths) {
      await baseline.setViewportSize({ width, height: 4000 })
      await page.setViewportSize({ width, height: 4000 })
      equal(await snapshot(page), await snapshot(baseline), `${filename}: original styles at ${width}px`)
      await testUtilities(page, width, preserve)
      checkComponents(await readComponents(page), width, breakpoints, equal)
      const { grid, container, crossDisplay } = await measureGrid(page)
      const expectedMax = width >= 2000 ? 1800 : width >= 1600 ? 1540 : width >= 1400 ? 1320 : null
      const originalMax = await baseline.locator('#container').evaluate(el => getComputedStyle(el).maxWidth)
      const maxWidth = expectedMax ? expectedMax + 'px' : originalMax
      equal(container.maxWidth, preserve ? originalMax : maxWidth, `${filename}: container at ${width}px`)
      equal(await page.locator('#opt-in').evaluate(el => getComputedStyle(el).maxWidth), maxWidth, 'Opt-in container limit')
      const originalContainers = await containers(baseline)
      const expectedContainers = preserve || !expectedMax ? originalContainers :
        originalContainers.map(() => [expectedMax, maxWidth, expectedMax / 2])
      equal(await containers(page), expectedContainers, `${filename}: original containers at ${width}px`)
      equal(crossDisplay, width >= 1600 ? 'block' : 'none', 'Display cascade')
      for (const [bp, minimum] of Object.entries(breakpoints)) {
        const active = width >= minimum
        await testRegressions(page, bp, width, active)
        const { row, number, first, second, rowCols, rowChild, offset, utility, auto, mixed } = grid[bp]
        const label = `${bp} at ${width}px`
        near(number.width, row.width * (active ? 0.5 : 1), `Numeric column ${label}`)
        near(first.width, second.width, `Equal columns ${label}`)
        equal(first.grow, active ? '1' : '0', `Equal column growth ${label}`)
        near(rowChild.width, rowCols.width / (active ? 3 : 1), `Row columns ${label}`)
        near(parseFloat(offset.marginLeft), active ? row.width * 0.25 : 0, `Offset ${label}`)
        equal(offset.order, active ? '13' : '0', `Ordering ${label}`)
        equal(utility.display, active ? 'flex' : 'none', `Display ${label}`)
        equal(utility.grow, active ? '1' : '0', `Flex growth ${label}`)
        equal(utility.marginTop, active ? '16px' : '0px', `Spacing ${label}`)
        equal(utility.textAlign, active ? 'center' : 'left', `Text alignment ${label}`)
        equal(auto.grow, '0', `Automatic column growth ${label}`)
        equal(auto.width < row.width, active, `Automatic column width ${label}`)
        near(mixed.width, row.width / (active ? 2 : width >= 768 ? 3 : 1), `Mixed columns ${label}`)
      }
    }
    await page.emulateMedia({ media: 'print' })
    await baseline.emulateMedia({ media: 'print' })
    await testUtilities(page, null, preserve, true)
    // WebKit can cache screen styles below display:none. Verify the live
    // switch first, then measure freshly rendered components in print.
    for (const target of [baseline, page]) {
      const navbars = await target.locator('.navbar').evaluateAll(nodes => nodes.every(nav => getComputedStyle(nav).display === 'none'))
      equal(navbars, true, 'All navbars are hidden in print')
      await target.locator('[data-components]').evaluateAll(nodes => {
        for (const node of nodes) {
          node.replaceWith(node.cloneNode(true))
        }
      })
    }
    equal(await readComponents(page), await readComponents(baseline), 'Components preserve print styles')
    equal(await containers(page), await containers(baseline), 'Containers preserve print styles')
    equal(await snapshot(page), await snapshot(baseline), `${filename}: original print styles`)
    const { printHidden, printVisible } = await measureGrid(page)
    equal(printHidden, 'none', 'Print hidden utility')
    equal(printVisible, 'block', 'Print visible utility')
  } finally {
    await context.close()
  }
}

async function testCustomStyles(browser, framework, filename) {
  const context = await browser.newContext()
  try {
    const baseline = await context.newPage()
    const page = await context.newPage()
    const html = `<!doctype html><style>${frameworkCss(framework, filename)}</style>${fixture()}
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
  testSelectorGuard()
  testSassImports()
  if (allVersions) {
    testOfficialSass()
  }
  const hashes = frameworkHashes(root)
  const reference = frameworkHashes(path.dirname(upstream.at(-1).dist))
  equal(Object.keys(hashes).sort(), [...Object.keys(reference), 'js/index.js'].sort(),
    'Framework files must match the locked Bootstrap package and the module entry')
  for (const [file, hash] of Object.entries(reference)) {
    // The repository's compiled plugins are checked against the release baseline separately.
    if (!file.startsWith('js/dist/')) {
      equal(hashes[file], hash, file + ' must match the locked Bootstrap source')
    }
  }
  execFileSync(process.execPath, [path.join(__dirname, 'build.js')], { stdio: 'inherit' })
  equal(frameworkHashes(root), hashes, 'Building the extensions leaves the framework unchanged')
  testBundle('css')
  testBundle('min.css')
  for (const framework of frameworks) {
    testBreakpointCoverage(framework, 'css')
    testBreakpointCoverage(framework, 'min.css')
  }
  for (const stylesheet of stylesheets) {
    for (const suffix of ['css', 'min.css']) {
      const css = fs.readFileSync(path.join(directory, `${stylesheet}.${suffix}`), 'utf8')
      equal(css.includes(`Bootstrap Custom v${version} for Bootstrap v4.6.2`), true, 'Extension and framework versions')
      equal(css.trimEnd().endsWith(`/*# sourceMappingURL=${stylesheet}.${suffix}.map */`), true, 'Matching source map URL')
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
  const count = await forEachBrowser(async browser => {
    for (const framework of frameworks) {
      console.log(`Using Bootstrap CSS from ${path.relative(root, framework)}`)
      for (const suffix of ['css', 'min.css']) {
        await test(browser, framework, `${name}.${suffix}`)
        await test(browser, framework, `${overlay}.${suffix}`)
        await test(browser, framework, `${bundle}.${suffix}`)
        await testCustomStyles(browser, framework, `${styles}.${suffix}`)
        await testAddons(browser, framework, directory, suffix, tiers, equal)
      }
    }
  })
  console.log(`Passed ${checks} checks across ${count} browser(s), ${widths.length} viewport widths, original styles and print.`)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
