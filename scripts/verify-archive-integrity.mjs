#!/usr/bin/env node
/**
 * 归档源码树 SHA256 完整性校验。
 *
 * 借鉴自社区版 dsh-purge 的发布完整性做法（release.yml 里对发行 ZIP 生成
 * SHA256SUMS.txt），但作用对象换成了「源码树本身」：
 * 归档仓库的价值就在于代码不会再次消失，所以必须能证明
 * 「磁盘上这份 == 提交进 GitHub 的那份 == 清单里记的那份」。
 *
 * 用法：
 *   node scripts/verify-archive-integrity.mjs            校验当前源码树
 *   node scripts/verify-archive-integrity.mjs --write    重新生成 scripts/SHA256SUMS.txt
 *   node scripts/verify-archive-integrity.mjs --path lib  只看某个子目录
 *
 * 退出码：0 = 一致；1 = 有缺失/被改/多出文件；2 = 用法错误或清单不可读。
 *
 * 只读校验，不写任何文件——除了 --write 显式要求时重写清单。
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const MANIFEST_REL = "scripts/SHA256SUMS.txt";

/** 不纳入清单的路径：版本库元数据、依赖目录、运行时状态、清单自身（无法自指）。 */
const EXCLUDED_DIRS = new Set([".git", "node_modules", ".pnpm-store", "dist", "dsh-purge"]);
const EXCLUDED_FILES = new Set([MANIFEST_REL]);

function isExcluded(relPath) {
  if (!relPath) return true;
  const parts = relPath.split("/");
  if (parts.some((p) => EXCLUDED_DIRS.has(p))) return true;
  return EXCLUDED_FILES.has(relPath);
}

/**
 * 列出「已经提交进版本库」的文件。
 *
 * 优先用 git ls-files：清单要证明的是「提交进 GitHub 的那一份」，
 * 所以基准必须是**被跟踪的文件**，不是磁盘上的一切。本地发版产物
 * （Release ZIP、它的 SHA256SUMS.txt）虽然被 .gitignore 排除，但仍然躺在
 * 工作区里；按磁盘列表会把它们算进清单，删掉后又变成「缺失」。
 * git ls-files 天然只看被跟踪的文件，没有这个问题。
 *
 * 不在 git 仓库里时（例如从 Release ZIP 解压出来的副本）退回目录遍历。
 */
export function listTree(root = ROOT, subdir = "") {
  const tracked = listTracked(root);
  if (tracked) {
    return tracked
      .filter((rel) => (subdir ? rel.startsWith(subdir) : true))
      .filter((rel) => !isExcluded(rel))
      .sort();
  }
  return listByWalk(root, subdir);
}

function listTracked(root) {
  try {
    const top = execFileSync("git", ["rev-parse", "--show-toplevel"], {
      cwd: root,
      encoding: "utf8",
      windowsHide: true,
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (!top || resolve(top) !== resolve(root)) return null;
    const out = execFileSync("git", ["ls-files", "-z"], {
      cwd: root,
      encoding: "utf8",
      windowsHide: true,
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
    });
    return out.split("\0").filter(Boolean).map((p) => p.replace(/\\/g, "/"));
  } catch {
    return null;
  }
}

/** 目录遍历（不在 git 仓库里时使用）。 */
function listByWalk(root, subdir) {
  const base = subdir ? join(root, subdir) : root;
  const out = [];
  const walk = (dir) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const abs = join(dir, entry.name);
      const rel = relative(root, abs).split(sep).join("/");
      if (isExcluded(rel)) continue;
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile()) out.push(rel);
    }
  };
  if (!existsSync(base)) return out;
  const st = statSync(base);
  if (st.isFile()) return [relative(root, base).split(sep).join("/")];
  walk(base);
  return out.sort();
}

export function sha256File(absPath) {
  return createHash("sha256").update(readFileSync(absPath)).digest("hex");
}

/** 生成 "<sha256>  <相对路径>" 清单文本，格式与 coreutils sha256sum 兼容。 */
export function computeManifest(root = ROOT, subdir = "") {
  const lines = [];
  for (const rel of listTree(root, subdir)) {
    lines.push(`${sha256File(join(root, rel))}  ${rel}`);
  }
  return lines.join("\n") + "\n";
}

/** 解析清单：返回 Map<相对路径, sha256>，忽略空行与注释。 */
export function parseManifest(text) {
  const map = new Map();
  for (const raw of String(text || "").split("\n")) {
    const line = raw.replace(/\r$/, "");
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const m = line.match(/^([0-9a-f]{64})\s+(.+)$/);
    if (!m) continue;
    map.set(m[2].trim(), m[1]);
  }
  return map;
}

/**
 * 比对当前源码树与清单。
 * @returns {{ok:boolean, missing:string[], modified:string[], extra:string[], checked:number}}
 */
export function verifyManifest(root = ROOT, manifestText = null, subdir = "") {
  const text = manifestText ?? (existsSync(join(root, MANIFEST_REL)) ? readFileSync(join(root, MANIFEST_REL), "utf8") : "");
  const expected = parseManifest(text);
  const actual = new Map();
  for (const rel of listTree(root, subdir)) {
    actual.set(rel, sha256File(join(root, rel)));
  }
  const missing = [];
  const modified = [];
  for (const [rel, sum] of expected) {
    if (subdir && !rel.startsWith(subdir)) continue;
    if (!actual.has(rel)) missing.push(rel);
    else if (actual.get(rel) !== sum) modified.push(rel);
  }
  const extra = [];
  for (const rel of actual.keys()) {
    if (subdir && !rel.startsWith(subdir)) continue;
    if (!expected.has(rel)) extra.push(rel);
  }
  return {
    ok: missing.length === 0 && modified.length === 0 && extra.length === 0,
    missing: missing.sort(),
    modified: modified.sort(),
    extra: extra.sort(),
    checked: actual.size,
  };
}

function main(argv) {
  const write = argv.includes("--write");
  const pathIdx = argv.indexOf("--path");
  const subdir = pathIdx >= 0 ? String(argv[pathIdx + 1] || "").replace(/^\/+|\/+$/g, "") : "";

  if (write) {
    const text = computeManifest(ROOT, subdir);
    const target = join(ROOT, MANIFEST_REL);
    writeFileSync(target, text, "utf8");
    console.log(`已重写 ${MANIFEST_REL}（${text.split("\n").filter(Boolean).length} 条）`);
    return 0;
  }

  if (!existsSync(join(ROOT, MANIFEST_REL))) {
    console.error(`找不到 ${MANIFEST_REL}。先运行：node scripts/verify-archive-integrity.mjs --write`);
    return 2;
  }

  const report = verifyManifest(ROOT, null, subdir);
  const scope = subdir ? `${subdir}/` : "整棵源码树";
  console.log(`校验${scope}：${report.checked} 个文件`);
  if (report.ok) {
    console.log("SHA256 全部一致：磁盘内容与清单、与提交进 GitHub 的内容一致。");
    return 0;
  }
  for (const rel of report.missing) console.log(`  缺失：${rel}`);
  for (const rel of report.modified) console.log(`  被修改：${rel}`);
  for (const rel of report.extra) console.log(`  未登记：${rel}`);
  console.error(
    `完整性校验失败（缺失 ${report.missing.length} / 被修改 ${report.modified.length} / 未登记 ${report.extra.length}）。` +
      "确认改动是有意之后，运行 node scripts/verify-archive-integrity.mjs --write 更新清单。",
  );
  return 1;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  process.exit(main(process.argv.slice(2)));
}
