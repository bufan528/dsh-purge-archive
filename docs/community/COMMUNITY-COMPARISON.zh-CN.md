# 与社区版 dsh-purge 的差异对照 / Community Comparison

> 评估时间：2026-11-14
> 对照对象：本归档 `v1.1.92-wxcvm.7` ↔ 社区版 [`kingcharleslzy-ai/dsh-purge`](https://github.com/kingcharleslzy-ai/dsh-purge) `v1.7.14`
> 方法：两侧同时浅克隆，按目录树逐文件比对；关键词命中数按文件数统计。

## 一、结论先说

**两条线已经分叉，不能互相替代。**

- 社区版赢在**工程化**：安装器、SHA256/签名校验、25 层状态自检、回滚事务、官方桌面更新驱动、市场迁移、React 组件化面板。
- 本分支赢在**作战台深度**：`lib/redteam/` 79 个模块（社区版 19 个，且是本分支的真子集）、ARTEX/CVE 知识库、能力矩阵、多环境适配（WSL/Kali/Docker/VPS/代理池）、评分分诊、密钥库、证据报告链、108 份技能库、26 个 Windows 运维脚本。

结论：**保留本分支全部强项，只借鉴社区版的工程化做法**，不整体合并。

## 二、量化对照

| 对比项 | 本归档 wxcvm.7 | 社区版 v1.7.14 | mmparko v1.1.71 |
|---|---:|---:|---:|
| 仓库总文件 | 439+ | 562 | 109 |
| `lib/redteam/` 模块 | **79** | 19 | 17 |
| `skills/` 文件 | **108** | 23 | 23 |
| `presets/` 条目 | 4 | 5 | 3 |
| `docs/` 文件 | 35+ | **142** | 14 |
| `maintenance/` 脚本 | **26** | 0 | 0 |
| `test/` 文件 | 94+ | **127** | — |

### 关键词命中文件数

| 维度 | 社区版 | 本归档 | 说明 |
|---|---:|---:|---|
| SHA256 校验 | **84** | 26 | 社区版压倒性 |
| 回滚 rollback | **131** | 35 | 社区版 |
| 状态自检 selfcheck | **74** | 22 | 社区版 |
| 幂等 idempot | **34** | 18 | 社区版 |
| 签名校验 | **12** | 5 | 社区版 |
| ARTEX 知识库 | 0 | **44** | **仅本分支有** |
| WSL 适配 | 3 | **23** | 本分支 |
| 代理池 proxy-pool | 8 | **17** | 本分支 |
| proxy 控制台 | 0 | 1 | 仅本分支有 |
| 空闲换页 IdleSwap | 0 | 1 | 仅本分支有 |
| 原生注入开关 InjectSwitch.cs | 0 | 2 | 仅本分支有 |
| ExploitDB | 7 | 7 | 持平 |

## 三、`lib/redteam/` 的 60 个独有模块

社区版的 19 个模块**全部**是本分支 79 个的真子集（"仅社区版有"一栏为空）。本分支独有：

**ARTEX / CVE 知识**
`artex-asset-match.js`、`artex-local.js`、`artex-report-review.js`、`cve-knowledge.js`、
`cve-catalog/{java-web-0,java-web-11,web-cms-0,web-cms-10,linux-priv,exchange-ad,edge-device,cloud-container,json-deser}.json`

**能力矩阵**
`capability-matrix.js`、`capability-service.js`、`capability-protocol.js`

**多环境**
`environment-diagnostics.js`、`environment-registry.js`、`local-active-survey.js`、
`local-asset-search.js`、`wsl.js`、`ssh-kali.js`、`ssh-kali-config.js`、`docker.js`、
`vps-config.js`、`proxy-api.js`、`proxy-config.js`、`proxy-mihomo.js`、`proxy-network.js`、`proxy-pool.js`

**评分 / 分诊**
`score-triage.js`、`score-rule-patterns.js`

**密钥与凭据**
`secret-vault.js`、`cred-check.js`、`bridge-auth.js`、`bridge-origin.js`

**证据与报告**
`report-export.js`、`report-shareable.js`、`report-replay.js`、`review-tools.js`、
`shannon-review.js`、`evidence-ledger.mjs`

**技能注册**
`skill-catalog.js`、`skill-registry-state.js`、`aboutsecurity-manager.js`、`aboutsecurity-provider.js`

**其他**
`agent-status.js`、`intel-sources.js`、`local.js`、`preset-compat.js`、`privacy-posture.js`、
`private-storage.js`、`query-options.js`、`reservation-state.js`、`runtime-diagnostics.js`、
`scan-feedback.js`、`scan-history.js`、`scan-runner.js`、`source-status.js`、
`task-context.js`、`task-tool-plan.js`、`tool-health.js`、`version-compare.js`

## 四、代码架构分歧（不是「谁多谁少」，是「写法不同」）

| | 本分支 | 社区版 |
|---|---|---|
| 补丁引擎 | 单体 `lib/core.js` | 拆分为 `lib/patches/{engine,code,prompt,new-tools,opt-in,stability,index,shared}.mjs` |
| 更新子系统 | `lib/update.js` + `lib/official-update.js` | `lib/update-*.js` 11 个模块（channel/integrity/state/targets/net/mirror/secrets/policy/download/install/http） |
| 安装子系统 | 依赖 `dsh plugin add` / pnpm | 独立安装器 `scripts/install.ps1` / `install.sh` / `bootstrap-install.mjs` + `lib/official-installer.*` |
| 回滚 | `scripts/update-desktop-fork.ps1` 的备份机制 | `lib/rollback-transaction.js` + `restore-backup.js` + `audit.js` |
| UI | 单体 `client.js` 767 KB + `lib/redteam/client.js` 484 KB | `packages/purge-panel/` 60 文件，React 组件化（components/state/shared/styles） |
| i18n | 中文为主，英文副本 | `locale/en.json` + `locale/zh.json` |
| 市场 | 无 | `market/` 索引 + `lib/market-migration.js` |
| 拒绝处理 | `lib/obedience.js` + `lib/anchor.js` | `lib/refusal-retry.js` + `lib/boost.js` + `lib/steering.js` + `lib/anchors.js` |

**互操作性：基本为零。** 两边 `lib/redteam/` 有 19 个同名不同实现的文件
（`tools.js`、`ui.js`、`store.js`、`settings.js`、`score-rules.js` 等）。

## 五、本次借鉴了什么、没借鉴什么

### 已借鉴（并已落地）

| 社区版做法 | 本归档落地形态 |
|---|---|
| `docs/upstream/` 保存原始上游底档 | `docs/upstream/`（3 份原件 + blob SHA 校验表） |
| 发布 ZIP 生成 `SHA256SUMS.txt` | `scripts/verify-archive-integrity.mjs` + `scripts/SHA256SUMS.txt`，把校验对象从「发行 ZIP」扩展到「整棵源码树」 |
| `INSTALLATION.md` 的安装前检查 / 多实例定位 / 显式 profile / 不盲目提权 | `docs/ARCHIVE-INSTALLATION.zh-CN.md`（按本归档重写，不照抄他们的包名与安装器） |
| `AUTO-UPDATE.md` + `MAINTENANCE.md` 的更新通道语义 | `docs/ARCHIVE-UPDATE-CHANNEL.zh-CN.md` + `docs/ARCHIVE-MAINTENANCE.zh-CN.md` |
| 测试里硬编码仓库名 → 改为派生校验 | `test/fork-install-source.test.mjs` 改为从 `package.json` 派生并做**跨文件一致性校验**，新增第 5 个测试 |

### 明确不借鉴

| 不借的东西 | 原因 |
|---|---|
| 20+ 份 `maintenance-issue-*.md` / `maintenance-pr-*.md` | 社区版自己 issue 的排查日志，与本分支无关 |
| 75 份 `docs/releases/1.6.x~1.7.x.md` | 版本线不同（1.6.x/1.7.x vs 1.1.92-wxcvm.x） |
| `DSH-STORE.md` | 明确指定「仓库必须是 kingcharleslzy-ai/dsh-purge」，与本归档无关 |
| `MARKET-MIGRATION.md` | 迁移目标是他们的包 `dsh-purge-community` |
| `packages/purge-panel/` 组件化重构 | 改动面覆盖整个 UI 与 60+ 测试文件，风险远大于收益；本分支 UI 已有 94 个测试文件兜底 |
| `lib/patches/` 引擎重构 | 同上，`lib/core.js` 是全部宿主补丁的单一入口，重构等于重写全部补丁 |

### 保持本分支不动的强项

- `lib/redteam/` 全部 79 个模块（ARTEX / CVE / 能力矩阵 / 多环境 / 代理池 / 评分 / 密钥库 / 证据链）
- `skills/` 108 份技能库
- `presets/`（含 `redteam/`）
- `maintenance/` 26 个 Windows 运维脚本（含 `InjectSwitch.cs`、`Arm-IdleSwap.ps1`）
- `lib/obedience.js`、`lib/anchor.js`、`lib/target-scrub.js`、`lib/inject-switch.js`
- `scripts/update-desktop-fork.ps1`（仅把下载源从已删仓库换成本归档）
- 66 条宿主补丁的既有语义（本次没有增删任何补丁）

## 六、安装冲突警告

两份插件的 **Cordis 内部 ID 都是 `dsh-purge`**（社区版 `MAINTENANCE.md` 明说保留内部
Cordis ID `dsh-purge`、HTTP `/dsh-purge/*` 及用户数据目录）。

**绝对不能把两份装进同一个 profile** —— bundle ID 相同会直接冲突，且 `lib/redteam/`
有 19 个同名不同实现的文件会互相覆盖。

必须分 profile 安装（`web` / `desktop` 各装各的），并且**不要共用同一个 `DSH_HOME`**。
本归档安装方法见 [`ARCHIVE-INSTALLATION.zh-CN.md`](./ARCHIVE-INSTALLATION.zh-CN.md)。
