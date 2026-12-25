'use strict'

const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { cssFiles, distributionFiles, checkDistribution } = require('./distribution')

const root = path.resolve(__dirname, '../..')
const sha256 = data => createHash('sha256').update(data).digest('hex')

function releaseNotes(version, changelog) {
  assert.match(version, /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/, 'Expected a stable extension version')
  const sections = changelog.replaceAll('\r\n', '\n').split(/^## /m).slice(1)
    .filter(section => !section.startsWith('[Unreleased]'))
  const heading = `[${version}]`
  assert.equal(sections.filter(section => section.startsWith(heading)).length, 1, `Expected one changelog section for ${version}`)
  const [title, ...lines] = sections[0].split('\n')
  assert.equal(title.replace(/ - \d{4}-\d{2}-\d{2}$/, ''), heading, 'Latest changelog entry must match the extension version')
  const notes = lines.join('\n').trim()
  assert.match(notes, /^- \S/m, 'Expected changelog entries for the release')
  return notes
}

function metadata() {
  const { name, version } = require('./package.json')
  const lock = require('./package-lock.json')
  assert.equal(name, 'bootstrap-custom-breakpoints-build')
  assert.equal(lock.version, version)
  assert.equal(lock.packages[''].version, version)
  checkDistribution(path.join(root, 'dist'))
  const manifest = require('../../dist/integrity.json')
  assert.equal(manifest.version, version)
  assert.deepEqual(Object.keys(manifest.files).sort(), [...cssFiles].sort(), 'Expected only extension CSS hashes')
  const notes = releaseNotes(version, fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8'))
  return { tag: `v${version}`, notes }
}

function archives(tag) {
  const prefix = `bootstrap-custom-${tag}`
  const example = ['examples/overlay.html', 'examples/overlay.css']
  const distribution = distributionFiles.map(file => 'dist/' + file)
  const overlay = distribution.filter(file => file.startsWith('dist/css/') && !file.startsWith('dist/css/bootstrap-custom-breakpoints.'))
  return [
    {
      name: `${prefix}-dist.zip`,
      directory: prefix,
      files: ['LICENSE', 'README.md', 'CHANGELOG.md', 'docs/extensions.md', 'demo', ...example, ...distribution, 'scss']
    },
    {
      name: `${prefix}-overlay.zip`,
      directory: `${prefix}-overlay`,
      files: ['LICENSE', ...example, 'demo/site.css', 'demo/logo.svg', ...overlay]
    }
  ]
}

function assets(directory, tag) {
  const files = archives(tag).map(({ name }) => ({ name, data: fs.readFileSync(path.join(directory, name)) }))
  const checksums = files.map(({ name, data }) => `${sha256(data)}  ${name}\n`).join('')
  return [...files, { name: 'SHA256SUMS.txt', data: Buffer.from(checksums) }]
}

function pack(directory, sha) {
  const { tag } = metadata()
  // Git records local wall time in ZIP headers. Use the same zone as the release runner.
  const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8', env: { ...process.env, TZ: 'UTC' } })
  assert.equal(git(['rev-parse', 'HEAD']).trim(), sha, 'Checkout must match the dispatched commit')
  fs.mkdirSync(directory)
  // The build must reproduce the tracked bytes before archiving the exact commit.
  for (const { name, directory: prefix, files } of archives(tag)) {
    git(['diff', '--exit-code', sha, '--', ...files])
    git(['archive', '--format=zip', `--prefix=${prefix}/`, '-o', path.resolve(directory, name), sha, '--', ...files])
  }
  const checksum = assets(directory, tag).at(-1)
  fs.writeFileSync(path.join(directory, checksum.name), checksum.data)
}

function verifiedAssets(directory, tag) {
  const files = assets(directory, tag)
  assert.deepEqual(fs.readdirSync(directory).sort(), files.map(file => file.name).sort(), 'Unexpected release assets')
  const checksum = files.at(-1)
  assert.ok(fs.readFileSync(path.join(directory, checksum.name)).equals(checksum.data), 'Release checksum mismatch')
  return files
}

if (require.main === module) {
  pack(process.argv[2], process.env.GITHUB_SHA)
}

module.exports = { metadata, pack, releaseNotes, sha256, verifiedAssets }
