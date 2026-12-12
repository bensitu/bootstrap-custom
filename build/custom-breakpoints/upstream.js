'use strict'

const assert = require('node:assert/strict')
const path = require('node:path')

// npm aliases keep the reference files independent of the local distribution.
module.exports = ['4.6.0', '4.6.1', '4.6.2'].map(version => {
  const manifest = require.resolve(`bootstrap-${version.replaceAll('.', '')}/package.json`)
  const pkg = require(manifest)
  assert.equal(pkg.name, 'bootstrap')
  assert.equal(pkg.version, version)
  return { version, dist: path.join(path.dirname(manifest), 'dist') }
})
