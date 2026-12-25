'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const stylesheets = require('./stylesheets')

const cssFiles = stylesheets.flatMap(name => [`css/${name}.css`, `css/${name}.min.css`])
const distributionFiles = ['integrity.json', ...cssFiles.flatMap(file => [file, file + '.map'])]

// A stale framework build must not pass verification or enter a release archive.
function checkDistribution(directory) {
  const actual = fs.readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter(entry => !entry.isDirectory())
    .map(entry => {
      assert.ok(entry.isFile(), `Unexpected link in dist: ${entry.name}`)
      return path.relative(directory, path.join(entry.parentPath, entry.name)).split(path.sep).join('/')
    })
  assert.deepEqual(actual.sort(), [...distributionFiles].sort(), 'Unexpected or missing files in dist')
}

module.exports = { cssFiles, distributionFiles, checkDistribution }
