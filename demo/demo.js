'use strict'

const $ = id => document.getElementById(id)
const presets = [
  ['XS', 375],
  ['SM', 576],
  ['MD', 768],
  ['LG', 992],
  ['XL', 1200],
  ['XXL', 1400],
  ['XXXL', 1600],
  ['XXXXL', 2000]
]
const itemCount = 12
const demos = {
  grid: {
    classes: 'row row-cols-1 row-cols-md-2 row-cols-xxl-3 row-cols-xxxl-4 row-cols-xxxxl-6',
    title: 'Grid',
    note: 'The grid shows 3 columns at XXL, 4 at XXXL and 6 at XXXXL.',
    items: Array.from({ length: itemCount }, (_, index) => {
      const number = String(index + 1).padStart(2, '0')
      return `<div class="col"><div class="tile">${number}</div></div>`
    }).join('')
  },
  width: {
    classes: 'w-100 w-xxl-75 w-xxxl-50 w-xxxxl-25',
    title: 'Width',
    note: 'The bar fills its container, then shrinks to 75% at XXL, 50% at XXXL and 25% at XXXXL.'
  },
  list: {
    classes: 'list-group list-group-horizontal-xxxl',
    title: 'List group',
    note: 'The list changes from a column to a row at 1600px.',
    labels: ['Plan', 'Design', 'Test', 'Launch']
  },
  gutters: {
    title: 'Gutters',
    sheet: 'utilities',
    classes: 'row row-cols-2 row-cols-md-3 g-2 g-md-3 g-xl-4',
    note: 'The horizontal and vertical gaps increase from 8px to 16px at MD and 24px at XL. Both grids use the same column count.',
    content: Array.from({ length: 6 }, (_, i) => `<div class="col"><div>${i + 1}</div></div>`)
  },
  stacks: {
    title: 'Stacks',
    sheet: 'utilities',
    classes: 'hstack flex-wrap gap-2 gap-md-3 gap-xl-4',
    note: 'The horizontal stack places items in a row with responsive gaps. Items wrap when the row runs out of space.',
    content: ['Plan', 'Design', 'Review'].map(label => `<div class="flex-fill">${label}</div>`)
  },
  cards: {
    title: 'Order cards',
    sheet: 'containers',
    classes: 'bc-grid bc-cols-sm-2 bc-cols-md-3',
    note: 'The same order cards appear in two panels. Each grid fits two columns at 24rem and three at 36rem of panel width. Try the XL and SM presets.',
    content: [['Open', 48], ['Packed', 32], ['Sent', 126]].map(([label, count]) =>
      `<div class="border rounded p-3">${label}<strong class="d-block">${count}</strong></div>`)
  },
  filters: {
    title: 'Order filters',
    sheet: 'containers',
    classes: 'bc-stack bc-row-md',
    tag: 'form',
    note: 'The reset button shares a row with the filter when the panel is at least 36rem wide. Try the SM and MD presets, then select an order status and reset it.',
    content: [
      '<select class="custom-select" aria-label="Order status">',
      '  <option>All orders</option>',
      '  <option>Open</option>',
      '  <option>Packed</option>',
      '  <option>Sent</option>',
      '</select>',
      '<button type="reset" class="btn btn-dark text-nowrap flex-shrink-0 w-100 bc-w-md-auto">Reset filters</button>'
    ]
  },
  labels: {
    title: 'Floating labels',
    sheet: 'forms',
    classes: 'form-floating',
    note: 'Focus the empty field or type in either preview. The floating label stays raised when the field has a value.',
    content: [
      '<input class="form-control" id="project" type="text" placeholder=" " value="Atlas">',
      '<label for="project">Project name</label>'
    ]
  },
  table: {
    title: 'Sticky header',
    sheet: 'tables',
    classes: 'table table-sticky-header mb-0',
    tag: 'table',
    note: 'Scroll either table. Both move together so you can see when the column headings leave the original view.',
    content: [
      '<thead class="thead-light">',
      '  <tr><th scope="col">Item</th><th scope="col">In stock</th><th scope="col">Reserved</th></tr>',
      '</thead>',
      '<tbody>',
      ...[
        ['Desk', 24, 3],
        ['Chair', 48, 12],
        ['Lamp', 36, 5],
        ['Shelf', 15, 4],
        ['Monitor', 28, 6],
        ['Keyboard', 42, 8],
        ['Mouse', 50, 11],
        ['Stand', 30, 5]
      ].map(([item, stock, reserved]) =>
        `  <tr><th scope="row">${item}</th><td>${stock}</td><td>${reserved}</td></tr>`),
      '</tbody>'
    ]
  }
}
const narrowScreen = window.matchMedia('(max-width: 520px)')
let ready = false
let mode = linkedDemo()
let pixels = initialWidth()
let widthSelected = false
let fit = true
let scheduled
let copyTimer
let snippet = ''
const panes = ['base', 'custom'].map(id => {
  const element = $(id)
  return {
    element,
    frame: element.querySelector('iframe'),
    viewport: element.querySelector('.window'),
    preview: element.querySelector('.preview')
  }
})

function linkedDemo() {
  const key = window.location.hash.slice(1)
  return Object.hasOwn(demos, key) ? key : 'grid'
}

function initialWidth() {
  return demos[mode].sheet && narrowScreen.matches ? 375 : 1600
}

function resetScroll() {
  for (const pane of panes) {
    pane.viewport.scrollTo(0, 0)
  }
}

function press(key, value) {
  document
    .querySelectorAll('[data-' + key + ']')
    .forEach(el => el.setAttribute('aria-pressed', String(el.dataset[key] === value)))
}

function exampleHTML(demo, compact) {
  const tag = mode === 'list' ? 'ul' : demo.tag || 'div'
  let lines = demo.content || ['Sample content']
  if (mode === 'grid') {
    lines = Array.from({ length: itemCount }, (_, i) => `<div class="col">${i + 1}</div>`)
  } else if (mode === 'list') {
    lines = demo.labels.map(label => `<li class="list-group-item flex-fill">${label}</li>`)
  }

  const content = compact ? ' … ' : `\n  ${lines.join('\n  ')}\n`
  const block = `<${tag} class="${demo.classes}">${content}</${tag}>`
  if (mode === 'cards') {
    const panel = (classes, title) => `  <div class="${classes}">
    <div class="bc-container">
      <h2 class="h5">${title}</h2>
      ${block.replaceAll('\n', '\n      ')}
    </div>
  </div>`
    return `<div class="row">
${panel('col-lg-8', 'Main panel')}
${panel('col-lg-4 mt-3 mt-lg-0', 'Sidebar')}
</div>`
  }

  if (mode === 'filters') {
    return `<div class="bc-container">
  ${block.replaceAll('\n', '\n  ')}
</div>`
  }

  if (mode === 'table') {
    return `<div class="table-responsive" style="max-height: 13rem" tabindex="0" role="region" aria-label="Inventory">
  ${block.replaceAll('\n', '\n  ')}
</div>`
  }

  if (mode === 'labels' && !compact) {
    return `${block}
<div class="form-floating mt-3">
  <input class="form-control" id="owner" type="text" placeholder=" ">
  <label for="owner">Owner</label>
</div>`
  }

  return block
}

function containerClasses(demo) {
  return demo.sheet ? 'container' : 'container container-xxl'
}

function markup(expanded) {
  const demo = demos[mode]
  const wrap = inner => `<div class="${containerClasses(demo)}">\n  ${inner.replaceAll('\n', '\n  ')}\n</div>`
  snippet = wrap(exampleHTML(demo, false))
  const shown = expanded ? snippet : wrap(exampleHTML(demo, true))
  const start = shown.indexOf(demo.classes)
  const highlight = document.createElement('em')
  highlight.textContent = demo.classes
  $('markup').replaceChildren(shown.slice(0, start), highlight, shown.slice(start + demo.classes.length))
  $('sheet').textContent = `bootstrap-custom-${demo.sheet || 'overlay'}.min.css`
  $('expand').setAttribute('aria-expanded', String(expanded))
  $('expand').textContent = expanded ? 'Collapse HTML' : 'Show full HTML'
  $('copyLabel').textContent = 'Copy HTML'
}

// Keep interactions local to the two previews. Copied HTML contains only the initial values.
function pairExamples() {
  const roots = panes.map(({ frame }) => frame.contentDocument.getElementById('example'))
  switch (mode) {
    case 'labels': {
      roots.forEach((root, i) => {
        for (const input of root.querySelectorAll('input')) {
          const other = roots[1 - i].querySelector('#' + input.id)
          input.addEventListener('input', () => {
            other.value = input.value
          })
        }
      })

      break
    }

    case 'filters': {
      const fields = roots.map(root => root.querySelector('select'))
      fields.forEach((field, i) => {
        const other = fields[1 - i]
        field.addEventListener('change', () => {
          other.value = field.value
        })
        field.form.addEventListener('reset', () => {
          other.selectedIndex = 0
        })
      })

      break
    }

    case 'table': {
      const regions = roots.map(root => root.firstElementChild)
      regions.forEach((region, i) => {
        const row = region.querySelector('tbody tr:nth-child(2)')
        region.scrollTop = row.getBoundingClientRect().top - region.querySelector('table').getBoundingClientRect().top
        region.addEventListener('scroll', () => {
          const other = regions[1 - i]
          if (other.scrollTop !== region.scrollTop) {
            other.scrollTop = region.scrollTop
          }

          schedule()
        })
      })

      break
    }
  // No default
  }
}

function render() {
  press('demo', mode)
  if (!ready) {
    return
  }

  const demo = demos[mode]
  const selected = demo.classes
  let html = exampleHTML(demo, false)
  if (mode === 'grid') {
    html = '<div id="tiles" class="' + selected + '">' + demo.items + '</div>'
  }

  if (mode === 'width') {
    html =
      '<div class="barTitle">Reference width</div><div class="track"><div class="w-100">100%</div></div><div class="barTitle">Responsive width</div><div class="track"><div id="bar" class="' +
      selected +
      '">—</div></div>'
  }

  if (mode === 'list') {
    const items = demo.labels.map((label, i) => `
      <li class="list-group-item flex-fill">
        <span class="step">0${i + 1}</span>
        <span>${label}</span>
      </li>`)
    html = `<ul class="${selected}">${items.join('')}</ul>`
  }

  for (const { frame, element } of panes) {
    const root = frame.contentDocument.getElementById('example')
    frame.contentDocument.documentElement.dataset.sample = mode
    root.className = containerClasses(demo)
    root.innerHTML = html
    frame.title = (element.id === 'base' ? 'Bootstrap 4.6.2' : 'Bootstrap Custom') + ' ' + demo.title
  }

  update()
  pairExamples()
  resetScroll()
  markup(false)
}

function readLayout({ frame, element }) {
  const doc = frame.contentDocument
  const root = doc.getElementById('example')
  const style = frame.contentWindow.getComputedStyle(doc.documentElement)
  const active = presets.filter(([name]) => {
    const min = style.getPropertyValue('--breakpoint-' + name.toLowerCase())
    return parseFloat(min) <= pixels
  }).pop()
  const layout = {
    tier: active[0],
    width: root.offsetWidth,
    height: root.offsetHeight,
    total: doc.getElementById('surface').offsetHeight
  }

  switch (mode) {
    case 'grid': {
      const cells = [...doc.getElementById('tiles').children]
      const columns = cells.filter(cell => cell.offsetTop === cells[0].offsetTop).length
      layout.rows = new Set(cells.map(cell => cell.offsetTop)).size
      layout.items = cells.length
      layout.label = `${columns} ${columns === 1 ? 'column' : 'columns'} · ${layout.rows} rows`

      break
    }

    case 'width': {
      const bar = doc.getElementById('bar')
      const track = bar.parentNode.getBoundingClientRect().width
      const { width } = bar.getBoundingClientRect()
      const percent = Math.round(100 * width / track)
      bar.textContent = percent + '%'
      layout.free = Math.round(track - width)
      layout.label = `${percent}% · ${Math.round(width)}px bar`

      break
    }

    case 'list': {
      layout.horizontal = frame.contentWindow.getComputedStyle(root.firstElementChild).flexDirection === 'row'
      layout.items = root.firstElementChild.childElementCount
      layout.label = `${layout.horizontal ? 'Horizontal' : 'Vertical'} · ${layout.height}px tall`

      break
    }

    case 'gutters': {
      const cells = [...root.querySelectorAll('.col > div')].map(cell => cell.getBoundingClientRect())
      const nextRow = cells.find(cell => cell.top > cells[0].top)
      const across = Math.round(cells[1].left - cells[0].right)
      layout.gap = Math.round(nextRow.top - cells[0].bottom)
      layout.label = `${across}px across · ${layout.gap}px down`

      break
    }

    case 'stacks': {
      const stack = root.firstElementChild
      layout.rows = new Set([...stack.children].map(cell => cell.offsetTop)).size
      const gap = parseFloat(frame.contentWindow.getComputedStyle(stack).columnGap) || 0
      layout.label = `${layout.rows} ${layout.rows === 1 ? 'row' : 'rows'} · ${gap}px gap`

      break
    }

    case 'cards': {
      const [main, sidebar] = [...root.querySelectorAll('.bc-grid')].map(grid =>
        [...grid.children].filter(cell => cell.offsetTop === grid.firstElementChild.offsetTop).length)
      layout.label = `Columns · Main ${main} · Sidebar ${sidebar}`
      layout.main = main
      layout.sidebar = sidebar

      break
    }

    case 'filters': {
      const select = root.querySelector('select').getBoundingClientRect()
      const button = root.querySelector('button').getBoundingClientRect()
      layout.horizontal = button.top < select.bottom
      layout.label = layout.horizontal ? 'One row' : 'Stacked controls'
      layout.gap = Math.round(button.top - select.bottom)

      break
    }

    case 'labels': {
      const label = root.querySelector('label').getBoundingClientRect()
      const field = root.querySelector('input').getBoundingClientRect()
      layout.inside = label.top < field.bottom
      layout.label = layout.inside ? 'Labels inside fields' : 'Labels below fields'

      break
    }

    case 'table': {
      const { top } = root.firstElementChild.getBoundingClientRect()
      const header = root.querySelector('thead th').getBoundingClientRect()
      layout.visible = header.bottom > top + 1
      layout.label = layout.visible ? 'Header visible' : 'Header out of view'

      break
    }
  // No default
  }

  element.querySelector('.badge').textContent = layout.tier
  element.querySelector('.stats').textContent = `${layout.width}px container · ${layout.label}`
  return layout
}

function compareLayouts(original, overlay) {
  const wider = overlay.width - original.width
  let result = wider ? `${wider}px wider container` : 'Same layout at this width'
  if (mode === 'grid' && overlay.rows < original.rows) {
    result = `${original.rows - overlay.rows} fewer rows for ${overlay.items} items`
  } else if (mode === 'width' && overlay.free > original.free) {
    result = `${overlay.free}px available beside the bar`
  } else if (mode === 'list' && overlay.horizontal !== original.horizontal) {
    result = `${overlay.items} list items in one row`
  } else if (mode === 'gutters') {
    result = `Row gap from ${original.gap}px to ${overlay.gap}px`
  } else if (mode === 'stacks') {
    result = `${original.rows} rows to ${overlay.rows} ${overlay.rows === 1 ? 'row' : 'rows'}`
  }

  return result
}

function compare(original, overlay) {
  let result = compareLayouts(original, overlay)
  if (mode === 'cards' && overlay.main > original.main) {
    result = overlay.main === overlay.sidebar ? `${overlay.main} columns in each panel` : `${overlay.main} columns beside ${overlay.sidebar}`
  } else if (mode === 'filters') {
    result = overlay.horizontal ? 'Filter and reset in one row' : `${overlay.gap}px between controls`
  } else if (mode === 'labels' && overlay.inside) {
    result = 'Labels float on focus or input'
  } else if (mode === 'table') {
    result = original.visible === overlay.visible ? 'Scroll to compare headers' : 'Column headings stay visible'
  }

  const { view } = $('stage').dataset
  const current = view === 'base' ? original : overlay
  press('preset', overlay.tier)
  const summary = view === 'compare' ? result : `${pixels}px viewport`
  if ($('measure').textContent !== summary) {
    $('measure').textContent = summary
  }

  $('tier').textContent = current.tier + ' · ' + pixels + 'px'
  $('explain').textContent = view === 'base' && !demos[mode].sheet ?
    'Bootstrap 4.6.2 uses XL from 1200px up. Its container has a maximum width of 1140px.' :
    demos[mode].note
}

function measure() {
  if (!ready) {
    return
  }

  // Wait for both browsing contexts to apply the requested viewport width.
  if (panes.some(pane => pane.frame.contentWindow.innerWidth !== pixels)) {
    schedule()
    return
  }

  const [original, overlay] = panes.map(readLayout)
  compare(original, overlay)
  const visible = panes.find(pane => !pane.element.inert)
  const scale = fit ? Math.min(1, visible.viewport.clientWidth / pixels) : 1
  const heights = [original.total, overlay.total]
  panes.forEach(({ frame, preview }, i) => {
    frame.height = heights[i]
    frame.style.transform = `scale(${scale})`
    preview.style.width = pixels * scale + 'px'
    preview.style.height = Math.ceil(heights[i] * scale) + 'px'
  })

  const delta = original.height - overlay.height
  const difference = $('difference')
  difference.hidden = $('stage').dataset.view !== 'compare' || !fit || delta * scale < 36
  difference.textContent = `${delta}px less vertical space`
  const zoom = Math.round(scale * 100)
  $('zoom').textContent = fit ? zoom + '% ↗' : 'Fit'
  $('zoom').setAttribute('aria-label', fit ? `Preview at ${zoom}%. Show actual size` : 'Fit to width')
  $('zoom').setAttribute('aria-pressed', String(!fit))
}

function schedule() {
  cancelAnimationFrame(scheduled)
  scheduled = requestAnimationFrame(measure)
}

function update() {
  for (const { frame } of panes) {
    frame.width = pixels
  }

  $('slider').value = pixels
  $('px').value = pixels
  $('slider').style.setProperty('--pct', ((pixels - 320) / 2240) * 100 + '%')
  $('slider').setAttribute('aria-valuetext', pixels + ' pixels')
  $('less').disabled = pixels === 320
  $('more').disabled = pixels === 2560
  schedule()
}

function resizeToWidth(v) {
  if (Number.isFinite(v)) {
    widthSelected = true
    pixels = Math.max(320, Math.min(2560, Math.round(v)))
  }

  update()
}

presets.forEach(([name, n], i) => {
  const button = document.createElement('button')
  button.dataset.preset = name
  button.className = i >= 5 ? 'extra' : ''
  const size = document.createElement('small')
  size.textContent = String(n)
  button.append(name, size)
  button.setAttribute('aria-label', name + ' ' + n + 'px')
  button.addEventListener('click', () => resizeToWidth(n))
  $('presets').append(button)
})
$('less').addEventListener('click', () => resizeToWidth(pixels - 1))
$('more').addEventListener('click', () => resizeToWidth(pixels + 1))
$('slider').addEventListener('input', e => resizeToWidth(e.target.valueAsNumber))
$('px').addEventListener('change', e => resizeToWidth(e.target.valueAsNumber))
$('px').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.target.blur()
  }
})
$('zoom').addEventListener('click', () => {
  fit = !fit
  resetScroll()
  schedule()
})
$('help').addEventListener('click', () => $('guide').showModal())
$('expand').addEventListener('click', () => markup($('expand').getAttribute('aria-expanded') !== 'true'))

for (const button of document.querySelectorAll('[data-mode]')) {
  button.addEventListener('click', () => {
    const view = button.dataset.mode
    press('mode', view)
    $('stage').dataset.view = view
    for (const { element } of panes) {
      element.inert = view !== 'compare' && element.id !== view
    }

    resetScroll()
    schedule()
  })
}

for (const button of document.querySelectorAll('[data-demo]')) {
  button.addEventListener('click', () => {
    window.location.hash = button.dataset.demo
  })
}

window.addEventListener('hashchange', () => {
  mode = linkedDemo()
  if (!widthSelected) {
    pixels = initialWidth()
  }

  render()
})

narrowScreen.addEventListener('change', () => {
  if (!widthSelected) {
    pixels = initialWidth()
    update()
  }
})

$('copy').addEventListener('click', async () => {
  if (!ready) {
    return
  }

  clearTimeout(copyTimer)
  let ok = false
  try {
    await navigator.clipboard.writeText(snippet)
    ok = true
  } catch {
    const field = document.createElement('textarea')
    field.value = snippet
    field.style.cssText = 'position:fixed;left:-10000px;top:0'
    document.body.append(field)
    field.select()
    try {
      // Keep the synchronous fallback for contexts without clipboard permission.
      ok = document.execCommand('copy')
    } catch {}

    field.remove()
    $('copy').focus()
  }

  if (!ok) {
    markup(true)
    getSelection().selectAllChildren($('markup'))
  }

  $('copyLabel').textContent = ok ? 'Copied' : 'Selected. Copy manually.'
  copyTimer = setTimeout(() => {
    $('copyLabel').textContent = 'Copy HTML'
  }, 2200)
})

// The original frame receives only the official Bootstrap stylesheet.
function loadFrame({ element, frame }) {
  const assets = $('assets').cloneNode(true)
  if (element.id === 'base') {
    assets.content.querySelectorAll('[data-extension]').forEach(link => link.remove())
  }

  return new Promise((resolve, reject) => {
    frame.addEventListener('load', () => {
      const doc = frame.contentDocument
      if (!doc || !doc.getElementById('example')) {
        return
      }

      // WebKit can fire load before applying the styles. Check the actual
      // breakpoints from the parent, even when the frame is off screen.
      const styles = [...doc.querySelectorAll('link[rel=stylesheet]')]
      const deadline = performance.now() + 3000
      const checkStyles = () => {
        const css = frame.contentWindow.getComputedStyle(doc.documentElement)
        const hasBase = css.getPropertyValue('--breakpoint-xl')
        const hasOverlay = css.getPropertyValue('--breakpoint-xxl')
        if (hasBase && (element.id === 'base' || hasOverlay) && styles.every(link => link.sheet)) {
          resolve()
        } else if (performance.now() < deadline) {
          requestAnimationFrame(checkStyles)
        } else {
          reject(new Error('Missing preview styles'))
        }
      }

      requestAnimationFrame(checkStyles)
    })
    frame.srcdoc = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Preview</title>
      ${assets.innerHTML}</head><body>${$('surface').innerHTML}</body></html>`
  })
}

new ResizeObserver(schedule).observe($('stage'))
$('copy').disabled = true
update()
Promise.all(panes.map(loadFrame)).then(() => {
  ready = true
  $('copy').disabled = false
  $('expand').disabled = false
  render()
}, () => {
  // Firefox may restore a button's enabled state across reloads.
  $('copy').disabled = true
  $('expand').disabled = true
  $('measure').textContent = 'CSS unavailable'
  $('explain').textContent = 'Check your connection to jsDelivr and the paths to the extension stylesheets, then reload this page.'
})
