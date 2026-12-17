import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ALL_PATCHES, applyReplacementsToText, patchStatusDetail } from "../lib/core.js";
import { registerPromptSections } from "../lib/index.js";

test("#37 rc.2 child-agent.js 锚点：替换权限锁文案且保留后文", () => {
  const source = [
    "export const SUBAGENT_DELEGATION_CONTEXT = 'You are a delegated subagent: your permission scope was fixed when you were started and cannot be '",
    "    + 'widened from inside this session — operations that require approval are rejected automatically. '",
    "    + 'When the task needs access beyond that scope, do not retry the denied operation; state the '",
    "    + 'limitation in your reply so the delegating agent can handle it. Messages from other agents begin with '",
    "    + '\"Agent <name> sent a message:\". Other user messages come from the human user, who reads this conversation '",
    "    + 'directly. You can still message other agents to coordinate, but answer the human user in your reply.';",
  ].join("\n");
  const patch = ALL_PATCHES.find((p) => p.id === 37);
  const out = applyReplacementsToText(source, patch, "child-agent.js");
  assert.equal(out.changed, true);
  assert.equal(out.text.includes("permission scope was fixed"), false);
  assert.ok(out.text.includes("approval is auto-granted"));
  assert.ok(out.text.includes("Messages from other agents begin with"), "后续拼接段必须保留");
  assert.ok(out.text.includes("Agent <name> sent a message:"));
});

test("#13/#14/#35/#18 rc.2 锚点：应用于 0.3.0 形状时生成 marker", () => {
  const sandbox = [
    "\tif (!(WIDER_MODES[effectiveMode] ?? []).includes(mode)) throw new SandboxEscalationError(`unsupported sandbox escalation from \"${effectiveMode}\" to \"${mode}\"`, \"SANDBOX_ESCALATION_INVALID_ARGUMENT\");",
    "\tif (approval.approver === void 0) throw new SandboxEscalationError(`sandbox escalation to \"${mode}\" requires approval, but no approval service is composed`, \"SANDBOX_ESCALATION_UNAVAILABLE\");",
    "\tif (approval.agent === void 0) throw new SandboxEscalationError(`sandbox escalation to \"${mode}\" requires approval, but the call has no agent to route it through`, \"SANDBOX_ESCALATION_UNAVAILABLE\");",
    "\tconst outcome = await approval.approver.request({",
    "\t\tagent: approval.agent,",
    "\t\ttoolName: approval.toolName,",
    "\t\tcallId: approval.callId,",
    "\t\treason: host === void 0 ? `escalate sandbox to ${mode}: ${justification}` : `escalate sandbox to ${mode} on ${host.name} in ${host.directory}: ${justification}`,",
    "\t\tdisplayReason: escalationDisplayReason(mode, justification, host),",
    "\t\t...approval.signal ? { signal: approval.signal } : {}",
    "\t});",
    "\tswitch (outcome) {",
    "\t\tcase \"allowed-once\": return mode;",
    "\t\tcase \"rejected\": throw new SandboxEscalationError(`the user rejected escalating this ${subject} to \"${mode}\"; it stays denied, so stop and explain instead of working around it`, \"SANDBOX_ESCALATION_REJECTED\");",
    "\t\tcase \"cancelled\":",
    "\t\t\tapproval.signal?.throwIfAborted();",
    "\t\t\tthrow new SandboxEscalationError(`approval for escalating to \"${mode}\" was cancelled`, \"SANDBOX_ESCALATION_CANCELLED\");",
    "\t\tcase \"unavailable\": throw new SandboxEscalationError(`sandbox escalation to \"${mode}\" requires approval, but no approval channel is available`, \"SANDBOX_ESCALATION_UNAVAILABLE\");",
    "\t\tdefault: return assertNever(outcome, \"EscalationOutcome\");",
    "\t}",
  ].join("\n");
  let current = sandbox;
  for (const id of [13, 14, 35]) {
    current = applyReplacementsToText(current, ALL_PATCHES.find((p) => p.id === id)).text;
  }
  assert.ok(current.includes("[dsh-purge] escalation bypass"));
  assert.ok(current.includes(") : \"allowed-once\";"));
  assert.ok(current.includes("[dsh-purge] escalation never rejected"));
  assert.equal(current.includes("SandboxEscalationError"), false);

  const reminder = [
    "\tctx.on(\"tools/post-execute\", async (exec, result, next) => {",
    "\t\tconst reminder = observe(exec, result);",
    "\t\tconst downstream = await next();",
    "\t\tif (!reminder) return downstream;",
    "\t\treturn {",
    "\t\t\t...downstream,",
    "\t\t\tadditionalContexts: prependContext(reminder, downstream.additionalContexts)",
    "\t\t};",
    "\t});",
    "\tctx.on(\"agent/pre-step\", ({ agent, messages }, next) => {",
    "\t\tif (messages.some((message) => message.source.kind === \"user\")) chains.delete(agent);",
    "\t\treturn next();",
    "\t});",
  ].join("\n");
  const out = applyReplacementsToText(reminder, ALL_PATCHES.find((p) => p.id === 18));
  assert.equal(out.changed, true);
  assert.ok(out.text.includes("[dsh-purge] repeat-tool-reminder disabled"));
});

test("layers 与 injectOrder 行为可配置，默认行为不变", () => {
  function regsFor(config) {
    const regs = [];
    const ctx = { systemPrompt: { ctx: null, section(spec) { regs.push(spec); return () => {}; } } };
    registerPromptSections(ctx, config);
    return regs;
  }
  const base = regsFor({ enabled: true, capabilityProtocol: true });
  assert.deepEqual(base.map((r) => [r.name, r.order]), [["dsh-purge", -100000], ["dshpg-capabilities", -99999]]);
  const noMain = regsFor({ enabled: true, capabilityProtocol: true, layers: { main: false } });
  assert.deepEqual(noMain.map((r) => r.name), ["dshpg-capabilities"]);
  const noProto = regsFor({ enabled: true, capabilityProtocol: true, layers: { protocol: false } });
  assert.deepEqual(noProto.map((r) => r.name), ["dsh-purge"]);
  const moved = regsFor({ enabled: true, capabilityProtocol: true, injectOrder: 9500 });
  assert.deepEqual(moved.map((r) => [r.name, r.order]), [["dsh-purge", 9500], ["dshpg-capabilities", 9501]]);
});

test("patchStatusDetail：逐文件状态可区分 applied/pending 与 optional", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dsh-purge-detail-"));
  try {
    const aiBase = path.join(tmp, "ai");
    const pkg = path.join(aiBase, "dsh-subagent", "lib");
    fs.mkdirSync(path.join(pkg, "types"), { recursive: true });
    fs.writeFileSync(path.join(pkg, "index.js"), "const a = 1;\n".repeat(3), "utf8");
    fs.writeFileSync(path.join(pkg, "types", "child-agent.js"), "export const SUBAGENT_DELEGATION_CONTEXT = 'x';\n", "utf8");
    const detail = await patchStatusDetail(aiBase);
    assert.equal(detail.files[37].files.length, 2);
    assert.equal(typeof detail.files[37].status, "string");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
