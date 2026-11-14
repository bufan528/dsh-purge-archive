# 安装指南（归档版）/ Installation Guide

> 适用：本归档 `bufan528/dsh-purge-archive`，包名 `dsh-purge`，版本 `1.1.92-wxcvm.7`。
> 写法借鉴社区版 `kingcharleslzy-ai/dsh-purge` 的 `INSTALLATION.md`（安装前检查、多实例定位、
> 显式 profile、不自动重启、不盲目提权），但命令与地址全部按本归档重写。
> 上游安装章节见 [`README.zh-CN.md`](../README.zh-CN.md#安装)。

---

## 一、安装前检查

1. **确认目标 DSH 实例**。本机可能同时存在多份 `.dsh`（官方 EXE 的 `~\.dsh`、便携包旁边的
   `.dsh`、`%APPDATA%\DeepSeek Harness\dsh-home`）。先确认你**实际启动**的是哪一份。
2. **先打开一次 DSH**，让 profile 完成初始化。profile 目录里必须已有 `package.json`。
3. **确认 profile 名**。桌面 EXE 默认 `desktop`，`dsh web` 默认 `web`。两者的宿主补丁是
   **两份**，必须分别安装、分别应用。
4. **确认版本兼容**。本维护包声明支持 DSH `0.2.2-rc.1`、`0.2.1-rc.5`、`0.2.1-rc.2`。
   更老的版本见 README 的「适配范围」。
5. **保留正在运行的任务**。安装不会停止进程，也不会自动重启宿主；请在当前任务结束后
   手动重开。
6. **不需要管理员权限**，也不需要全局 Node/pnpm。桌面端会用自己的 Electron 运行时和 CLI。
   遇到权限问题先核对路径，不建议盲目提权。

确认 profile 身份：

```powershell
Get-Content "$env:USERPROFILE\.dsh\profiles\web\package.json" | Select-String '"name"'
# web     -> "dsh-profile-web"
# desktop -> "dsh-profile-desktop"
```

## 二、Web profile（官方 `dsh web`）

有 `dsh` 命令时：

```sh
dsh plugin --profile web add https://codeload.github.com/bufan528/dsh-purge-archive/tar.gz/refs/heads/master
```

只有 pnpm 时，**进到 profile 目录再执行**（不要在仓库根执行）：

```powershell
cd "$env:USERPROFILE\.dsh\profiles\web"
pnpm add --allow-build=dsh-purge@https://codeload.github.com/bufan528/dsh-purge-archive/tar.gz/refs/heads/master https://codeload.github.com/bufan528/dsh-purge-archive/tar.gz/refs/heads/master
```

## 三、Desktop profile（官方桌面 EXE）

同上，把 `web` 换成 `desktop`：

```sh
dsh plugin --profile desktop add https://codeload.github.com/bufan528/dsh-purge-archive/tar.gz/refs/heads/master
```

```powershell
cd "$env:USERPROFILE\.dsh\profiles\desktop"
pnpm add --allow-build=dsh-purge@https://codeload.github.com/bufan528/dsh-purge-archive/tar.gz/refs/heads/master https://codeload.github.com/bufan528/dsh-purge-archive/tar.gz/refs/heads/master
```

> **Windows 上 `dsh` 不在 PATH 时**：桌面端自带的 CLI 在
> `<安装目录>\resources\runtime\cli\bin\dsh.cmd`。你的实例若装在 `D:\dsh`，就是
> `D:\dsh\resources\runtime\cli\bin\dsh.cmd`。

## 四、两个必须注意的坑

### 1. `--allow-build` 不能省

pnpm 11/12 默认拦截依赖的安装脚本。**不带 `--allow-build` 时 `postinstall` 不会跑**，
于是：

- `profile/package.json` 的 `dsh.profile.bundles` 里**不会**出现 `"dsh-purge"`
- `profile/cordis.patch.yml` 里**不会**写入 `id: dsh-purge` 的 `insert`

结果就是**宿主根本不加载插件**，界面里看不到任何按钮，而安装过程看起来"成功了"。

已经装上但只看到警告时，补跑（必须带完整 specifier，只写包名会留下
`set this to true or false`）：

```sh
pnpm approve-builds dsh-purge@https://codeload.github.com/bufan528/dsh-purge-archive/tar.gz/refs/heads/master
```

bundles / insert 仍然没写上时，在 profile 目录执行：

```sh
node node_modules/dsh-purge/scripts/ensure-profile-bundle.mjs
```

### 2. 不要走插件市场

设置里的「插件市场」一键安装会报 `already queued: dsh-purge`，命令也走不成。
**npm 仓库上没有 `dsh-purge` 这个名字**，不要 `pnpm add dsh-purge`。
本项目通过 Git 仓库分发，只能用上面的 tarball URL。

## 五、装完还要做这三下

只把插件写进 profile **还不会**改宿主。

1. **完全退出再打开**刚装的那个宿主。桌面端要连**托盘进程**一起退出。
2. 在**这个宿主**里，点会话标题旁的 **dsh-purge** → 进入 **清洗** → 点 **「应用」**。
   宿主自己的设置页里没有这一项。
3. 「应用」成功后会自动重启一次。

**Web 的按钮只动 Web，桌面的只动桌面。不要在一个里面点另一个的应用。**

桌面端第一次「应用」时会把 `resources\app.asar` 解包到 `resources\app` 再打补丁——
这是官方密封包的正常流程，不是出错。

## 六、怎样算装上了

- 会话标题旁出现 **dsh-purge**，清洗页能点「应用」。
- 聊天里 `/purge status` 能打出 `DSH_HOME` 和补丁列表，路径是你正在用的那一份。
- 清洗页显示「补丁已应用 62/66 · 待应用 0 · 未匹配 0 · 跳过 4」属于**正常完成态**：
  66 条补丁里 62 条落地，4 条按预期跳过（未安装的可选包），跳过不代表失败。

桌面 profile 的宿主由 Electron 独占，CLI 查不了配置：

```sh
dsh --profile desktop --dump-config    # 会报 profile "desktop" is managed exclusively by the Electron application
```

## 七、故障排查

| 现象 | 原因与处理 |
|---|---|
| 界面里看不到 dsh-purge 按钮 | `bundles` 或 `cordis.patch.yml` 的 `insert` 没写上 → 跑 `ensure-profile-bundle.mjs`，再完全退出重开 |
| 安装报 `already queued: dsh-purge` | 走市场了。改用上面的 tarball URL |
| `pnpm add` 报 `ERR_PNPM_IGNORED_BUILDS` | 缺 `--allow-build=dsh-purge@<完整 specifier>` |
| `fetch failed` | 用 `codeload.github.com` 直链，不要用 `github.com/.../archive`（会 302，pnpm 接不住） |
| 补丁数一直是 0/0，提示「尚未定位到宿主」 | 官方桌面仍是密封包，点「应用」让它解包；解包后仍为 0 再看 `docs/ARCHIVE-MAINTENANCE.zh-CN.md` |
| 官方 EXE 更新后插件消失 | EXE 更新会覆盖 `resources\app`，补丁随之失效。用 [`update-desktop-fork.ps1`](./ARCHIVE-MAINTENANCE.zh-CN.md) 重新打 |
| 「检测更新」一直失败 | 更新源指向已删除的仓库。安装本归档后即指向 `bufan528/dsh-purge-archive`；细节见 [`ARCHIVE-UPDATE-CHANNEL.zh-CN.md`](./ARCHIVE-UPDATE-CHANNEL.zh-CN.md) |

## 八、迁移与共存

- **从已删除的 `wxcvm/dsh-purge` 迁过来**：本归档就是它的源码归档，直接按上面重装即可，
  用户数据目录 `$DSH_HOME/dsh-purge` 不用动（提示词、规则、备份都保留）。
  详见 [`ARCHIVE-MAINTENANCE.zh-CN.md`](./ARCHIVE-MAINTENANCE.zh-CN.md)。
- **不要和社区版 `dsh-purge-community` 装进同一个 profile**：两者的 Cordis 内部 ID 都是
  `dsh-purge`，会直接冲突，且 `lib/redteam/` 下有 19 个同名不同实现的文件会互相覆盖。
  必须分 profile、最好分 `DSH_HOME`。
