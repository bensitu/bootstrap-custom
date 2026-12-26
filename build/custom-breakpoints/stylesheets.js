'use strict'

// Use the same entry points for compilation, integrity hashes and regression tests.
const modules = [
  'breakpoints', 'overlay', 'styles', 'utilities', 'components', 'containers',
  'dialogs', 'forms', 'accordion', 'buttons', 'helpers', 'tables', 'loading'
].map(name => 'bootstrap-custom-' + name)

module.exports = ['bootstrap-custom', ...modules]
