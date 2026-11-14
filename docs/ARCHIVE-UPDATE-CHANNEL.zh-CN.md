# 更新通道设计 / Update Channel

> 本归档 `bufan528/dsh-purge-archive` 的更新通道说明。
> 设计语义借鉴社区版 `kingcharleslzy-ai/dsh-purge` 的 `AUTO-UPDATE.md` 与
> `MAINTENANCE.md`（双开关、过期缓存不触发安装、锁定版本不越过、检查失败不冒充最新版、
> 明确要求手动重启），实现沿用本分支既有的 `lib/update.js`。

---

## 一、为什么要单独写这份

原始上游 `YuJunZhiXue/dsh-purge` 与本分支来源 `wxcvm/dsh-purge` **都已被删除**。
而 `lib/update.js` 里的更新源是一个写死的常量：

```js
const REPO = "wxcvm/dsh-purge";   // ← 原值：仓库已删除，「检测更新」必然失败
```

仓库没了，更新通道就断了。本归档把 `REPO` 改指到 `bufan528/dsh-purge-archive`，
并在本文件里把通道的语义写清楚，避免下一次改仓库时又漏改一处。

**当前值（`1.1.92-wxcvm.7`）**

| 位置 | 值 |
|---|---|
| `lib/update.js` → `REPO` | `bufan528/dsh-purge-archive` |
| `lib/update.js` → `STABLE_REF` | `master` |
| `lib/update.js` → `BETA_REF` | `beta` |
| `package.json` → `repository.url` | `git+https://github.com/bufan528/dsh-purge-archive.git` |
| `package.json` → `dsh.install.tarball` | `.../tar.gz/refs/tags/v1.1.92-wxcvm.7` |

`test/fork-install-source.test.mjs` 会校验这几处**指向同一个仓库**，改任何一处忘记改其他处，
测试就会失败。

## 二、版本号规则

```
主版本.次版本.补丁号[-wxcvm.修订号]
1.1.92-wxcvm.7
```

- **必须保留 `-wxcvm.N` 后缀**。`lib/redteam/version-compare.js` 用 `/^wxcvm\.(\d+)$/`
  解析修订号；去掉后缀会导致版本比较、来源识别（`sourceReference()`）全部失准。
- 补丁号 `N` 单调递增。修订号越大越新：`1.1.92-wxcvm.7` > `1.1.92-wxcvm.6`。
- 换仓库名时**不要**改后缀。当前缀从 `wxcvm` 换成别的，`"archive.7" < "wxcvm.6"`
  （字典序），会让已装旧版的机器认为"远端比本地旧"，更新提示直接失效。

## 三、通道怎么读版本

`lib/update.js` 的 `listRemoteVersions()` 依次取：

1. `master` 分支头 SHA → 通过 `raw.githubusercontent.com` / `cdn.jsdelivr.net` /
   `api.github.com` 三级镜像读 `package.json` 的 `version` 字段
2. `beta` 分支头 SHA → 同上（**本归档没有 `beta` 分支，`hasBeta` 为 false，属正常**）
3. `listGithubTags()` → 仓库里所有 tag
4. 本地 `$DSH_HOME/dsh-purge` 里记录的更新历史

任一镜像失败会**自动换下一个**，全部失败才判定为「拿不到远端版本」。

## 四、「有更新」的判定

只比**版本号**，不比提交号：

```js
versionIsNewer(remote, local)
```

- 字符串完全相同 → `false`（不会自我更新打转）
- 主版本号逐段比较
- 主版本相同再比后缀

> 为什么不比提交号：`lib/update.js` 里明确写了原因——提交号对不上就走 `add --force`，
> 会在 DSH 杀掉宿主后形成**无限重启**。

## 五、通道状态

存在 `$DSH_HOME/dsh-purge/channel.json`：

| 字段 | 含义 |
|---|---|
| `channel` | `stable`（走 `master`）或 `beta`（走 `beta`） |
| `pin` | 锁定到某个 ref/tag；**锁定时不越过** |

默认 `stable`。`beta` 分支不存在时测试版通道显示为不可用，不影响正式版。

## 六、发布一个新版本的标准流程

> 这一节是社区版 `MAINTENANCE.md` 里最值得借鉴的部分：**发版流程本身要可核对**。

1. 改代码 → 跑完整测试：`npm test`（`node --test test/*.test.mjs`）
2. 跑语法检查：`node scripts/check-syntax.mjs`
3. **重新生成源码树校验清单**：
   ```sh
   node scripts/verify-archive-integrity.mjs --write
   ```
4. 更新 `package.json` 的 `version`（含 `-wxcvm.N`）
5. 更新 `package.json` 的 `dsh.install.{tarball,zip}` 里的 tag 版本号
6. 更新 `release-notes-wxcvm.md`，在文件**开头**追加新版本章节（历史章节不改）
7. 提交并推送 `master`
8. 打 tag 并发 Release：
   ```sh
   git tag -a v1.1.92-wxcvm.7 -m "v1.1.92-wxcvm.7"
   git push origin master --tags
   gh release create v1.1.92-wxcvm.7 <打包好的 tarball> --title "dsh-purge 1.1.92-wxcvm.7"
   ```
   Release 附件应包含 tarball 与 `SHA256SUMS.txt`（社区版的 `release.yml` 就是这么做的：
   `sha256sum "$zip" > SHA256SUMS.txt` + `gh release upload "$tag" "$zip" SHA256SUMS.txt --clobber`）
9. 复核：清理版用户执行 `检测更新`，应能看到新版本；已装最新版的不应看到任何提示

## 七、回滚

- **回滚宿主侧安装**：用固定版本脚本（见
  [`ARCHIVE-MAINTENANCE.zh-CN.md`](./ARCHIVE-MAINTENANCE.zh-CN.md)）
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\update-desktop-fork.ps1 -Version 1.1.92-wxcvm.6
  ```
  `-Version` 显式指定旧版本；省略时默认读 `package.json` 的当前版本。
- **回滚到某个 tag**：在通道里 pin（`channel.json` 的 `pin`），锁定后不会自动越过。
- **回滚宿主补丁**：清洗台的「还原」按钮。补丁落地时会在
  `D:\dsh\resources\app` 旁生成 `*.dshpurge.bak` 备份。

## 八、几条硬规则

1. **更新不自动重启宿主**。更新完成后由用户在合适时机手动重开。
2. **检查失败不冒充最新版**。拿不到远端版本时，保留上次确认的版本号，
   并在诊断里写明失败原因，不显示"有更新"。
3. **过期缓存不触发安装**。缓存的版本信息过期时只用于显示，不作为安装目标。
4. **锁定版本不越过**。`pin` 生效时不自动升级。
5. **下载有大小上限与重定向白名单**。`lib/update.js` 里
   `MAX_UPDATE_BYTES = 50 MB`，`UPDATE_REDIRECT_ALLOWED_HOSTS` 只放行
   GitHub / jsdelivr 的固定域名，防止下载被指向任意主机。

## 九、当前归档仓库的现状

| 项目 | 状态 |
|---|---|
| 更新源 `REPO` | ✅ 指向 `bufan528/dsh-purge-archive` |
| `master` 分支 | ✅ 存在（稳定通道） |
| `beta` 分支 | ❌ 不存在（测试版通道不可用，不影响正式版） |
| GitHub Release | 见仓库 Releases 页；无 Release 时「检测更新」会提示取不到远端版本 |
| 源码树 SHA256 清单 | ✅ `scripts/SHA256SUMS.txt`，由 `scripts/verify-archive-integrity.mjs` 维护 |
