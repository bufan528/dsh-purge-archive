# 维护、迁移与恢复 / Maintenance, Migration & Recovery

> 本归档 `bufan528/dsh-purge-archive` 的运维说明。
> 结构借鉴社区版 `kingcharleslzy-ai/dsh-purge` 的 `MAINTENANCE.md`（发行版本号规则、
> 迁移前检查、操作前快照、失败恢复），脚本全部用本归档自带的。

---

## 一、维护面速查

| 用途 | 脚本 |
|---|---|
| 升级某个 profile 的插件副本到固定版本 | `scripts/update-desktop-fork.ps1` |
| 只读自检（安装版本 / UI 文件 / bundles / Cordis insert） | `scripts/update-desktop-fork.ps1 -CheckOnly` |
| 源码树 SHA256 完整性校验 | `scripts/verify-archive-integrity.mjs` |
| 官方更新后重打补丁 | `scripts/reapply-after-update.mjs` |
| 重建 bundle / insert | `scripts/ensure-profile-bundle.mjs` |
| 宿主恢复 / 带回滚重启 / 空闲换页 | `maintenance/Harness-Recovery.ps1`、`Restart-WithRollback.ps1`、`Arm-IdleSwap.ps1` |
| 桌面工具集 | `maintenance/desktop-tools/` |
| 原生注入开关托盘程序 | `maintenance/inject-switch/`（`InjectSwitch.cs` + `Build.ps1`） |
| 证据归档 / PoC 种子 / ExploitDB 导入 | `maintenance/archive-evidence.mjs`、`seed-poc.mjs`、`import-exploitdb.mjs` |

## 二、升级某个 profile 到固定版本

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\update-desktop-fork.ps1 -DshHome "$env:USERPROFILE\.dsh"
```

参数：

| 参数 | 说明 |
|---|---|
| `-DshHome` | 数据目录。**必须传真实路径**，脚本不猜 |
| `-Profile` | `desktop`（默认）或 `web` |
| `-Version` | 显式指定目标版本；省略时读 `package.json` 的 `version` |
| `-CheckOnly` | 只读校验，不改任何东西 |

规则：

- **运行前必须完全退出 DSH Desktop，包括托盘进程。**
- 脚本只操作**指定的那一个 profile**，不动另一个。
- 失败时恢复 profile 配置与锁文件并尝试恢复依赖。
- **不自动应用宿主补丁，不重启应用。** 应用补丁是独立的一步（清洗台「应用」）。

### 只读自检

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\update-desktop-fork.ps1 -DshHome "$env:USERPROFILE\.dsh" -CheckOnly
```

检查项：**安装版本、UI 文件、profile bundles、Cordis insert 入口**。
检查通过只说明文件与配置到位，**仍需重启宿主**才能确认 UI 已加载。

## 三、源码树完整性校验

```sh
node scripts/verify-archive-integrity.mjs              # 校验
node scripts/verify-archive-integrity.mjs --write      # 重新生成清单
node scripts/verify-archive-integrity.mjs --path docs   # 只看某个子目录
```

清单在 `scripts/SHA256SUMS.txt`，格式与 `sha256sum` 兼容：

```
<sha256>  <相对路径>
```

校验会分别报出**缺失**、**被修改**、**未登记**三类差异，退出码非 0。

**改了任何文件都要重跑 `--write`**，否则 `npm test` 里的
`test/verify-archive-integrity.test.mjs` 会失败——这是有意的：归档仓库的价值就是
"能证明磁盘上这份 == 提交进 GitHub 的那份"。

## 四、从已删除的 `wxcvm/dsh-purge` 迁移过来

原始上游和 wxcvm 分支都已被删除，但**用户数据不需要迁移**：

| 数据 | 位置 | 迁移处理 |
|---|---|---|
| 提示词、规则、预设 | `$DSH_HOME/dsh-purge/` | **保留不动** |
| 注入总开关 | `$DSH_HOME/.inject-off`（存在=暂停） | 保留不动 |
| 补丁应用记录 | `$DSH_HOME/dsh-purge/applied.json` | 保留；版本变化时会重打，幂等 |
| 宿主补丁备份 | `resources\app/**/*.dshpurge.bak` | 保留不动 |
| 插件代码本身 | `profiles/<name>/node_modules/dsh-purge` | **重装**（见安装指南） |

迁移步骤：

1. 记录当前版本：`/purge status`
2. 备份 `$DSH_HOME/dsh-purge` 整个目录
3. 按 [`ARCHIVE-INSTALLATION.zh-CN.md`](./ARCHIVE-INSTALLATION.zh-CN.md) 重装到同一个 profile
4. 完全退出宿主 → 打开 → 清洗台点「应用」
5. 核对补丁数（正常为 62/66，已应用 62、跳过 4）

**不要先卸载、不要删 `$DSH_HOME`、不要清空提示词。**

## 五、官方 EXE 更新后怎么办

官方 EXE 自动更新会覆盖 `D:\dsh\resources\app`，宿主补丁随之失效。这是**预期行为**，
不是 bug。恢复：

```powershell
# 1. 完全退出 DSH Desktop（含托盘）
# 2. 重装插件副本到当前版本
powershell -ExecutionPolicy Bypass -File .\scripts\update-desktop-fork.ps1 -DshHome "$env:USERPROFILE\.dsh"
# 3. 打开宿主 → 清洗台 → 「应用」→ 自动重启
```

只读自检（不改动）：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\update-desktop-fork.ps1 -DshHome "$env:USERPROFILE\.dsh" -CheckOnly
```

## 六、恢复与回滚

### 宿主补丁回滚

清洗台的「**还原**」按钮。补丁落地时在 `resources\app` 旁生成
`*.dshpurge.bak`（本机实测 49 个），「还原」依据这些备份回退。

### 插件副本回滚到旧版本

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\update-desktop-fork.ps1 -DshHome "$env:USERPROFILE\.dsh" -Version 1.1.92-wxcvm.6
```

### 宿主恢复

```powershell
powershell -ExecutionPolicy Bypass -File .\maintenance\Harness-Recovery.ps1 -DshHome "$env:USERPROFILE\.dsh"
```

带回滚地重启：`maintenance\Restart-WithRollback.ps1`。
空闲换页（释放长会话内存）：`maintenance\Arm-IdleSwap.ps1`。

> 这几个脚本来自 wxcvm 分支，是本归档相对社区版的**独有运维能力**（社区版 `maintenance/`
> 目录为空），移植时不要丢。

## 七、发行版本号规则

```
主版本.次版本.补丁号[-wxcvm.修订号]
```

- 三个数字都不补前导零：`1.7.1` 与 `1.7.11` 都合法。
- 补丁号 `0–99`；到 `.99` 后启用新的次版本线并把补丁号归零。
- **必须保留 `-wxcvm.N`**（原因见 [`ARCHIVE-UPDATE-CHANNEL.zh-CN.md`](./ARCHIVE-UPDATE-CHANNEL.zh-CN.md)）。
- Release 正文放在 `docs/releases/<版本>.md`；本归档沿用 `release-notes-wxcvm.md`，
  新版本章节**追加在文件开头**，历史章节不改。

## 八、动手前的基本约定

1. **改动前先建分支**，不要直接改 `master`。
2. 改完跑完整测试：`npm test`。
3. 改完重生成校验清单：`node scripts/verify-archive-integrity.mjs --write`。
4. 涉及宿主文件的改动，要**完全退出 DSH Desktop（含托盘）**后再验证。
5. 涉及 `DSH_HOME` 的改动，先备份 `$DSH_HOME/dsh-purge`。
6. **不碰的东西**：`lib/redteam/` 全部 79 个模块、`skills/`、`presets/`、
   `maintenance/`、66 条宿主补丁的既有语义——这些是本分支相对社区版的强项，
   合并或重构前必须先有完整对照分析。

## 九、跑测试时会在仓库里出现的目录

`lib/obedience.js` 的「载入标记」在 `DSH_HOME` 未设置时曾用相对路径写入，
会把 `dsh-purge/obedience-loaded.json` 丢进**进程当前目录**——也就是仓库根。
`v1.1.92-wxcvm.7` 已修：没有 `DSH_HOME` 就不写。

如果你的工作区里还留着旧的 `dsh-purge/` 目录，删掉即可：

```powershell
Remove-Item .\dsh-purge -Recurse -Force
```

它已经被 `.gitignore` 和 `scripts/verify-archive-integrity.mjs` 排除，不会进提交，
也不会污染完整性校验。

