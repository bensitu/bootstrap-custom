'use strict'

function componentFixture(bp) {
  return `<section data-components="${bp}">
    <nav class="navbar navbar-expand-${bp}">
      <div class="container-${bp}">
        <button class="navbar-toggler" type="button">Toggle</button>
        <div class="collapse navbar-collapse">
          <div class="navbar-nav navbar-nav-scroll">
            <a class="nav-link" href="#">Link</a>
            <div class="dropdown-menu"></div>
          </div>
        </div>
      </div>
    </nav>
    <nav class="navbar navbar-expand-${bp}"><div class="container"><div class="collapse navbar-collapse show"></div></div></nav>
    <div class="table-responsive-${bp}">
      <table class="table table-bordered" style="min-width: 110%"><tbody><tr><td>Data</td></tr></tbody></table>
    </div>
    <div class="dropdown">
      <button type="button" data-toggle="dropdown" data-display="static">Menu</button>
      <div class="dropdown-menu dropdown-menu-${bp}-right"></div>
      <div class="dropdown-menu dropdown-menu-right dropdown-menu-${bp}-left"></div>
    </div>
    <ul class="list-group list-group-horizontal-${bp}">
      <li class="list-group-item">One</li>
      <li class="list-group-item active">Two</li>
      <li class="list-group-item">Three</li>
    </ul>
    <div class="modal-dialog modal-${bp}"><div class="modal-content">Content</div></div>
  </section>`
}

async function readComponents(page) {
  return page.locator('[data-components]').evaluateAll(sections => sections.map(section => {
    const read = (selector, ...keys) => {
      const style = getComputedStyle(section.querySelector(selector))
      return keys.map(key => style[key])
    }
    return {
      bp: section.dataset.components,
      navbar: read('.navbar', 'flexWrap', 'justifyContent'),
      container: read('.navbar > div', 'display', 'flexWrap', 'paddingLeft', 'paddingRight'),
      oldContainer: read('.container', 'display', 'flexWrap', 'paddingLeft', 'paddingRight'),
      collapse: read('.navbar-collapse', 'display', 'flexBasis'),
      open: read('.navbar-collapse.show', 'display'),
      toggler: read('.navbar-toggler', 'display'),
      links: read('.navbar-nav', 'flexDirection', 'overflowY'),
      link: read('.nav-link', 'paddingLeft', 'paddingRight'),
      menu: read('.navbar-nav .dropdown-menu', 'position'),
      table: read('[class^="table-responsive-"]', 'overflowX'),
      tableBorder: read('table', 'borderLeftWidth'),
      right: read('.dropdown .dropdown-menu', 'left', 'right'),
      left: read('.dropdown .dropdown-menu:last-child', 'left', 'right'),
      list: read('.list-group', 'flexDirection'),
      first: read('.list-group-item', 'borderTopRightRadius', 'borderBottomLeftRadius'),
      active: read('.list-group-item.active', 'marginLeft', 'marginTop'),
      last: read('.list-group-item:last-child', 'borderTopWidth', 'borderLeftWidth'),
      modal: read('.modal-dialog', 'maxWidth')
    }
  }))
}

function checkComponents(components, width, breakpoints, equal) {
  const maxWidths = { xxl: 1320, xxxl: 1540, xxxxl: 1800 }
  equal(components.length, Object.keys(breakpoints).length, 'Component fixture count')
  for (const item of components) {
    const { bp } = item
    const expanded = width >= breakpoints[bp]
    const label = `${bp} at ${width}px`
    // Chromium can serialize Bootstrap's flex-start as flow-start.
    const [wrap, alignment] = item.navbar
    equal(wrap, expanded ? 'nowrap' : 'wrap', `Navbar wrapping ${label}`)
    equal(alignment === 'flow-start' ? 'flex-start' : alignment, expanded ? 'flex-start' : 'space-between', `Navbar alignment ${label}`)
    equal(item.container, expanded ? ['flex', 'nowrap', '15px', '15px'] : ['flex', 'wrap', '0px', '0px'], `Navbar container ${label}`)
    equal(item.oldContainer, item.container, `Existing navbar container ${label}`)
    equal(item.collapse, expanded ? ['flex', 'auto'] : ['none', '100%'], `Navbar collapse ${label}`)
    equal(item.open, [expanded ? 'flex' : 'block'], `Open navbar ${label}`)
    equal(item.toggler[0] === 'none', expanded, `Navbar toggler ${label}`)
    equal(item.links, expanded ? ['row', 'visible'] : ['column', 'auto'], `Navbar scroll ${label}`)
    equal(item.link, expanded ? ['8px', '8px'] : ['0px', '0px'], `Navbar link ${label}`)
    equal(item.menu, [expanded ? 'absolute' : 'static'], `Navbar menu ${label}`)
    equal(item.table, [expanded ? 'visible' : 'auto'], `Table scroll ${label}`)
    equal(item.tableBorder, [expanded ? '1px' : '0px'], `Table border ${label}`)
    equal(item.right, expanded ? ['auto', '0px'] : ['0px', 'auto'], `Right dropdown ${label}`)
    equal(item.left, expanded ? ['0px', 'auto'] : ['auto', '0px'], `Left dropdown ${label}`)
    equal(item.list, [expanded ? 'row' : 'column'], `List direction ${label}`)
    equal(item.first, expanded ? ['0px', '4px'] : ['4px', '0px'], `List radius ${label}`)
    equal(item.active, expanded ? ['-1px', '0px'] : ['0px', '-1px'], `List active item ${label}`)
    equal(item.last, expanded ? ['1px', '0px'] : ['0px', '1px'], `List border ${label}`)
    const max = width >= 2000 ? 1800 : width >= 1600 ? 1540 : width >= 1400 ? 1320 :
      width >= 1200 ? 1140 : width >= 992 ? 800 : width >= 576 ? 500 : null
    equal(item.modal, [max ? Math.min(max, maxWidths[bp]) + 'px' : 'none'], `Modal width ${label}`)
  }
}

module.exports = { componentFixture, readComponents, checkComponents }
