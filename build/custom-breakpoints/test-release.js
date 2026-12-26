'use strict'

const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { test, after } = require('node:test')
const { output, stageHTML } = require('./pages')
const draft = require('./draft-release')
const { checkDistribution } = require('./distribution')
const { metadata, pack, releaseNotes, sha256, verifiedAssets } = require('./release-package')

const { tag } = metadata()
const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: __dirname, encoding: 'utf8' }).trim()
const context = { repo: { owner: 'example', repo: 'bootstrap-custom' }, ref: 'refs/heads/main', sha, serverUrl: 'https://github.com' }
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-custom-test-'))
const directory = path.join(temp, 'release')
after(() => fs.rmSync(temp, { recursive: true, force: true }))
pack(directory, sha)
const files = verifiedAssets(directory, tag)

test('report the source page and missing asset before writing HTML', () => {
  const page = path.join(output, 'examples/overlay.html')
  assert.throws(() => stageHTML('<link href="../site.cs">', page, 'examples/overlay.html'),
    /Missing or unlisted Pages asset in examples\/overlay.html: \.\.\/site.cs/)
  assert.throws(() => stageHTML('<script src="../../app.js"></script>', page, 'examples/overlay.html'),
    /Invalid Pages reference/)
})

test('pack only distributable files from the exact commit', () => {
  assert.throws(() => pack(directory, 'invalid'), /dispatched commit/)
  const entries = name => {
    const args = process.platform === 'win32' ? ['tar', '-tf'] : ['unzip', '-Z1']
    return execFileSync(args[0], [args[1], path.join(directory, name)], { encoding: 'utf8' })
      .trim().split(/\r?\n/).filter(entry => !entry.endsWith('/'))
  }
  const prefix = `bootstrap-custom-${tag}`
  const overlay = entries(`${prefix}-overlay.zip`)
  const overlayPrefix = `${prefix}-overlay/`
  const modules = ['overlay', 'styles', 'utilities', 'components', 'containers', 'dialogs', 'forms', 'accordion', 'buttons', 'helpers', 'tables', 'loading']
  const sheets = ['bootstrap-custom', ...modules.map(name => 'bootstrap-custom-' + name)]
  const example = ['examples/overlay.html', 'examples/overlay.css', 'demo/site.css', 'demo/logo.svg']
  const expected = ['LICENSE', ...example, ...sheets.flatMap(name =>
    ['css', 'min.css', 'css.map', 'min.css.map'].map(suffix => `dist/css/${name}.${suffix}`))]
  assert.deepEqual(overlay.sort(), expected.map(name => overlayPrefix + name).sort())
  const full = entries(`${prefix}-dist.zip`)
  const root = path.resolve(__dirname, '../..')
  const sass = execFileSync('git', ['ls-tree', '-r', '--name-only', sha, '--', 'scss'], { cwd: root, encoding: 'utf8' })
    .trim().split(/\r?\n/).filter(file => file.endsWith('.scss'))
  const { files: manifest } = require('../../dist/integrity.json')
  const allSheets = ['bootstrap-custom-breakpoints', ...sheets]
  const css = allSheets.flatMap(name =>
    ['css', 'min.css'].map(suffix => `css/${name}.${suffix}`))
  assert.deepEqual(Object.keys(manifest).sort(), css.sort())
  const distribution = css.flatMap(file => [`dist/${file}`, `dist/${file}.map`])
  const expectedFull = [
    'LICENSE', 'README.md', 'CHANGELOG.md', 'docs/extensions.md', ...example,
    'demo/index.html', 'demo/demo.css', 'demo/demo.js', 'dist/integrity.json', ...distribution, ...sass
  ]
  assert.deepEqual(full.sort(), expectedFull.map(file => `${prefix}/${file}`).sort())
  for (const name of allSheets) {
    assert.ok(sass.includes(`scss/${name}.scss`))
  }
  const copy = path.join(temp, 'tampered')
  fs.cpSync(directory, copy, { recursive: true })
  fs.appendFileSync(path.join(copy, files[0].name), 'bad')
  assert.throws(() => verifiedAssets(copy, tag), /checksum mismatch/)
})

test('reject stale framework files and incomplete extension builds', () => {
  const directory = path.join(temp, 'dist')
  fs.cpSync(path.resolve(__dirname, '../../dist'), directory, { recursive: true })
  checkDistribution(directory)
  fs.mkdirSync(path.join(directory, 'js'), { recursive: true })
  for (const extra of ['css/bootstrap.min.css', 'js/bootstrap.bundle.js', 'js/bootstrap.js.map']) {
    const file = path.join(directory, extra)
    fs.writeFileSync(file, '')
    assert.throws(() => checkDistribution(directory), /Unexpected or missing files/)
    fs.unlinkSync(file)
  }
  fs.unlinkSync(path.join(directory, 'css/bootstrap-custom.min.css.map'))
  assert.throws(() => checkDistribution(directory), /Unexpected or missing files/)
})

test('ZIPs and checksums do not depend on the time zone of the packaging host', () => {
  for (const TZ of ['UTC', 'JST-9']) {
    const output = path.join(temp, TZ)
    execFileSync(process.execPath, [require.resolve('./release-package'), output],
      { env: { ...process.env, TZ, GITHUB_SHA: sha } })
    assert.deepEqual(verifiedAssets(output, tag).map(file => sha256(file.data)), files.map(file => sha256(file.data)))
  }
})

test('take only the latest matching stable changelog section', () => {
  const notes = '## [1.3.0] - 2026-12-13\r\n\r\n### Added\r\n\r\n- Example\r\n'
  assert.equal(releaseNotes('1.3.0', '## [Unreleased]\n' + notes + '## [1.2.0]\n- Previous'), '### Added\n\n- Example')
  assert.throws(() => releaseNotes('1.2.0', notes + '## [1.2.0]\n- Old'), /Latest changelog/)
  assert.throws(() => releaseNotes('1.3.0', notes + notes), /one changelog/)
  assert.throws(() => releaseNotes('1.3.0', '## [1.3.0]\n### Added'), /Expected changelog/)
  assert.throws(() => releaseNotes('01.3.0', notes), /stable extension version/)
})

// Simulate the GitHub REST endpoints. No token or network is used.
function repository() {
  const state = { main: sha, assets: [], writes: 0 }
  let next = 0
  const repos = {
    listReleases: () => state.release ? [state.release] : [],
    listReleaseAssets: () => state.assets,
    getRelease: () => ({ data: state.release }),
    createRelease: params => {
      assert.ok(!state.release, 'Do not duplicate an existing draft')
      assert.equal(params.draft, true)
      state.writes++
      state.release = { id: 1, ...params }
      return { data: state.release }
    },
    updateRelease: params => {
      assert.equal(params.tag_name, tag)
      assert.equal(params.draft, true)
      assert.equal(params.release_id, state.release.id)
      state.writes++
      Object.assign(state.release, params)
    },
    uploadReleaseAsset: ({ name, data }) => {
      assert.ok(!state.assets.some(asset => asset.name === name))
      if (state.failUpload === name) {
        throw new Error('Upload interrupted')
      }
      state.writes++
      const asset = { id: ++next, name, state: 'uploaded', digest: `sha256:${sha256(data)}` }
      state.assets.push(asset)
      state.afterUpload?.(asset)
      return { data: asset }
    },
    deleteReleaseAsset: params => {
      state.writes++
      state.assets = state.assets.filter(asset => asset.id !== params.asset_id)
    },
    updateReleaseAsset: params => {
      state.writes++
      state.assets.find(asset => asset.id === params.asset_id).name = params.name
    }
  }
  const git = {
    getRef: ({ ref }) => {
      const object = ref === 'heads/main' ? { sha: state.main } : state.tag
      if (!object) {
        throw Object.assign(new Error('Tag unavailable'), { status: state.status || 404 })
      }
      return { data: { object } }
    },
    getTag: () => ({ data: { object: { type: 'commit', sha } } })
  }
  state.run = () => draft({ rest: { git, repos }, paginate: fn => structuredClone(fn()) }, context, directory)
  return state
}

test('create a pinned draft, accept matching annotated tags and avoid duplicate writes', async () => {
  const mock = repository()
  mock.tag = { type: 'tag', sha: 'annotated' }
  const release = await mock.run()
  assert.equal(release.name, tag)
  assert.equal(release.target_commitish, sha)
  assert.ok(release.draft)
  assert.deepEqual(mock.assets.map(asset => asset.name), files.map(file => file.name))
  const { writes } = mock
  release.body = release.body.replaceAll('\n', '\r\n')
  await mock.run()
  assert.equal(mock.writes, writes)
  mock.assets.push({ name: 'manual.txt' })
  await assert.rejects(mock.run(), /additional attachments/)
  assert.equal(mock.writes, writes)
})

test('restore a generated placeholder tag in place without rewriting matching attachments', async () => {
  const mock = repository()
  await mock.run()
  const original = structuredClone(mock.assets)
  mock.release.tag_name = 'untagged-abc123'
  const id = mock.release.id
  const result = await mock.run()
  assert.equal(result.id, id)
  assert.equal(result.tag_name, tag)
  assert.equal(result.target_commitish, sha)
  assert.ok(result.draft)
  assert.deepEqual(mock.assets, original)
  mock.release.tag_name = 'custom-maintainer-tag'
  await assert.rejects(mock.run(), /renamed/)
  mock.release.tag_name = 'untagged-def456'
  mock.release.body = 'Edited by hand'
  const { writes } = mock
  await assert.rejects(mock.run(), /manual or edited/)
  assert.equal(mock.writes, writes)
})

test('reject the wrong branch, stale run, tag conflicts, API failures and human edits', async () => {
  await assert.rejects(draft(null, { ...context, ref: 'refs/heads/topic' }, directory), /main/)
  const mock = repository()
  mock.main = 'newer'
  await assert.rejects(mock.run(), /main has moved/)
  mock.main = sha
  mock.tag = { type: 'commit', sha: 'other' }
  await assert.rejects(mock.run(), /different commit/)
  mock.tag = null
  mock.status = 403
  await assert.rejects(mock.run(), /Tag unavailable/)
  mock.status = 404
  mock.release = { tag_name: tag, draft: false }
  await assert.rejects(mock.run(), /published/)
  mock.release = { tag_name: tag, draft: true, name: tag, body: 'Manual notes' }
  await assert.rejects(mock.run(), /manual or edited/)
  assert.equal(mock.writes, 0)
})

test('preserve prior files on upload failure and resume the same draft', async () => {
  const mock = repository()
  await mock.run()
  mock.release.target_commitish = 'older'
  mock.assets.forEach(asset => { asset.digest = 'sha256:older' })
  const original = structuredClone(mock.assets)
  mock.failUpload = files[1].name + '.pending'
  await assert.rejects(mock.run(), /interrupted/)
  assert.deepEqual(mock.assets.slice(0, 3), original)
  assert.ok(mock.release.draft)
  mock.failUpload = null
  await mock.run()
  assert.equal(mock.release.target_commitish, sha)
  assert.equal(mock.release.name, tag)
  assert.equal(mock.assets.length, 3)
  assert.ok(mock.assets.every(asset => !asset.name.endsWith('.pending')))
  mock.release.body += '\nEdited after generation'
  await assert.rejects(mock.run(), /manual or edited/)
})

test('stop before replacing attachments if main moves or an upload has the wrong digest', async () => {
  const mock = repository()
  await mock.run()
  mock.assets[0].digest = 'sha256:older'
  const original = structuredClone(mock.assets)
  mock.afterUpload = asset => { asset.digest = 'sha256:corrupt' }
  await assert.rejects(mock.run(), /integrity check/)
  assert.deepEqual(mock.assets.slice(0, files.length), original)
  mock.afterUpload = () => { mock.main = 'newer' }
  await assert.rejects(mock.run(), /main has moved/)
  assert.deepEqual(mock.assets.slice(0, files.length), original)
  mock.main = sha
  await mock.run()
  assert.equal(mock.release.name, tag)
  assert.equal(mock.assets.length, files.length)
  assert.ok(mock.release.draft)
})
