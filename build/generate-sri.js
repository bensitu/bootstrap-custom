#!/usr/bin/env node

'use strict'

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { version } = require('./custom-breakpoints/package.json')
// Extension-only CI jobs do not install the root development dependencies.
const { bootstrap } = require('../package.json').devDependencies
const { cssFiles, checkDistribution } = require('./custom-breakpoints/distribution')

const dist = path.resolve(__dirname, '../dist')
const manifest = path.join(dist, 'integrity.json')

// Hash the exact local bytes. Published CDN files have their own pinned digests.
const files = {}
for (const file of cssFiles) {
  const digest = crypto.createHash('sha384').update(fs.readFileSync(path.join(dist, file))).digest('base64')
  files[file] = `sha384-${digest}`
}

const json = `${JSON.stringify({ version, bootstrap, files }, null, 2)}\n`
if (process.argv.includes('--check')) {
  if (fs.readFileSync(manifest, 'utf8') !== json) {
    throw new Error('Local integrity hashes are stale. Run npm run release-sri after building the assets.')
  }
} else {
  fs.writeFileSync(manifest, json)
}

checkDistribution(dist)
console.log(`Checked ${cssFiles.length} extension stylesheets for Bootstrap Custom v${version}.`)
