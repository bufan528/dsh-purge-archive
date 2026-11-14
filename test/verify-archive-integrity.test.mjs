import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  computeManifest,
  listTree,
  parseManifest,
  sha256File,
  verifyManifest,
} from '../scripts/verify-archive-integrity.mjs'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const repo = new URL('../', import.meta.url)
/* Windows 上 URL.pathname 会带前导斜杠（/D:/...），join 之后路径跑偏，
   必须用 fileURLToPath 转成原生路径。 */
const repoRoot = fileURLToPath(repo)

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'purge-integrity-'))
  mkdirSync(join(dir, 'lib'), { recursive: true })
  mkdirSync(join(dir, 'node_modules'), { recursive: true })
  writeFileSync(join(dir, 'lib', 'a.js'), 'export const a = 1\n')
  writeFileSync(join(dir, 'lib', 'b.txt'), 'hello\n')
  writeFileSync(join(dir, 'root.md'), '# root\n')
  writeFileSync(join(dir, 'node_modules', 'ignored.js'), 'not tracked\n')
  return dir
}

test('the tree listing skips dependencies and stays sorted', () => {
  const dir = fixture()
  try {
    const files = listTree(dir)
    assert.deepEqual(files, ['lib/a.js', 'lib/b.txt', 'root.md'])
    assert.ok(!files.some((f) => f.startsWith('node_modules/')))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the manifest is sha256sum compatible and round-trips through the parser', () => {
  const dir = fixture()
  try {
    const text = computeManifest(dir)
    for (const line of text.split('\n').filter(Boolean)) {
      assert.match(line, /^[0-9a-f]{64}\s{2}\S/, 'must look like "<sha256>  <path>"')
    }
    const parsed = parseManifest(text)
    assert.equal(parsed.size, 3)
    assert.equal(parsed.get('lib/a.js'), sha256File(join(dir, 'lib', 'a.js')))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('verification reports a modified file instead of silently passing', () => {
  const dir = fixture()
  try {
    const manifest = computeManifest(dir)
    writeFileSync(join(dir, 'lib', 'a.js'), 'export const a = 2\n')
    const report = verifyManifest(dir, manifest)
    assert.equal(report.ok, false)
    assert.deepEqual(report.modified, ['lib/a.js'])
    assert.deepEqual(report.missing, [])
    assert.deepEqual(report.extra, [])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('verification reports a deleted file and an untracked addition', () => {
  const dir = fixture()
  try {
    const manifest = computeManifest(dir)
    rmSync(join(dir, 'lib', 'b.txt'))
    writeFileSync(join(dir, 'lib', 'c.js'), 'export const c = 3\n')
    const report = verifyManifest(dir, manifest)
    assert.equal(report.ok, false)
    assert.deepEqual(report.missing, ['lib/b.txt'])
    assert.deepEqual(report.extra, ['lib/c.js'])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the committed SHA256SUMS.txt matches the archived source tree', () => {
  const manifestPath = new URL('scripts/SHA256SUMS.txt', repo)
  assert.ok(existsSync(manifestPath), 'scripts/SHA256SUMS.txt is missing; run node scripts/verify-archive-integrity.mjs --write')
  const manifest = readFileSync(manifestPath, 'utf8')
  const report = verifyManifest(repoRoot, manifest)
  assert.deepEqual(report.missing, [], 'files present in the manifest but missing from the tree')
  assert.deepEqual(report.modified, [], 'files changed without updating scripts/SHA256SUMS.txt')
  assert.deepEqual(report.extra, [], 'files added without updating scripts/SHA256SUMS.txt')
  assert.ok(report.checked > 400, 'the manifest should cover the whole source tree')
})

test('local build artifacts are not counted as source', () => {
  /* 清单证明的是「提交进 GitHub 的那一份」，基准是被 git 跟踪的文件。
     发版 ZIP 之类的本地产物虽然躺在工作区里，也不该进清单、更不该被
     报成「缺失」。 */
  const stray = join(repoRoot, 'dsh-purge-local-artifact.tmp')
  writeFileSync(stray, 'not source\n')
  try {
    const manifest = readFileSync(new URL('scripts/SHA256SUMS.txt', repo), 'utf8')
    const report = verifyManifest(repoRoot, manifest)
    assert.deepEqual(report.missing, [], 'a local artifact must not be reported as missing')
    assert.deepEqual(report.extra, [], 'a local artifact must not be reported as untracked source')
    assert.deepEqual(report.modified, [], 'a local artifact must not affect the manifest')
  } finally {
    rmSync(stray, { force: true })
  }
})
