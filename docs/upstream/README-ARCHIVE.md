# 原始上游文档底档 / Upstream Baseline

本目录保存 **原始上游 `YuJunZhiXue/dsh-purge`** 的三份原始文档，逐字未改。

## 为什么保存

上游仓库（`https://github.com/YuJunZhiXue/dsh-purge`）已从 GitHub 删除。与本归档对应的
`wxcvm/dsh-purge` 分支也已删除，社区版 `kingcharleslzy-ai/dsh-purge` 把上游的原始文档
保存在了它的 `docs/upstream/` 下。本归档把同一份底档也收进来，用于：

- **溯源**：本仓库的 `README.md` / `README.zh-CN.md` 是上游 README 的派生版本，
  两者对照可以看出哪些改动来自 wxcvm 分支、哪些来自上游原作者。
- **署名留证**：上游作者明确要求「二开必须署名，写明来源仓库」。底档原件是署名的原始依据。
- **历史完整性**：上游 1.1.x 的完整发布记录只在这里，不再依赖任何在线仓库。

## 文件清单与校验

下表 SHA 是 **Git blob SHA-1**（`sha1("blob <长度>\\0" + 内容)`），可直接与 GitHub
API 的 tree 条目核对：

| 文件 | 字节数 | Git blob SHA-1 |
|---|---:|---|
| `README.md` | 32699 | `257d1e327da16ee7768e90577b017cb7b766e71d` |
| `README.zh-CN.md` | 31664 | `60673eb119b8c37ff75514c69a19bb9b56d0fc10` |
| `release-notes.md` | 74920 | `3a6521f7f8e75a4627b57970d37e8b7ab4a01451` |

校验方式：

```sh
node -e "const fs=require('fs'),c=require('crypto');const b=fs.readFileSync('docs/upstream/README.md');console.log(c.createHash('sha1').update(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b])).digest('hex'))"
```

三份文件在拷贝进本仓库时已统一为 **LF 行尾**（上游 blob 即 LF），与上表逐字节一致。

## 与本仓库其他文档的关系

| 位置 | 是什么 |
|---|---|
| `docs/upstream/` | 原始上游**原件**，只读底档 |
| `README.md` / `README.zh-CN.md` | wxcvm 分支的派生 README（本仓库对外入口） |
| `release-notes-wxcvm.md` | wxcvm 分支自己的发布记录 |
| `release-notes.md` | 本仓库当前的累计发布记录 |
| `docs/`（其余） | wxcvm 分支的中文操作手册 |

**不要修改本目录下的三份文件。** 它们的价值恰恰在于「与原件逐字相同」。
本目录整体不参与运行时逻辑，可以安全地单独校验：

```sh
node scripts/verify-archive-integrity.mjs --path docs/upstream
```

## 上游原始署名

- 原始项目：**dsh-purge / DeepSeek Harness 破甲**
- 原始作者：小杨 / [YuJunZhiXue](https://github.com/YuJunZhiXue)
- 原始仓库：<https://github.com/YuJunZhiXue/dsh-purge> → 已删除，原始文档即本目录
- 许可证：Apache-2.0，见本仓库根目录 [`LICENSE`](../LICENSE) 与 [`NOTICE`](../NOTICE)
