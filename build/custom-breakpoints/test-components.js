'use strict'

const componentFixture = `
  <div class="modal d-block" id="full" tabindex="-1">
    <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable modal-fullscreen">
      <div class="modal-content"><div class="modal-header">Heading</div>
        <div class="modal-body"><div style="height: 1100px">Long body</div></div>
        <div class="modal-footer">Actions</div>
      </div>
    </div>
  </div>
  <div id="controls">
    <a class="visually-hidden-focusable focus-ring" href="#table">Skip</a>
    <button type="button" class="focus-ring" id="fixed" style="position:fixed">Action</button>
    <span class="visually-hidden">Loading</span>
    <div class="form-floating"><input id="name" class="form-control" placeholder=" "><label for="name">Name</label></div>
    <div class="form-floating"><select id="plan" class="custom-select"><option>A</option></select><label for="plan">Plan</label></div>
    <div class="form-floating"><textarea id="notes" class="form-control" rows="10" placeholder=" "></textarea><label for="notes">Notes</label></div>
    <div class="form-floating"><select id="multi" class="custom-select" multiple>
      <option>A</option><option>B</option><option>C</option><option>D</option></select><label for="multi">Options</label></div>
    <button class="btn btn-xs" type="button">Small</button>
    <div class="accordion-item" style="--bc-accordion-bg:#123;--bc-accordion-active-bg:#345">
      <button class="accordion-button" aria-expanded="false">Details</button>
    </div>
    <div class="btn-group btn-group-xl"><button class="btn" type="button">Large</button></div>
    <button class="btn btn-primary placeholder" id="loading" disabled>Loading</button>
    <div class="placeholder-glow"><span class="placeholder col-6"></span></div>
    <div class="placeholder-wave"><span class="skeleton skeleton-circle"></span></div>
    <ol class="list-group list-group-numbered"><li class="list-group-item">Entry</li></ol>
    <div style="position:fixed;right:0;top:0;width:200px;z-index:1080">
      <button id="behind" style="width:100%;height:50px">Action</button>
      <div class="toast-container" style="top:0"><div class="toast hide"><div class="toast-body">Message</div></div></div>
    </div>
  </div>
  <div id="scroll" style="width:350px;height:140px;overflow:auto">
    <table id="table" style="width:800px" class="table table-dark table-striped table-xs caption-top table-fixed table-nowrap
      table-sticky-header table-sticky-footer table-sticky-first-column table-sticky-last-column">
      <caption>Data</caption>
      <thead><tr><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th></tr></thead>
      <tbody>${'<tr><th>Row</th><td>A</td><td>B</td><td>C</td><td>D</td></tr>'.repeat(15)}</tbody>
      <tfoot><tr><td colspan="5">Summary</td></tr></tfoot>
    </table>
  </div>`

async function checkFullscreen(page, tiers, equal) {
  const dialog = page.locator('#full .modal-dialog')
  const measure = () => dialog.evaluate(node => {
    const body = node.querySelector('.modal-body')
    return [node.offsetWidth, node.offsetHeight, node.querySelector('.modal-content').offsetHeight,
      body.scrollHeight > body.clientHeight, getComputedStyle(body).overflowY]
  })
  const viewport = async width => {
    await page.setViewportSize({ width, height: 640 })
    await page.waitForFunction(w => window.innerWidth === w, width)
  }
  await viewport(1200)
  equal(await measure(), [1200, 640, 640, true, 'auto'], 'Unconditional fullscreen with scrolling body')
  for (const [name, min] of Object.entries(tiers)) {
    if (min === 0) {
      continue
    }
    await dialog.evaluate((el, bp) => {
      el.className = 'modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable modal-fullscreen-' + bp + '-down'
    }, name)
    await viewport(min - 1)
    equal(await measure(), [min - 1, 640, 640, true, 'auto'], 'Fullscreen below ' + name)
    await viewport(min)
    equal((await measure())[0], min >= 992 ? 800 : 500, 'Original modal size at ' + name)
  }
  await viewport(375)
  for (const variant of ['modal-fullscreen', 'modal-fullscreen-md-down']) {
    const result = await dialog.evaluate((el, mode) => {
      el.className = 'modal-dialog ' + mode
      el.querySelector('.modal-content').innerHTML = `<form>
        <div class="modal-header">Heading</div>
        <div class="modal-body"><div style="height:1300px"></div><input></div>
        <div class="modal-footer"><button type="submit">Save</button></div></form>`
      const body = el.querySelector('.modal-body')
      const button = el.querySelector('button')
      body.scrollTop = body.scrollHeight
      return [body.scrollTop > 0, body.querySelector('input').getBoundingClientRect().bottom <= body.getBoundingClientRect().bottom + 1,
        button.getBoundingClientRect().bottom <= window.innerHeight, getComputedStyle(body).overflowY]
    }, variant)
    equal(result, [true, true, true, 'auto'], variant + ' keeps wrapped form fields and submit button reachable')
  }
  await page.locator('#full').evaluate(el => el.remove())
}

async function checkControls(page, equal) {
  const style = (selector, property) => page.locator(selector).evaluate((el, key) => getComputedStyle(el)[key], property)
  const rows = await page.evaluate(() => ['notes', 'multi'].map(id => {
    const control = document.getElementById(id)
    const original = control.cloneNode(true)
    original.removeAttribute('id')
    document.body.append(original)
    const preserved = control.offsetHeight >= original.offsetHeight
    original.remove()
    return preserved
  }))
  equal(rows, [true, true], 'Floating labels preserve textarea rows and multiple select options')
  const label = 'label[for="name"]'
  equal(await style(label, 'fontSize'), '16px', 'Empty floating input')
  await page.locator('#name').focus()
  equal(await style(label, 'fontSize'), '13px', 'Focused floating input')
  await page.locator('#name').fill('Example')
  await page.locator('#name').blur()
  equal(await style(label, 'fontSize'), '13px', 'Populated floating input')
  equal(await style('label[for="plan"]', 'fontSize'), '13px', 'Select label stays raised')
  await page.locator('.form-floating').first().evaluate(node => node.style.setProperty('--bc-floating-color', '#123'))
  equal(await style(label, 'color'), 'rgb(17, 34, 51)', 'Local floating label color')
  equal(await style('.accordion-button', 'backgroundColor'), 'rgb(17, 34, 51)', 'Collapsed panel surface')
  await page.locator('.accordion-button').evaluate(node => node.setAttribute('aria-expanded', 'true'))
  equal(await style('.accordion-button', 'backgroundColor'), 'rgb(51, 68, 85)', 'Expanded panel surface')
  equal(await style('.btn-xs', 'fontSize'), '12px', 'Small button')
  equal(await style('.btn-group-xl .btn', 'fontSize'), '24px', 'Large button group')
  const small = page.locator('.btn-xs')
  const group = page.locator('.btn-group-xl')
  await small.evaluate(node => node.classList.add('bc-preserve-buttons'))
  await group.evaluate(node => node.classList.add('bc-preserve-buttons'))
  equal(await style('.btn-xs', 'fontSize'), '16px', 'Preserve an individual button')
  equal(await style('.btn-group-xl .btn', 'fontSize'), '16px', 'Preserve a button group')
  await small.evaluate(node => node.classList.remove('bc-preserve-buttons'))
  await group.evaluate(node => node.classList.remove('bc-preserve-buttons'))
  equal(await style('.toast-container', 'pointerEvents'), 'none', 'Toast container does not block its surroundings')
  equal(await style('.toast', 'display'), 'none', 'Bootstrap still hides dismissed toasts')
  const hits = await page.locator('.toast').evaluate(toast => {
    const results = ['', 'showing', 'show', 'hide'].map(state => {
      toast.className = 'toast ' + state
      const target = document.elementFromPoint(window.innerWidth - 50, 20)
      return toast.contains(target) ? 'toast' : target.id
    })
    toast.parentElement.parentElement.remove()
    return results
  })
  equal(hits, ['behind', 'toast', 'toast', 'behind'], 'Only visible toasts intercept pointer events')
  equal(await style('.visually-hidden', 'width'), '1px', 'Hidden description')
  equal(await style('.visually-hidden-focusable', 'width'), '1px', 'Skip link hidden at rest')
  await page.locator('.visually-hidden-focusable').focus()
  equal(await style('.visually-hidden-focusable', 'position'), 'static', 'Focused skip link is visible')
  equal(await style('.visually-hidden-focusable', 'outlineWidth'), '3px', 'Focus ring preserved')
  await page.locator('#fixed').focus()
  equal(await style('#fixed', 'position'), 'fixed', 'Focus must not move a fixed control')
  equal(await style('.skeleton-circle', 'height'), '48px', 'Circle skeleton')
  equal(await page.locator('.list-group-item').evaluate(el =>
    getComputedStyle(el, '::before').content.includes('bc-item')), true, 'Numbered list')
  const loading = page.locator('#loading')
  const buttonColor = await style('#loading', 'backgroundColor')
  await loading.evaluate(node => { node.disabled = false })
  equal(await style('#loading', 'backgroundColor'), buttonColor, 'Placeholder retains the button variant color')
  for (const motion of ['reduce', 'no-preference']) {
    await page.emulateMedia({ reducedMotion: motion })
    for (const [selector, animation] of [['.placeholder-glow .placeholder', 'glow'], ['.placeholder-wave', 'wave']]) {
      equal(await style(selector, 'animationName'), motion === 'reduce' ? 'none' : 'bc-placeholder-' + animation,
        'Motion preference for ' + animation)
    }
  }
}

async function checkStickyTable(page, equal) {
  const result = await page.locator('#scroll').evaluate(scroller => {
    scroller.scrollTo(200, 180)
    const rect = node => node.getBoundingClientRect()
    const box = rect(scroller)
    const head = scroller.querySelector('thead th')
    const first = scroller.querySelector('tbody th')
    const last = scroller.querySelector('tbody td:last-child')
    const foot = scroller.querySelector('tfoot td')
    return [
      Math.abs(rect(head).top - box.top) < 2, Math.abs(rect(first).left - box.left) < 2,
      Math.abs(rect(last).right - box.left - scroller.clientWidth) < 2,
      Math.abs(rect(foot).bottom - box.top - scroller.clientHeight) < 2,
      getComputedStyle(head).zIndex, getComputedStyle(first).backgroundColor !== getComputedStyle(head).backgroundColor,
      getComputedStyle(first).whiteSpace, getComputedStyle(first).paddingLeft, getComputedStyle(scroller.querySelector('caption')).captionSide
    ]
  })
  equal(result, [true, true, true, true, '3', true, 'nowrap', '6px', 'top'], 'Scrolled dark striped table')
  const nested = await page.locator('#table > tbody > tr:first-child > td:first-of-type').evaluate(cell => {
    cell.innerHTML = '<table class="table table-sticky-header"><thead><tr><th>Details</th></tr></thead></table>'
    const style = getComputedStyle(cell.querySelector('th'))
    return [style.position, style.color, style.backgroundColor]
  })
  equal(nested, ['sticky', 'rgb(33, 37, 41)', 'rgb(255, 255, 255)'], 'Nested sticky header ignores the outer stripe')
}

async function checkTableStates(page, equal) {
  const states = await page.evaluate(() => {
    const panel = document.createElement('div')
    panel.style.cssText = 'position:fixed;inset:0;overflow:auto;background:white;z-index:1080'
    panel.innerHTML = `<table class="table table-striped table-hover table-sticky-header table-sticky-first-column table-sticky-last-column">
      <thead><tr class="table-warning"><th>Left</th><th>Center</th><th>Right</th></tr></thead>
      <tbody>
        <tr class="table-danger"><td>A</td><td>B</td><td>C</td></tr>
        <tr><td class="table-success">A</td><td class="table-success">B</td><td>C</td></tr>
        <tr class="table-active"><td>A</td><td>B</td><td>C</td></tr>
        <tr><td><div class="dropdown"><button>Menu</button>
          <div class="dropdown-menu show"><button class="dropdown-item">Item</button></div>
        </div></td><td>B</td><td>C</td></tr>
        <tr><td>A</td><td>B</td><td>C</td></tr>
      </tbody></table>`
    document.body.append(panel)
    const bg = cell => getComputedStyle(cell).backgroundColor
    const [head, danger, success, active] = panel.querySelector('table').rows
    const reference = panel.querySelector('table').cloneNode(true)
    reference.className = 'table table-striped table-hover'
    panel.append(reference)
    const same = row => bg(row.cells[0]) === bg(reference.rows[row.rowIndex].cells[0])
    const item = panel.querySelector('.dropdown-item')
    const hit = () => {
      const box = item.getBoundingClientRect()
      return document.elementFromPoint(box.left + 10, box.top + box.height / 2) === item
    }
    const beforeFocus = hit()
    item.focus()
    const result = [same(head), same(danger), same(success), /^rgb\(/.test(bg(active.cells[0])),
      bg(active.cells[0]) !== 'rgb(255, 255, 255)', beforeFocus, hit()]
    panel.remove()
    return result
  })
  equal(states, [true, true, true, true, true, true, true], 'Sticky cells retain contextual colors and open menus stay clickable')
}

async function testComponents(page, tiers, equal) {
  await checkFullscreen(page, tiers, equal)
  await checkControls(page, equal)
  await checkStickyTable(page, equal)
  await checkTableStates(page, equal)
}

module.exports = { componentFixture, testComponents }
