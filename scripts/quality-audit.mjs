#!/usr/bin/env node
/**
 * 문서 품질 점수(1~5점) 점검 및 AI 재평가 대상 추출 도구.
 *
 * 두 축:
 * - 내 점수(frontmatter): myScore (1~5 정수), myNote (선택), myReviewedAt (YYYY-MM-DD, 선택)
 * - AI 점수(docs/quality-scores.json): score (1~5), factCheck (pass|warn|fail), rubric, reason, factIssues, contentHash, evaluatedAt
 *
 * 사용법:
 *   node scripts/quality-audit.mjs              # 요약 · 평가 문서 · 괴리 · 경고 · 재평가 대기 수
 *   node scripts/quality-audit.mjs --pending    # AI 신규·재평가가 필요한 문서 목록 (기본 15편)
 *   node scripts/quality-audit.mjs --pending=10 # AI 평가 대기 문서 최대 10편 출력
 *   node scripts/quality-audit.mjs --path=skills/vibe/ # 특정 하위 경로만 필터링
 *   node scripts/quality-audit.mjs --unscored   # 내 점수(myScore)가 없는 문서 목록 포함
 *   node scripts/quality-audit.mjs --json       # L1 감사·자동화용 JSON 출력
 *   node scripts/quality-audit.mjs --stale=180  # 재검토 임계 일수 (기본 180일, AI 재평가 기본 90일)
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_ROOTS = [path.join(REPO_ROOT, "rules"), path.join(REPO_ROOT, "skills")];
const AI_SCORES_PATH = path.join(REPO_ROOT, "docs", "quality-scores.json");

const argv = process.argv.slice(2);
const args = new Set(argv);
const jsonMode = args.has("--json");
const showUnscored = args.has("--unscored");
const pendingArg = argv.find((arg) => arg === "--pending" || arg.startsWith("--pending="));
const pendingLimit = pendingArg
  ? pendingArg.includes("=")
    ? Math.max(1, Number(pendingArg.split("=")[1]) || 15)
    : 15
  : null;
const pathArg = argv.find((arg) => arg.startsWith("--path="));
const pathPrefix = pathArg ? pathArg.slice("--path=".length).replace(/^\/+/, "") : null;
const staleArg = argv.find((arg) => arg.startsWith("--stale="));
const STALE_DAYS = staleArg ? Math.max(1, Number(staleArg.split("=")[1]) || 180) : 180;
const aiStaleArg = argv.find((arg) => arg.startsWith("--ai-stale="));
const AI_STALE_DAYS = aiStaleArg ? Math.max(1, Number(aiStaleArg.split("=")[1]) || 90) : 90;

const VALID_FACT_CHECKS = new Set(["pass", "warn", "fail"]);
const FACT_CAP = { pass: 5, warn: 3, fail: 2 };

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (["glossary", "evals", "agents", ".claude-plugin", ".codex-plugin", "node_modules"].includes(entry.name)) {
        continue;
      }
      walk(full, out);
    } else if (
      /\.(md|mdx)$/.test(entry.name) &&
      entry.name !== "SKILL.md" &&
      entry.name !== "README.md" &&
      entry.name !== "glossary.md"
    ) {
      out.push(full);
    }
  }
  return out;
}

function parseDoc(raw) {
  const normalized = raw.replace(/\r\n/g, "\n");
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(normalized);
  if (!match) return { meta: {}, body: normalized.trim() };
  const meta = {};
  for (const line of match[1].split("\n")) {
    const kv = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(line.trim());
    if (!kv) continue;
    meta[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, "");
  }
  return { meta, body: match[2].trim() };
}

function computeContentHash(meta, body) {
  const payload = [meta.title || "", meta.summary || "", body].join("\n---\n");
  return crypto.createHash("sha256").update(payload, "utf8").digest("hex").slice(0, 16);
}

function detectQuadrant(contentRel) {
  if (contentRel.startsWith("rules/")) return "rules";
  if (contentRel.includes("/references/")) return "reference";
  return "other";
}

function parseScoreInt(value) {
  if (value === undefined || value === null || value === "") return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > 5) return Number.NaN;
  return num;
}

function daysSince(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const parsed = Date.parse(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed)) return null;
  return Math.floor((Date.now() - parsed) / 86_400_000);
}

function loadAiScores() {
  if (!fs.existsSync(AI_SCORES_PATH)) {
    return { schemaVersion: 1, scale: "1-5", scores: {} };
  }
  const parsed = JSON.parse(fs.readFileSync(AI_SCORES_PATH, "utf8"));
  return {
    schemaVersion: parsed.schemaVersion ?? 1,
    scale: parsed.scale ?? "1-5",
    scores: parsed.scores && typeof parsed.scores === "object" ? parsed.scores : {},
  };
}

function aiPolicyFor(score) {
  if (score === null) return "기본 권장(미평가)";
  if (score >= 4) return "기본 기준";
  if (score >= 2) return "참고 기준";
  return "적용 보류";
}

const aiStore = loadAiScores();
const allFiles = CONTENT_ROOTS.flatMap((root) => walk(root)).sort();
const existingContentPaths = new Set();

const docs = allFiles
  .map((absPath) => {
    const relPath = path.relative(REPO_ROOT, absPath).replace(/\\/g, "/");
    existingContentPaths.add(relPath);
    return { absPath, relPath, contentRel: relPath };
  })
  .filter(({ contentRel }) => !pathPrefix || contentRel.startsWith(pathPrefix))
  .map(({ absPath, relPath, contentRel }) => {
    const raw = fs.readFileSync(absPath, "utf8");
    const { meta, body } = parseDoc(raw);
    const contentHash = computeContentHash(meta, body);
    const quadrant = detectQuadrant(contentRel);

    const warnings = [];
    if (meta.maturity || meta.maturityNote || meta.reviewedAt) {
      warnings.push("legacy-maturity-field");
    }

    const parsedMyScore = parseScoreInt(meta.myScore);
    const myScore = Number.isNaN(parsedMyScore) ? null : parsedMyScore;
    if (Number.isNaN(parsedMyScore)) {
      warnings.push(`invalid-my-score(${meta.myScore})`);
    }
    const myNote = meta.myNote?.trim() || null;
    const myReviewedAt = meta.myReviewedAt?.trim() || null;
    if (myScore !== null && myReviewedAt) {
      const age = daysSince(myReviewedAt);
      if (age === null) warnings.push(`invalid-my-reviewed-at(${myReviewedAt})`);
      else if (age > STALE_DAYS) warnings.push(`stale-my-review(${age}d)`);
    }

    const aiEntry = aiStore.scores[contentRel] ?? null;
    let aiScore = null;
    let factCheck = null;
    let aiReason = null;
    let factIssues = [];
    let aiEvaluatedAt = null;
    let aiStatus = "unscored";

    if (aiEntry) {
      const parsedAiScore = parseScoreInt(aiEntry.score);
      if (parsedAiScore === null || Number.isNaN(parsedAiScore)) {
        warnings.push(`invalid-ai-score(${aiEntry.score})`);
      } else {
        aiScore = parsedAiScore;
      }

      if (!VALID_FACT_CHECKS.has(aiEntry.factCheck)) {
        warnings.push(`invalid-fact-check(${aiEntry.factCheck})`);
      } else {
        factCheck = aiEntry.factCheck;
      }

      aiReason = typeof aiEntry.reason === "string" ? aiEntry.reason.trim() || null : null;
      factIssues = Array.isArray(aiEntry.factIssues) ? aiEntry.factIssues : [];
      aiEvaluatedAt = typeof aiEntry.evaluatedAt === "string" ? aiEntry.evaluatedAt.trim() : null;

      if (factCheck && aiScore !== null && aiScore > FACT_CAP[factCheck]) {
        warnings.push(`fact-cap-violated(${factCheck}:${aiScore}>${FACT_CAP[factCheck]})`);
      }
      if (factCheck === "fail") {
        warnings.push("fact-check-failed");
      }
      if (aiScore !== null && aiScore <= 2 && factCheck !== "fail") {
        warnings.push(`low-ai-score(${aiScore}/5)`);
      }

      const aiAge = daysSince(aiEvaluatedAt);
      if (aiEntry.contentHash !== contentHash) {
        aiStatus = "content-changed";
      } else if (aiAge !== null && aiAge > AI_STALE_DAYS) {
        aiStatus = "stale";
      } else {
        aiStatus = "fresh";
      }
    }

    const gap = myScore !== null && aiScore !== null ? myScore - aiScore : null;

    return {
      path: relPath,
      contentPath: contentRel,
      quadrant,
      title: meta.title || path.basename(absPath),
      contentHash,
      myScore,
      myNote,
      myReviewedAt,
      aiPolicy: aiPolicyFor(myScore),
      aiScore,
      factCheck,
      aiReason,
      factIssues,
      aiEvaluatedAt,
      aiStatus,
      gap,
      warnings,
    };
  });

const orphanAiEntries = Object.keys(aiStore.scores).filter((key) => !existingContentPaths.has(key));

const myScored = docs.filter((doc) => doc.myScore !== null);
const aiScored = docs.filter((doc) => doc.aiScore !== null);
const unscoredMine = docs.filter((doc) => doc.myScore === null);
const flagged = docs.filter((doc) => doc.warnings.length > 0);
const divergent = docs.filter((doc) => doc.gap !== null && Math.abs(doc.gap) >= 2);
const factFailed = docs.filter((doc) => doc.factCheck === "fail");

const PENDING_PRIORITY = { "content-changed": 0, stale: 1, unscored: 2 };
const pendingAi = docs
  .filter((doc) => doc.aiStatus !== "fresh")
  .sort(
    (a, b) =>
      PENDING_PRIORITY[a.aiStatus] - PENDING_PRIORITY[b.aiStatus] ||
      a.contentPath.localeCompare(b.contentPath),
  );

const summary = {
  total: docs.length,
  myScored: myScored.length,
  aiScored: aiScored.length,
  pendingAiCount: pendingAi.length,
  flaggedCount: flagged.length + (orphanAiEntries.length > 0 ? 1 : 0),
  factFailedCount: factFailed.length,
  divergentCount: divergent.length,
  orphanAiCount: orphanAiEntries.length,
};

if (jsonMode) {
  const payload = {
    summary,
    flagged,
    factFailed,
    divergent,
    orphanAiEntries,
    pendingAi: pendingLimit ? pendingAi.slice(0, pendingLimit) : pendingAi,
    ...(showUnscored ? { unscoredMine } : {}),
  };
  process.stdout.write(JSON.stringify(payload, null, 2) + "\n");
  process.exit(0);
}

if (pendingLimit !== null) {
  const batch = pendingAi.slice(0, pendingLimit);
  console.log(`\n[AI 품질·사실 평가 대기 목록] 전체 대기 ${pendingAi.length}편 중 상위 ${batch.length}편`);
  for (const doc of batch) {
    console.log(`- [${doc.aiStatus} · ${doc.quadrant}] ${doc.contentPath} (hash:${doc.contentHash}) — ${doc.title}`);
  }
  process.exit(0);
}

console.log(
  `\n[품질 점수(1~5) 점검 리포트] 전체 ${summary.total}편 · 내 평가 ${summary.myScored}편 · AI 평가 ${summary.aiScored}편 · AI 대기 ${summary.pendingAiCount}편`,
);

if (factFailed.length > 0) {
  console.log(`\n=== 사실 검증 실패 (${factFailed.length}편) ===`);
  for (const doc of factFailed) {
    console.log(`- ${doc.contentPath} (AI ${doc.aiScore}/5) — ${doc.title}`);
    for (const issue of doc.factIssues) console.log(`    · ${issue}`);
  }
}

if (divergent.length > 0) {
  console.log(`\n=== 내 평가 vs AI 평가 괴리 (2점 이상 차이 · ${divergent.length}편) ===`);
  for (const doc of divergent) {
    console.log(
      `- ${doc.contentPath}: 내 ${doc.myScore}/5 vs AI ${doc.aiScore}/5 (${doc.gap > 0 ? "문서 보강 후보" : "실무 재검증 후보"}) — ${doc.title}`,
    );
  }
}

if (flagged.length > 0) {
  console.log(`\n=== 보완·경고 항목 (${flagged.length}편) ===`);
  for (const doc of flagged) {
    console.log(`- ${doc.contentPath}: ${doc.warnings.join(", ")}`);
  }
}

if (orphanAiEntries.length > 0) {
  console.log(`\n=== 삭제된 문서의 AI 점수 정리 필요 (${orphanAiEntries.length}건) ===`);
  for (const key of orphanAiEntries) console.log(`- ${key}`);
}

if (showUnscored && unscoredMine.length > 0) {
  console.log(`\n=== 내 점수 미등록 문서 (${unscoredMine.length}편) ===`);
  for (const doc of unscoredMine) {
    console.log(`- ${doc.contentPath} (${doc.title})`);
  }
}
