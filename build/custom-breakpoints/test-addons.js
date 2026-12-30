'use strict'

const fs = require('node:fs')
const path = require('node:path')
const checkTheme = require('./theme-checks')
const { componentFixture, testComponents } = require('./test-components')

const addons = ['bootstrap-custom-utilities', 'bootstrap-custom-components', 'bootstrap-custom-containers']

const utilityFixture = `
  ${[2, 3, 4].map(n => `<div class="text-clamp-${n}" style="line-height:20px">A<br>B<br>C<br>D<br>E</div>`).join('')}
  <div style="width:300px">
    <div id="row" class="row g-2 gx-md-3 gy-xl-4 g-xxxl-0">
      <div class="col-6"><div class="row"><div class="col">Nested</div></div></div>
      <div class="col-6">B</div>
    </div>
    <div class="row no-gutters gx-4"><div id="flush" class="col">C</div></div>
    <div class="row g-4 gx-0 gy-1"><div class="col-6" id="axis">Spacing</div></div>
    <div class="row row-cols-auto row-cols-md-2">
      <div id="half" class="col-md-6 col-xl-3">A</div><div id="intrinsic" class="col-md-auto">B</div>
    </div>
    <div id="auto" class="row row-cols-auto row-cols-md-2 row-cols-xl-auto">
      <div class="col">A</div><div class="col">B</div>
    </div>
    <div class="ratio ratio-3x2"><div id="media"></div></div>
  </div>
  <div id="grid" class="d-grid d-md-flex d-xl-inline-grid d-xxl-none gap-2 gap-md-3 row-gap-xl-1"></div>
  <div id="stack" class="hstack gap-3 justify-content-evenly justify-content-md-between">
    <span>A</span><div class="vr"></div><span>B</span>
  </div>
  <div id="space" class="ms-2 ms-md-3 pe-1 pe-md-5"></div>
  <div id="logical" dir="rtl" class="ms-2 me-3 ps-1 pe-2 text-start text-md-center"></div>
  <div dir="rtl" style="width: 100px"><div id="direction" class="border-start border-primary float-start float-md-none"></div></div>
  <div id="fit" class="object-fit-contain object-fit-md-cover overflow-x-auto overflow-y-hidden"></div>
  <div id="type" class="fw-medium fw-md-semibold fst-italic text-decoration-underline lh-1 text-primary text-opacity-50"></div>
  <div id="pointer" class="cursor-grab pe-none opacity-75 shadow-inner position-absolute top-0 end-0 z-n1"></div>`

async function testUtilityClasses(page, equal) {
  const heights = await page.locator('[class^="text-clamp-"]').evaluateAll(nodes => nodes.map(node => node.offsetHeight))
  equal(heights, [40, 60, 80], 'Multi-line text stops at the requested number of lines')
  for (const width of [375, 768, 1200, 1400, 1600]) {
    await page.setViewportSize({ width, height: 850 })
    const result = await page.evaluate(() => {
      const read = (selector, ...keys) => {
        const style = getComputedStyle(document.querySelector(selector))
        return keys.map(key => style[key])
      }
      const [first, second] = document.querySelector('#row').children
      return {
        row: [first.offsetTop === second.offsetTop, ...read('#row', 'marginLeft', 'marginTop'),
          ...read('#row > .col-6', 'paddingRight', 'marginTop'), ...read('#row .row .col', 'paddingLeft'),
          ...read('#flush', 'paddingLeft')],
        auto: read('#auto > .col', 'flexBasis'),
        gutters: read('#axis', 'paddingLeft', 'marginTop'),
        columns: [...read('#half', 'flexBasis'), ...read('#intrinsic', 'flexBasis')],
        direction: [...read('#direction', 'borderRightColor', 'borderRightWidth'),
          document.querySelector('#direction').getBoundingClientRect().left],
        ratio: document.querySelector('#media').offsetHeight,
        grid: read('#grid', 'display', 'columnGap', 'rowGap'),
        stack: read('#stack', 'display', 'alignItems', 'justifyContent'),
        space: read('#space', 'marginLeft', 'paddingRight'),
        rtl: read('#logical', 'marginRight', 'marginLeft', 'paddingRight', 'paddingLeft', 'textAlign'),
        fit: read('#fit', 'objectFit', 'overflowX', 'overflowY'),
        type: read('#type', 'fontWeight', 'fontStyle', 'textDecorationLine', 'lineHeight', 'color'),
        pointer: read('#pointer', 'cursor', 'pointerEvents', 'opacity', 'top', 'right', 'zIndex'),
        shadow: read('#pointer', 'boxShadow')[0].includes('inset')
      }
    })
    const md = width >= 768
    const xl = width >= 1200
    const x = width >= 1600 ? 0 : md ? 8 : 4
    const y = width >= 1600 ? 0 : xl ? 24 : 8
    equal(result.row, [true, `${-x}px`, `${-y}px`, `${x}px`, `${y}px`, '15px', '0px'], 'Gutters preserve halves and nested rows')
    equal(result.auto, [md && !xl ? '50%' : 'auto'], 'Mixed automatic and numbered row columns')
    equal(result.gutters, ['0px', '4px'], 'Axis spacing overrides a larger two-axis gutter')
    equal(result.columns, [xl ? '25%' : md ? '50%' : 'auto', 'auto'], 'Explicit widths override automatic row columns')
    equal(result.direction, ['rgb(0, 123, 255)', '1px', md ? 0 : 99], 'Logical border colors and RTL float')
    equal(result.ratio, 200, '3:2 ratio')
    equal(result.grid, [width >= 1400 ? 'none' : xl ? 'inline-grid' : md ? 'flex' : 'grid',
      md ? '16px' : '8px', xl ? '4px' : md ? '16px' : '8px'], 'Mixed grid and original display cascade')
    equal(result.stack, ['flex', 'center', md ? 'space-between' : 'space-evenly'], 'Stack alignment')
    equal(result.space, md ? ['16px', '48px'] : ['8px', '4px'], 'Logical spacing changes at its own breakpoint')
    equal(result.rtl, ['8px', '16px', '4px', '8px', md ? 'center' : 'start'], 'Logical spacing in RTL')
    equal(result.fit, [md ? 'cover' : 'contain', 'auto', 'hidden'], 'Object fit and overflow')
    equal(result.type, [md ? '600' : '500', 'italic', 'underline', '16px', 'rgba(0, 123, 255, 0.5)'], 'Typography')
    equal(result.pointer, ['grab', 'none', '0.75', '0px', '0px', '-1'], 'Pointer and positioning')
    equal(result.shadow, true, 'Inset shadow')
  }
}

async function testContainers(page, equal) {
  const grid = '<div class="bc-grid bc-cols-sm-2 bc-cols-md-3 bc-cols-lg-6">' + '<div>Item</div>'.repeat(6) + '</div>'
  await page.locator('body').evaluate((body, sample) => {
    body.innerHTML = `<div class="bc-container" style="width:900px;--bc-gap:8px">
      ${sample}<div class="bc-container" id="inner" dir="rtl">
        ${sample}<div class="bc-stack bc-row-sm bc-column-lg">
          <button class="btn w-100 bc-w-md-auto bc-w-lg-100">Filter</button>
        </div></div></div>${sample}`
  }, grid)
  await page.setViewportSize({ width: 1200, height: 640 })
  const measure = width => page.evaluate(w => {
    const inner = document.querySelector('#inner')
    inner.style.width = w + 'px'
    const columns = [...document.querySelectorAll('.bc-grid')].map(el =>
      [...el.children].filter(child => child.offsetTop === el.firstElementChild.offsetTop).length)
    const stack = inner.querySelector('.bc-stack')
    return [columns, getComputedStyle(stack).flexDirection, getComputedStyle(stack).gap,
      stack.firstElementChild.offsetWidth === w]
  }, width)
  for (const width of [383, 384, 575, 576, 767, 768, 320]) {
    const columns = width < 384 ? 1 : width < 576 ? 2 : width < 768 ? 3 : 6
    equal(await measure(width), [[6, columns, 1], width >= 384 && width < 768 ? 'row' : 'column',
      '8px', width < 576 || width >= 768], 'Nested RTL container at ' + width)
  }
  await page.setViewportSize({ width: 375, height: 640 })
  equal(await measure(576), [[6, 3, 1], 'row', '8px', false], 'Container independent of viewport')
  await page.emulateMedia({ media: 'print' })
  equal(await page.locator('#inner .bc-grid').evaluate(el => getComputedStyle(el).display), 'block', 'Print ignores container grid')
}

async function testAddons(browser, framework, directory, suffix, tiers, equal) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  try {
    const css = fs.readFileSync(path.join(framework, 'bootstrap.' + suffix), 'utf8')
    const host = css + '\n.btn-xs { padding: 2px 5px; font-size: 11px; line-height: 1.2; border-radius: 1px; }'
    await checkTheme(page, 'Host styles', host, { checkButtons: true, suffix })
    const markup = `<!doctype html><style>${css}</style>${utilityFixture}${componentFixture}`
    await page.setContent(markup)
    const load = name => page.addStyleTag({ path: path.join(directory, name + '.' + suffix) })
    const utilities = await load(addons[0])
    await testUtilityClasses(page, equal)
    await page.emulateMedia({ media: 'print' })
    equal(await page.locator('#grid').evaluate(el => getComputedStyle(el).columnGap), 'normal', 'Print ignores gaps')
    await page.emulateMedia({ media: 'screen' })
    await utilities.evaluate(el => el.remove())
    const components = await load(addons[1])
    await testComponents(page, tiers, equal)
    await page.emulateMedia({ media: 'print' })
    equal(await page.locator('.skeleton-circle').evaluate(el => getComputedStyle(el).display), 'inline', 'Print ignores skeletons')
    await page.emulateMedia({ media: 'screen' })
    await components.evaluate(el => el.remove())
    await page.locator('body').evaluate((body, fixture) => {
      body.innerHTML = fixture
    }, componentFixture)
    for (const part of ['dialogs', 'forms', 'accordion', 'buttons', 'helpers', 'tables', 'loading']) {
      await load('bootstrap-custom-' + part)
    }
    await testComponents(page, tiers, equal)
    await load(addons[2])
    await testContainers(page, equal)
  } finally {
    await page.close()
  }
}

module.exports = { testAddons, addons }
