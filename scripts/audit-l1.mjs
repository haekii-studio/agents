#!/usr/bin/env node
/**
 * L1 정적 감사 스크립트 (haekii-studio/agents).
 *
 * 점검 항목:
 * 1. 플러그인 마켓 정합성 · 3계층 단방향 · 순수성 · 로컬 링크 · 앵커 (scripts/market/lint.mjs)
 * 2. 예시 코드의 GitHub 40자리 고정 커밋 링크 유효성 (scripts/market/check-links.mjs)
 * 3. 문서 품질 점수 · 사실 검증 실패 · 메타 경고 점검 (scripts/quality-audit.mjs)
 *
 * 사용법:
 *   node scripts/audit-l1.mjs
 *   node scripts/audit-l1.mjs --out /tmp/audit-l1.json
 *   node scripts/audit-l1.mjs --skip-links
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const skipLinks = args.includes("--skip-links");
const outIdx = args.indexOf("--out");
const outFile = outIdx !== -1 ? args[outIdx + 1] : null;
const isWin = process.platform === "win32";

function run(cmd, cmdArgs, cwd = REPO_ROOT) {
  const result = isWin
    ? spawnSync(process.env.ComSpec || "cmd.exe", ["/d", "/c", cmd, ...cmdArgs], {
        cwd,
        encoding: "utf8",
        maxBuffer: 10 * 1024 * 1024,
      })
    : spawnSync(cmd, cmdArgs, {
        cwd,
        encoding: "utf8",
        maxBuffer: 10 * 1024 * 1024,
      });
  return {
    ok: result.status === 0,
    status: result.status ?? 1,
    stdout: (result.stdout || "").trim(),
    stderr: (result.stderr || "").trim(),
  };
}

const findings = [];
const sections = [];

// 1) 마켓플레이스 린트
const pluginCheck = run("node", ["scripts/market/lint.mjs", "--skip-cli"], REPO_ROOT);
if (!pluginCheck.ok) {
  findings.push({
    kind: "plugin-check",
    title: "플러그인 마켓 정합성·순수성 검사 실패",
    detail: (pluginCheck.stderr || pluginCheck.stdout).slice(0, 1500),
  });
  sections.push(
    `### 1. 플러그인 마켓 정합성 · 중립성 검사 — 실패\n\`\`\`text\n${(pluginCheck.stderr || pluginCheck.stdout).slice(0, 1500)}\n\`\`\``,
  );
} else {
  sections.push(`### 1. 플러그인 마켓 정합성 · 중립성 검사 — 정상\n- ${pluginCheck.stdout.split("\n").pop()}`);
}

// 2) 고정 커밋 링크 검사 (온라인)
if (!skipLinks) {
  const linksCheck = run("node", ["scripts/market/check-links.mjs"], REPO_ROOT);
  if (!linksCheck.ok) {
    findings.push({
      kind: "broken-links",
      title: "외부 고정 커밋 링크 검사 실패",
      detail: (linksCheck.stderr || linksCheck.stdout).slice(0, 1500),
    });
    sections.push(
      `### 2. 외부 고정 커밋 링크 — 실패\n\`\`\`text\n${(linksCheck.stderr || linksCheck.stdout).slice(0, 1500)}\n\`\`\``,
    );
  } else {
    sections.push(`### 2. 외부 고정 커밋 링크 — 정상\n- ${linksCheck.stdout.split("\n").pop() || "확인 완료"}`);
  }
}

// 3) 문서 품질 점수 · 사실 검증 실패 · 메타 경고 점검
const qualityRun = run("node", ["scripts/quality-audit.mjs", "--json", "--stale=180"]);
if (qualityRun.ok && qualityRun.stdout) {
  const report = JSON.parse(qualityRun.stdout);
  const issues = [];
  for (const doc of report.flagged ?? []) {
    issues.push(`${doc.contentPath}: ${doc.warnings.join(", ")}`);
  }
  for (const orphan of report.orphanAiEntries ?? []) {
    issues.push(`${orphan}: orphan-ai-score`);
  }
  if (issues.length > 0) {
    findings.push({
      kind: "quality-audit",
      title: `문서 품질·사실 검증 보완 필요 (${issues.length}건)`,
      items: issues,
    });
    const list = issues
      .slice(0, 20)
      .map((item) => `- \`${item}\``)
      .join("\n");
    sections.push(`### 3. 문서 품질 · 사실 검증 — 보완 필요 (${issues.length}건)\n${list}`);
  } else {
    sections.push(
      `### 3. 문서 품질 · 사실 검증 — 정상\n- 전체 ${report.summary.total}편 중 내 평가 ${report.summary.myScored}편 · AI 평가 ${report.summary.aiScored}편 (대기 ${report.summary.pendingAiCount}편), 경고 0건`,
    );
  }
} else {
  findings.push({
    kind: "quality-error",
    title: "quality-audit 실행 오류",
    detail: (qualityRun.stderr || qualityRun.stdout).slice(0, 800),
  });
}

const today = new Date().toISOString().slice(0, 10);
const markdown = [
  `## L1 정적 · 링크 · 품질 감사 결과 (${today})`,
  "",
  findings.length > 0 ? `발견된 항목: **${findings.length}건**` : "모든 L1 정적 검사 항목이 정상입니다.",
  "",
  ...sections,
  "",
  "---",
  "_이 리포트는 `.github/workflows/audit-l1.yml`의 `scripts/audit-l1.mjs`가 자동 생성했습니다._",
].join("\n");

const payload = {
  date: today,
  hasFindings: findings.length > 0,
  findingCount: findings.length,
  findings,
  markdown,
};

if (outFile) {
  fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(payload, null, 2), "utf8");
}

process.stdout.write(`${markdown}\n`);
