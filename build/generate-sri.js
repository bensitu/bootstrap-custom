#!/usr/bin/env node

'use strict'

const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const { version } = require('./custom-breakpoints/package.json')
// Extension-only CI jobs do not install the root development dependencies.
const { bootstrap } = require('../package.json').devDependencies
const stylesheets = require('./custom-breakpoints/stylesheets')

const dist = path.resolve(__dirname, '../dist')
const manifest = path.join(dist, 'integrity.json')
const assets = {
  css: ['bootstrap', 'bootstrap-grid', 'bootstrap-reboot', ...stylesheets],
  js: ['bootstrap', 'bootstrap.bundle']
}

// Hash the exact local bytes. The CDN URLs in config.yml use separate upstream hashes.
const files = {}
for (const [type, names] of Object.entries(assets)) {
  for (const name of names) {
    for (const suffix of ['', '.min']) {
      const file = `${type}/${name}${suffix}.${type}`
      const digest = crypto.createHash('sha384').update(fs.readFileSync(path.join(dist, file))).digest('base64')
      files[file] = `sha384-${digest}`
    }
  }
}

const json = `${JSON.stringify({ version, bootstrap, files }, null, 2)}\n`
if (process.argv.includes('--check')) {
  if (fs.readFileSync(manifest, 'utf8') !== json) {
    throw new Error('Local integrity hashes are stale. Run npm run release-sri after building the assets.')
  }
} else {
  fs.writeFileSync(manifest, json)
}

console.log(`Checked ${Object.keys(files).length} local assets for Bootstrap Custom v${version}.`)
