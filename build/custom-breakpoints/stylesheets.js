'use strict'

// Use the same entry points for compilation, integrity hashes and regression tests.
module.exports = ['breakpoints', 'overlay', 'styles', 'utilities', 'components'].map(name => 'bootstrap-custom-' + name)
