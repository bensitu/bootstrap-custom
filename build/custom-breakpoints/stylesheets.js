'use strict'

// Use the same entry points for compilation, integrity hashes and regression tests.
module.exports = ['breakpoints', 'overlay', 'styles', 'utilities'].map(name => 'bootstrap-custom-' + name)
