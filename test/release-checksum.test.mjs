import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

/* 工作流文件在本归档里存放在 .github/workflows-archive/：
   - 归档使用的 GitHub 令牌没有 workflow scope，GitHub 会拒绝任何创建或修改
     .github/workflows/ 的推送；
   - 归档仓库也不应该在每次 push 时自动跑上游的宿主兼容性矩阵。
   文件内容一字未改。恢复为活动工作流见 ARCHIVE-NOTICE.md 第五节。
   下面优先读规范路径，读不到再回退到归档路径，两种布局都校验同一份内容。 */
const candidates = ['../.github/workflows/release.yml', '../.github/workflows-archive/release.yml']
const workflowPath = candidates.find((p) => existsSync(new URL(p, import.meta.url)))
assert.ok(workflowPath, 'release workflow not found in either location')
const workflow = readFileSync(new URL(workflowPath, import.meta.url), 'utf8')
const updater = readFileSync(new URL('../scripts/update-desktop-fork.ps1', import.meta.url), 'utf8')

test('published zip has a checksum generated from exactly the uploaded file', () => {
  assert.match(workflow, /sha256sum "\$zip" > SHA256SUMS\.txt/)
  assert.match(workflow, /gh release upload "\$tag" "\$zip" SHA256SUMS\.txt --clobber/)
})

test('fork only permits manual release dispatch on master', () => {
  assert.match(workflow, /github\.repository == 'wxcvm\/dsh-purge' && github\.event_name == 'workflow_dispatch' && github\.ref == 'refs\/heads\/master'/)
  assert.doesNotMatch(workflow, /startsWith\(github\.event\.head_commit\.message/)
})

test('fork release archive and installed profile require the same ARTEX knowledge and environment modules', () => {
  for (const file of [
    'lib/artex-knowledge.js',
    'lib/redteam/tools.js',
    'lib/redteam/task-context.js',
    'lib/redteam/adapters/wsl.js',
    'lib/redteam/adapters/ssh-kali.js',
  ]) {
    assert.ok(workflow.includes(file), 'release ZIP must include ' + file)
    assert.ok(updater.includes(file.replaceAll('/', '\\')), 'desktop upgrade verification must include ' + file)
  }
})
