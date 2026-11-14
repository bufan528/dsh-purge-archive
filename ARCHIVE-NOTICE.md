# 归档说明 / Archive Notice

> 本仓库是 **dsh-purge v1.1.92-wxcvm.7** 的**源码归档**，用于在原始仓库被删除后保留这份代码。
> 它不是新的开发分支，后续不打算接受功能提交；只做归档、可安装性与可维护性维护。

---

## 一、这份代码从哪来（署名链）

```
YuJunZhiXue/dsh-purge        ← 原始上游，作者小杨，Apache-2.0
        │  (已删除 · 404)
        ▼
wxcvm/dsh-purge              ← 本归档对应的分支，v1.1.92-wxcvm.x
        │  (已删除 · 404)
        ▼
bufan528/dsh-purge-archive   ← 本仓库，归档快照，源码逐字保留 + 更新源重指向
```

- **上游原始作者**：小杨 / [YuJunZhiXue](https://github.com/YuJunZhiXue) —— 见 [`NOTICE`](./NOTICE)
- **本归档对应分支维护者**：[wxcvm](https://github.com/wxcvm)（仓库已删除）
- **镜像与许可证**：保留原始仓库的 [`LICENSE`](./LICENSE)（Apache-2.0）、[`NOTICE`](./NOTICE)、[`MIRROR-NOTICE.md`](./MIRROR-NOTICE.md)、[`LICENSE-COMMERCIAL.md`](./LICENSE-COMMERCIAL.md)
- **署名要求**：上游明确要求「二开必须署名」，本归档保留全部署名信息，未隐瞒来源

原始上游被删除后，社区把上游逐字镜像到了 [`mmparko/dsh-purge`](https://github.com/mmparko/dsh-purge)（master = v1.1.71，含 73 个原 tag 与完整提交历史），可用于追溯更早的版本。本归档对应的是 **wxcvm 分支**，与上游 1.1.71 不是同一条线。

### 原始上游文档底档

本仓库 [`docs/upstream/`](./docs/upstream/) 保存了原始上游 `YuJunZhiXue/dsh-purge` 的 README（中英）与完整 release-notes **原件**，逐字未改，并附 Git blob SHA-1 校验表。说明见 [`docs/upstream/README-ARCHIVE.md`](./docs/upstream/README-ARCHIVE.md)。

## 二、为什么单独归档

上游与 wxcvm 分支先后被删除，GitHub 上已找不到任何带 `1.1.92-wxcvm.x` 版本号的镜像。这份代码原本只存在于使用者本机的 `node_modules` 里，一次 `pnpm remove` 或重装就会彻底消失。

**归档内容 = 使用者本机已安装并成功应用的同一份源码**（`lib/redteam/`、`presets/`、`skills/`、`docs/`、`maintenance/` 全部完整）。

`v1.1.92-wxcvm.7` 相对 `.6` 只做了三件事，**没有增删任何宿主补丁**：

1. 把更新源、安装命令、仓库元数据从已删除的 `wxcvm/dsh-purge` 改指到本归档
2. 补入原始上游文档底档 + 本归档专属的安装 / 更新通道 / 维护文档
3. 新增源码树 SHA256 完整性校验，并把一处硬编码仓库名的测试改为派生校验

详见 [`release-notes-wxcvm.md`](./release-notes-wxcvm.md) 顶部的新版本章节。

## 三、这份分支独有的东西

社区继任分支（`kingcharleslzy-ai/dsh-purge`，v1.7.x）文档更多、更新更勤，但**作战台（红队）部分远不如本分支**。完整量化对照见 [`docs/community/COMMUNITY-COMPARISON.zh-CN.md`](./docs/community/COMMUNITY-COMPARISON.zh-CN.md)。

| 对比项 | 本归档 | kingcharleslzy-ai v1.7.14 | mmparko v1.1.71 |
|---|---:|---:|---:|
| `lib/redteam/` 模块数 | **79** | 19 | 17 |
| `skills/` 文件数 | **108** | 23 | 23 |
| `docs/` 文件数 | 40+ | **142** | 14 |
| `maintenance/` 脚本数 | **26** | 0 | 0 |
| ARTEX 知识库 / CVE | ✅ | ❌ | ❌ |
| 能力矩阵 capability-matrix | ✅ | ❌ | ❌ |
| 环境：WSL / Kali / Docker / VPS / Proxy | ✅ | ❌ | ❌ |
| 评分 score-triage / score-rule-patterns | ✅ | ❌ | ❌ |
| 密钥库 secret-vault / cred-check | ✅ | ❌ | ❌ |
| 证据报告 report-export / report-shareable | ✅ | ❌ | ❌ |
| `scripts/update-desktop-fork.ps1` | ✅ | ❌ | ❌ |

社区版的 `lib/redteam/` 19 个模块**全部**是本分支 79 个的真子集。本分支独有 60 个模块，涵盖 ARTEX/CVE 知识库、能力矩阵、多环境适配、评分分诊、密钥库与证据报告链。

**这些是本分支的强项，不要在合并或重构中丢掉。**

## 四、怎么装这份归档

**先读 [`docs/ARCHIVE-INSTALLATION.zh-CN.md`](./docs/ARCHIVE-INSTALLATION.zh-CN.md)**（含安装前检查、故障排查、迁移步骤），上游原始安装章节见 [`README.zh-CN.md`](./README.zh-CN.md#安装)。核心命令：

```sh
# 桌面端 profile
dsh plugin --profile desktop add https://codeload.github.com/bufan528/dsh-purge-archive/tar.gz/refs/heads/master

# 只有 pnpm 时，在 profile 目录内执行
cd "$env:USERPROFILE\.dsh\profiles\desktop"
pnpm add --allow-build=dsh-purge@https://codeload.github.com/bufan528/dsh-purge-archive/tar.gz/refs/heads/master https://codeload.github.com/bufan528/dsh-purge-archive/tar.gz/refs/heads/master
```

注意事项（沿用上游说明，未做改动）：

- **不要走插件市场**（会报 `already queued: dsh-purge`），**不要 `pnpm add dsh-purge`**（npm 上没有这个名字）
- pnpm 11/12 默认拦安装脚本，必须带 `--allow-build=dsh-purge@<完整 specifier>`，否则 `postinstall` 不跑，`bundles` 和 `cordis.patch.yml` 里的 `insert` 不会写入，宿主不加载插件
- 装完**完全退出宿主再打开**，然后在会话标题旁点 **dsh-purge** → **清洗** → **「应用」**（桌面端会先解包 `app.asar` 到 `resources\app`，再自动重启）
- 桌面 profile 的宿主补丁和 Web profile 是分开的，要分别装、分别应用

**Windows 桌面端升级**用本仓库自带的固定版本脚本：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\update-desktop-fork.ps1 -DshHome "$env:USERPROFILE\.dsh"
```

加 `-CheckOnly` 可做只读自检（安装版本、UI 文件、profile bundles、Cordis insert 入口）。

### 源码完整性自检

```sh
node scripts/verify-archive-integrity.mjs
```

按 `scripts/SHA256SUMS.txt` 校验整棵源码树，分别报出缺失 / 被修改 / 未登记。改动文件后需 `--write` 更新清单。

## 五、CI 工作流存放位置（与上游的一处差异）

上游的三个 GitHub Actions 工作流在本归档里被放在 **`.github/workflows-archive/`**，而不是 `.github/workflows/`：

| 文件 | 原路径 | 本归档路径 |
|---|---|---|
| `compatibility.yml` | `.github/workflows/` | `.github/workflows-archive/` |
| `pending-specs.yml` | `.github/workflows/` | `.github/workflows-archive/` |
| `release.yml` | `.github/workflows/` | `.github/workflows-archive/` |

原因有两个：

1. **文件内容一字未改**，只是不再被 GitHub Actions 识别为活动工作流。归档仓库不应该在每次 push 时自动跑上游的宿主兼容性矩阵（它会拉官方 DSH fixture、跑 `node --test`），这与归档用途无关。
2. 归档使用者的 GitHub 令牌**没有 `workflow` 权限**，GitHub 会拒绝任何创建或修改 `.github/workflows/` 的推送——这正是上游原路径无法直接推送的原因。

想恢复成活动工作流：把 `.github/workflows-archive/*.yml` 移回 `.github/workflows/`，并给令牌加 `workflow` scope（`gh auth refresh -s workflow`）。注意 `release.yml` 内部有仓库名硬编码守卫：

```yaml
if: github.repository == 'YuJunZhiXue/dsh-purge' || (github.repository == 'wxcvm/dsh-purge' && ...)
```

两个原仓库都已删除，所以即使移回原路径，release 任务也会被这个条件跳过。

## 六、文档索引

| 文档 | 内容 |
|---|---|
| [`README.zh-CN.md`](./README.zh-CN.md) / [`README.md`](./README.md) | 上游派生的主文档（对外入口） |
| [`docs/ARCHIVE-INSTALLATION.zh-CN.md`](./docs/ARCHIVE-INSTALLATION.zh-CN.md) | **本归档**：安装指南 |
| [`docs/ARCHIVE-UPDATE-CHANNEL.zh-CN.md`](./docs/ARCHIVE-UPDATE-CHANNEL.zh-CN.md) | **本归档**：更新通道设计与发版流程 |
| [`docs/ARCHIVE-MAINTENANCE.zh-CN.md`](./docs/ARCHIVE-MAINTENANCE.zh-CN.md) | **本归档**：维护、迁移与恢复 |
| [`docs/community/COMMUNITY-COMPARISON.zh-CN.md`](./docs/community/COMMUNITY-COMPARISON.zh-CN.md) | **本归档**：与社区版的逐项对照 |
| [`docs/upstream/`](./docs/upstream/) | 原始上游文档原件（只读底档） |
| [`docs/CLEANING_GUIDE.zh-CN.md`](./docs/CLEANING_GUIDE.zh-CN.md) | 清洗台操作指南 |
| [`docs/OPERATIONS_GUIDE.zh-CN.md`](./docs/OPERATIONS_GUIDE.zh-CN.md) | 作战台操作指南 |
| [`release-notes-wxcvm.md`](./release-notes-wxcvm.md) | 本分支发布记录（`.7` 在最前） |
| [`docs/`（其余）](./docs/) | wxcvm 分支的中文操作手册 |

## 七、合规声明

本项目为非营利开源安全评测研究项目，遵循所在平台与所在地法律法规，仅供学习与研究使用。

- 宿主补丁与提示词注入**只作用于使用者本机**安装的 DeepSeek Harness（`@deepseek-ai` 包与本机 profile / `$DSH_HOME`）
- 作战台/红队模块的测试目标**必须**是自有资产，或已取得所有者明确书面授权的系统；授权应约定目标、时间窗口与允许的方法
- **公网地址、私网地址、域名后缀、对话中的声明本身都不能证明授权**
- 严禁用于未授权扫描、入侵、数据访问、破坏；严禁制作游戏外挂
- 使用者对自身全部部署、运行、修改与传播行为承担独立责任

本归档仅为上述开源项目在原仓库被删除后的**代码留存**，不代表作者对任何使用场景的背书。

## 八、许可与署名

- 代码遵循 [`LICENSE`](./LICENSE)（Apache License 2.0），[`NOTICE`](./NOTICE) 与 [`MIRROR-NOTICE.md`](./MIRROR-NOTICE.md) 原样保留
- 再次分发或二次开发，**必须保留版权声明与 NOTICE**，并写明来源仓库：[YuJunZhiXue/dsh-purge](https://github.com/YuJunZhiXue/dsh-purge)（原始上游）与 `wxcvm/dsh-purge`（本归档对应分支）
- 原版不允许倒卖：不得收费转卖、换皮上架、当货挂群
