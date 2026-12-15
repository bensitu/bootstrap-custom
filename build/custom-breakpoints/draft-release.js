'use strict'

const assert = require('node:assert/strict')
const { metadata, sha256, verifiedAssets } = require('./release-package')

async function checkRefs(git, repo, tag, sha) {
  const main = await git.getRef({ ...repo, ref: 'heads/main' })
  assert.equal(main.data.object.sha, sha, 'main has moved. Start a new run from main.')
  let ref
  try {
    ref = await git.getRef({ ...repo, ref: `tags/${tag}` })
  } catch (error) {
    if (error.status === 404) {
      return
    }
    throw error
  }

  let { object } = ref.data
  while (object.type === 'tag') {
    const annotated = await git.getTag({ ...repo, tag_sha: object.sha })
    object = annotated.data.object
  }
  assert.ok(object.type === 'commit' && object.sha === sha, `${tag} already points to a different commit`)
}

// An edited draft belongs to the maintainer. Do not replace its notes on a rerun.
function managedBody(notes) {
  return `${notes}\n\n<!-- bootstrap-custom:${sha256(notes)} -->`
}

function checkDraft(release, tag, expectedTag = tag) {
  assert.ok(release.draft && release.tag_name === expectedTag &&
    (expectedTag === tag || /^untagged-[0-9a-f]+$/.test(expectedTag)), `Refusing to modify a published or renamed release for ${tag}`)
  const body = (release.body || '').replaceAll('\r\n', '\n')
  const notes = body.split('\n\n<!-- bootstrap-custom:')[0]
  assert.ok([tag, `${tag} (preparing assets)`].includes(release.name) &&
    !release.prerelease && body === managedBody(notes), `Refusing to overwrite a manual or edited draft for ${tag}`)
}

function matches(asset, file) {
  return asset?.state === 'uploaded' && asset.digest === `sha256:${sha256(file.data)}`
}

async function draft(github, context, directory) {
  const { repo, sha, ref } = context
  assert.equal(ref, 'refs/heads/main')
  const { tag, notes } = metadata()
  const files = verifiedAssets(directory, tag)
  const { git, repos } = github.rest
  await checkRefs(git, repo, tag, sha)
  const releases = await github.paginate(repos.listReleases, { ...repo, per_page: 100 })
  const preparing = `${tag} (preparing assets)`
  // GitHub can assign a placeholder to a draft updated without tag_name.
  const candidates = releases.filter(r => r.tag_name === tag || (r.draft && [tag, preparing].includes(r.name)))
  assert.ok(candidates.length <= 1, `Multiple releases found for ${tag}`)
  let [release] = candidates

  const source = `${context.serverUrl}/${repo.owner}/${repo.repo}/blob/${sha}/`
  const body = managedBody(notes
    .replaceAll('](demo/index.html)', `](https://${repo.owner}.github.io/${repo.repo}/)`)
    .replace(/\]\((?![a-z]+:|#|\/)/gi, `](${source}`))
  if (release) {
    checkDraft(release, tag, release.tag_name)
  } else {
    const created = await repos.createRelease({
      ...repo, tag_name: tag, target_commitish: sha, name: preparing, body, draft: true
    })
    release = created.data
    checkDraft(release, tag)
  }

  const id = { ...repo, release_id: release.id }
  const list = () => github.paginate(repos.listReleaseAssets, { ...id, per_page: 100 })
  const current = async (expectedTag = tag) => {
    const { data } = await repos.getRelease(id)
    checkDraft(data, tag, expectedTag)
    return data
  }
  const assets = await list()
  const find = name => assets.find(asset => asset.name === name)
  const allowed = files.flatMap(file => [file.name, `${file.name}.pending`])
  assert.ok(assets.every(asset => allowed.includes(asset.name)), 'Draft contains additional attachments. Review them manually.')
  if (release.tag_name === tag && release.name === tag && release.target_commitish === sha && release.body.replaceAll('\r\n', '\n') === body &&
      assets.length === files.length && files.every(file => matches(find(file.name), file))) {
    return current()
  }

  // Keep the previous files intact until every replacement has been uploaded and verified.
  const update = fields => repos.updateRelease({ ...id, ...fields, tag_name: tag, draft: true })
  if (release.name !== preparing || release.tag_name !== tag) {
    await current(release.tag_name)
    await update({ name: preparing, target_commitish: release.target_commitish || sha })
    await current()
  }
  const replacements = []
  for (const file of files) {
    const old = find(file.name)
    const name = `${file.name}.pending`
    let pending = find(name)
    if (pending && (!matches(pending, file) || matches(old, file))) {
      await current()
      await repos.deleteReleaseAsset({ ...repo, asset_id: pending.id })
      pending = null
    }
    if (matches(old, file)) {
      continue
    }
    if (!pending) {
      await current()
      const uploaded = await repos.uploadReleaseAsset({
        ...id, name, data: file.data,
        headers: { 'content-type': file.name.endsWith('.zip') ? 'application/zip' : 'text/plain' }
      })
      pending = uploaded.data
    }
    assert.ok(matches(pending, file), `Upload failed integrity check for ${file.name}`)
    replacements.push({ old, pending, file })
  }

  await checkRefs(git, repo, tag, sha)
  for (const { old, pending, file } of replacements) {
    await current()
    if (old) {
      await repos.deleteReleaseAsset({ ...repo, asset_id: old.id })
      await current()
    }
    await repos.updateReleaseAsset({ ...repo, asset_id: pending.id, name: file.name })
  }

  const final = await list()
  assert.ok(final.length === files.length && files.every(file => matches(final.find(a => a.name === file.name), file)),
    'Incomplete draft attachments. Rerun the workflow before publishing.')
  await checkRefs(git, repo, tag, sha)
  await current()
  await update({ name: tag, target_commitish: sha, body })
  const result = await current()
  assert.equal(result.name, tag)
  assert.equal(result.target_commitish, sha)
  assert.equal(result.body.replaceAll('\r\n', '\n'), body)
  return result
}

module.exports = draft
