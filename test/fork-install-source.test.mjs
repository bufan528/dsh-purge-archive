import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { purgePnpmBuildSpecs } from '../lib/profile-insert.js'

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8')

/* 安装源不再写死仓库名：期望值从 package.json 的 repository 派生。
   原来的硬编码 "wxcvm/dsh-purge" 在原仓库被删除、归档迁到 bufan528/dsh-purge-archive
   之后会立刻失效；改���派生后，这个测试继续校验「各处安装源是否一致」，
   而不是校验「是否还等于某个字面量」。仓库再搬家也不用改测试。 */
const pkg = JSON.parse(read('../package.json'))
const fork = pkg.repository.url
  .replace(/^git\+https:\/\/github\.com\//, '')
  .replace(/\.git$/, '')
const version = pkg.version
const tarball = `https://codeload.github.com/${fork}/tar.gz/refs/tags/v${version}`
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const enc = (s) => s.replace('/', '%2F')

test('fork package metadata installs from its own maintained repository', () => {
  assert.equal(pkg.repository.url, `git+https://github.com/${fork}.git`)
  assert.equal(pkg.homepage, `https://github.com/${fork}#readme`)
  assert.equal(pkg.bugs.url, `https://github.com/${fork}/issues`)
  assert.equal(pkg.dsh.install.tarball, tarball)
  assert.equal(pkg.dsh.install.zip, `https://codeload.github.com/${fork}/zip/refs/tags/v${version}`)
  assert.equal(pkg.dsh.install.git, `https://github.com/${fork}.git`)
  assert.ok(purgePnpmBuildSpecs().includes(`dsh-purge@${tarball}`))
})

test('built-in updater and profile fallback no longer point at the original repository', () => {
  const updater = read('../lib/update.js')
  const profile = read('../lib/profile-insert.js')
  assert.ok(updater.includes(`const REPO = "${fork}";`))
  assert.ok(!updater.includes('YuJunZhiXue/dsh-purge'))
  assert.ok(profile.includes('pkg?.dsh?.install?.tarball'))
  assert.ok(!profile.includes('YuJunZhiXue/dsh-purge'))
})

test('English and Chinese installation instructions select this fork without deleting upstream attribution', () => {
  for (const name of ['README.md', 'README.zh-CN.md']) {
    const content = read('../' + name)
    assert.match(content, new RegExp(`https:\\/\\/codeload\\.github\\.com\\/${esc(fork)}\\/tar\\.gz\\/refs\\/heads\\/master`))
    assert.doesNotMatch(content, /https:\/\/codeload\.github\.com\/YuJunZhiXue\/dsh-purge\//)
    assert.match(content, new RegExp(`git clone https:\\/\\/github\\.com\\/${esc(fork)}\\.git`))
    assert.match(content, new RegExp(`repo=${enc(fork)}`))
    assert.ok(content.includes('version=' + version + '&repo='))
    assert.ok(content.includes(`downloadUrl=https%3A%2F%2Fcodeload.github.com%2F${enc(fork)}%2Ftar.gz%2Frefs%2Ftags%2Fv` + version))
    assert.ok(content.includes('YuJunZhiXue/dsh-purge'), 'original attribution retained')
  }
})

test('Windows Desktop installer pins the current release and supports rollback', () => {
  const script = read('../scripts/update-desktop-fork.ps1')
  /* 版本不再写死在脚本里：默认从 package.json 读，避免"发版忘了改脚本"导致装错标签。
     -Version 保留显式覆盖（回滚到指定版本时用）。 */
  assert.match(script, /\[string\]\$Version = ''/, 'must accept an explicit -Version override')
  assert.ok(script.includes("Join-Path $repoRoot 'package.json'"), 'must derive the version from package.json')
  assert.ok(script.includes(`https://codeload.github.com/${fork}/tar.gz/refs/tags/v$version`))
  assert.ok(!/^\$version = '\d/m.test(script), 'no hardcoded version literal')
  assert.match(script, /pnpm install --frozen-lockfile --ignore-scripts/)
  assert.match(script, /\[switch\]\$CheckOnly/)
  assert.ok(version.length > 0)
})

test('every source of the install URL points at the same repository', () => {
  /* 一个仓库一个安装源。lib/、scripts/、README、package.json 四处任一漏改，
     都会让「按 README 装」和「按 updater 升」落到不同代码上。 */
  const sources = {
    'package.json': pkg.repository.url
      .replace(/^git\+https:\/\/github\.com\//, '')
      .replace(/\.git$/, ''),
    'lib/update.js': (read('../lib/update.js').match(/const REPO = "([^"]+)"/) || [])[1],
    'lib/profile-insert.js': (read('../lib/profile-insert.js').match(/codeload\.github\.com\/([^/]+\/[^/]+)\/tar\.gz/) || [])[1],
    'scripts/update-desktop-fork.ps1': (read('../scripts/update-desktop-fork.ps1').match(/codeload\.github\.com\/([^/]+\/[^/]+)\/tar\.gz/) || [])[1],
  }
  for (const [where, value] of Object.entries(sources)) {
    assert.equal(value, fork, `${where} points at ${value}, expected ${fork}`)
  }
})
