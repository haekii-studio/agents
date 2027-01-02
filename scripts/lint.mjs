#!/usr/bin/env node
/**
 * haekii-studio/handbook 통합 정적 린터.
 *
 * 검사 항목:
 * 1. 루트 필수 파일 (README.md, AGENTS.md, CLAUDE.md, package.json)
 * 2. rules/ 플랫 단일 계층 검증:
 *    - 하위 디렉터리 0개, 250줄 미만, frontmatter(name·description·tags) 필수
 *    - 물리 스킬 경로(.agents/skills/, skills/, ../skills/) 참조 금지 (스킬 이름만 허용)
 *    - 다른 rules/*.md 로컬 링크 금지 (자기 완결형)
 *    - 기밀 · 로컬 경로 차단
 * 3. skills/ 검증:
 *    - SKILL.md frontmatter, 500줄 미만, 명시 호출 잠금 정합성
 *    - playbooks/ · 단수 reference/ 폴더 금지
 *    - 단방향 참조 (references/에서 rules/ 역참조 금지, glossary/ 로컬 링크 0개)
 *    - 공통 문서 순수성 검사, 40자리 고정 커밋 GitHub 링크, 로컬 링크·앵커 무결성, 기밀·로컬 경로 차단
 * 4. evals/ 구조 검증 (prompt.md · graders/rules.md 존재)
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  ANTIGRAVITY_EXPLICIT_PREFIX,
  EVALS_DIR,
  REPO_ROOT,
  SKILLS_DIR,
  discoverRules,
  discoverSkills,
  estimateTokens,
  exists,
  parseFrontmatter,
  walkFiles,
} from './lib.mjs';

const STACK_FILE_NAMES = new Set(['react', 'react-tanstack', 'angular', 'spring', 'springboot', 'nestjs']);
const PURITY_SKILLS = new Set(['backend-engineering', 'frontend-engineering', 'pwa-engineering', 'project-setup']);
const PURITY_EXEMPT_RELS = new Set([
  'references/onboarding/index.md',
  'references/packages/index.md',
]);
const STACK_LEAK_RE =
  /\b(React|TanStack|Vite|Spring|jOOQ|Flyway|shadcn|Tailwind|Base UI|Tiptap|Lombok|SQLite|PostgreSQL|Java|Gradle|Storybook|Angular|NestJS|HTMX)\b/;
const EXAMPLE_PROJECT_RE = /\bcowork\b/i;
const GITHUB_PINNED_LINK = /^https:\/\/github\.com\/[^/]+\/[^/]+\/(?:blob|tree)\/([0-9a-f]{40})\/([^#?]+)/;
const GITHUB_UNPINNED_BLOB = /^https:\/\/github\.com\/[^/]+\/[^/]+\/(?:blob|tree)\/(?!([0-9a-f]{40})\/)/;
const GENERATED_STACK_NAV = /^(?:-\s+)?(?:스택별 구현|프레임워크별 구현)(?: 파일| 규칙)?:/;
const PHYSICAL_SKILL_PATH_RE = /(?:\.agents\/skills\/[a-z0-9-]+|\.\.\/skills\/|(?<![a-zA-Z0-9_-])skills\/[a-z0-9-]+\/)/;
const SECRET_PATTERNS = [
  /ghp_[A-Za-z0-9]{30,}/,
  /sk-[A-Za-z0-9_-]{24,}/,
  /AKIA[0-9A-Z]{16}/,
  /C:\\Users\\[^\\\s]+/i,
  /\/Users\/[^/\s]+\//,
];

const toAnchor = heading =>
  heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-');

// 1) 루트 필수 파일 검사
for (const file of ['README.md', 'AGENTS.md', 'CLAUDE.md', 'package.json']) {
  assert(await exists(path.join(REPO_ROOT, file)), `루트 필수 파일이 없습니다: ${file}`);
}
const claudeMd = (await fs.readFile(path.join(REPO_ROOT, 'CLAUDE.md'), 'utf8')).trim();
assert.equal(claudeMd, '@AGENTS.md', 'CLAUDE.md는 @AGENTS.md 한 줄이어야 합니다.');
const pkg = JSON.parse(await fs.readFile(path.join(REPO_ROOT, 'package.json'), 'utf8'));
assert.equal(pkg.name, '@haekii-studio/handbook', 'package.json name은 @haekii-studio/handbook 이어야 합니다.');

// 2) rules/ 플랫 단일 계층 검사
const { rules, subdirs: ruleSubdirs } = await discoverRules();
assert.equal(ruleSubdirs.length, 0, `rules/ 아래에 하위 디렉터리를 둘 수 없습니다: ${ruleSubdirs.join(', ')}`);
assert(rules.length > 0, 'rules/ 디렉터리에 규칙 파일이 없습니다.');

let totalLinks = 0;
let totalAnchors = 0;
let totalPinned = 0;
let totalPure = 0;
let totalGlossary = 0;
const warnings = [];

for (const rule of rules) {
  const { slug, filePath, raw, hasFrontmatter, meta, body } = rule;
  assert(hasFrontmatter, `규칙 frontmatter가 잘못됐습니다: ${filePath}`);
  assert.equal(meta.name, slug, `규칙 name이 파일 슬러그와 다릅니다: ${filePath}`);
  assert(typeof meta.description === 'string' && meta.description.length > 0, `규칙 description이 비었습니다: ${filePath}`);
  assert(Array.isArray(meta.tags) && meta.tags.length > 0, `규칙 tags 배열이 필요합니다: ${filePath}`);

  const lineCount = raw.split('\n').length;
  assert(lineCount < 250, `규칙 파일은 250줄 미만이어야 합니다(${lineCount}줄): ${filePath}`);

  // 기밀 · 로컬 경로 차단
  assert(!raw.includes('.local/'), `로컬 참고 자료 경로(.local/)가 공개 규칙에 포함됐습니다: ${filePath}`);
  for (const pattern of SECRET_PATTERNS) {
    assert(!pattern.test(raw), `공개 규칙에 민감/로컬 경로 패턴(${pattern})이 감지됐습니다: ${filePath}`);
  }

  // 물리 스킬 경로 하드코딩 금지 (스킬 이름 참조만 허용)
  const withoutCode = body.replace(/```[\s\S]*?```/g, '');
  assert(
    !PHYSICAL_SKILL_PATH_RE.test(withoutCode),
    `rules/ 본문에는 물리 스킬 경로를 쓰지 않고 스킬 이름으로만 참조합니다: ${filePath}`,
  );

  // 다른 rules/*.md 로컬 링크 금지 (자기 완결형)
  for (const [, href] of withoutCode.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    if (/^(https?:|mailto:|#)/.test(href)) {
      if (GITHUB_PINNED_LINK.test(href)) totalPinned++;
      continue;
    }
    assert.fail(`rules/는 다른 로컬 파일을 링크로 체이닝하지 않습니다: ${filePath} (${href})`);
  }
}

// 3) skills/ 검사
const skills = await discoverSkills();
assert(skills.length > 0, 'skills/ 디렉터리에 유효한 스킬이 없습니다.');

for (const skill of skills) {
  const { name: skillName, dir: skillDir, skillFile, raw, hasFrontmatter, meta, invocation } = skill;
  assert(hasFrontmatter, `SKILL.md frontmatter가 잘못됐습니다: ${skillFile}`);
  assert.equal(meta.name, skillName, `스킬 name이 폴더명과 다릅니다: ${skillFile}`);
  assert(typeof meta.description === 'string' && meta.description.length > 0, `description이 비었습니다: ${skillFile}`);
  assert(meta.name.length <= 64, `스킬 name이 64자를 넘습니다: ${skillFile}`);

  const lineCount = raw.split('\n').length;
  assert(lineCount < 500, `SKILL.md가 500줄 이상입니다(${lineCount}줄): ${skillFile}`);
  const descTokens = estimateTokens(meta.description);
  if (descTokens > 160) {
    warnings.push(`${skillName} description이 깁니다(~${descTokens}토큰, 150토큰 이내 권장).`);
  }

  // 호출 정책 검증
  const openaiYamlPath = path.join(skillDir, 'agents', 'openai.yaml');
  if (invocation === 'explicit') {
    assert.equal(meta['disable-model-invocation'], true, `명시 호출 잠금이 없습니다: ${skillFile}`);
    assert(
      meta.description.startsWith(ANTIGRAVITY_EXPLICIT_PREFIX) || meta.description.includes('명시적으로 호출'),
      `명시 호출 안내가 description에 없습니다: ${skillFile}`,
    );
    assert(await exists(openaiYamlPath), `Codex 명시 호출 잠금이 없습니다: ${openaiYamlPath}`);
    const openaiYaml = await fs.readFile(openaiYamlPath, 'utf8');
    assert(openaiYaml.includes('allow_implicit_invocation: false'), `Codex 정책이 잘못됐습니다: ${openaiYamlPath}`);
  } else {
    assert(!(await exists(openaiYamlPath)), `일반 스킬에는 agents/openai.yaml을 두지 않습니다: ${openaiYamlPath}`);
  }

  // 금지 폴더 규약
  assert(!(await exists(path.join(skillDir, 'playbooks'))), `playbooks/ 폴더는 사용하지 않습니다: ${skillDir}`);
  assert(!(await exists(path.join(skillDir, 'reference'))), `단수 reference/ 대신 복수 references/를 사용합니다: ${skillDir}`);

  const enforcePurity = PURITY_SKILLS.has(skillName);
  const files = await walkFiles(skillDir, skillDir);
  const mdFiles = files.filter(f => f.rel.endsWith('.md'));

  for (const { abs, rel } of mdFiles) {
    const content = (await fs.readFile(abs, 'utf8')).replace(/\r\n/g, '\n');
    const { body } = parseFrontmatter(content);
    const baseName = path.basename(abs, '.md');
    const isStackFile = STACK_FILE_NAMES.has(baseName);
    const isGlossary = rel.startsWith('glossary/');
    const isReferences = rel.startsWith('references/');
    const isSkillEntry = rel === 'SKILL.md';

    if (isGlossary) totalGlossary++;

    // 기밀 · 로컬 경로 차단
    assert(!content.includes('.local/'), `로컬 참고 자료 경로(.local/)가 공개 스킬에 포함됐습니다: ${abs}`);
    for (const pattern of SECRET_PATTERNS) {
      assert(!pattern.test(content), `공개 스킬에 민감/로컬 경로 패턴(${pattern})이 감지됐습니다: ${abs}`);
    }

    // 공통 지침 순수성 검사
    if (enforcePurity && !isStackFile && !isGlossary && !isSkillEntry && !PURITY_EXEMPT_RELS.has(rel)) {
      const lines = body.split('\n');
      const badIdx = lines.findIndex(line => {
        const trimmed = line.trim();
        if (GENERATED_STACK_NAV.test(trimmed)) return false;
        return (
          STACK_LEAK_RE.test(line) ||
          EXAMPLE_PROJECT_RE.test(line) ||
          line.includes('github.com/dev-goraebap/cowork')
        );
      });
      assert(
        badIdx < 0,
        `공통 지침에 스택 이름·예시 프로젝트 참조가 있습니다(스택 파일로 이동): ${abs}:${badIdx + 1} ${lines[badIdx]?.trim().slice(0, 80)}`,
      );
      totalPure++;
    } else if (enforcePurity && isStackFile) {
      assert(/^## .+$/m.test(body), `스택 파일에 ## 절이 없습니다: ${abs}`);
    }

    // 링크 · 앵커 · 고정 커밋 · 단방향 검사
    const withoutCode = body.replace(/```[\s\S]*?```/g, '');
    for (const [, href] of withoutCode.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      if (enforcePurity && isStackFile) {
        if (GITHUB_PINNED_LINK.test(href)) {
          totalPinned++;
          continue;
        }
        assert(!GITHUB_UNPINNED_BLOB.test(href), `예시 GitHub 링크는 40자리 고정 커밋 주소여야 합니다: ${abs} (${href})`);
      }
      if (enforcePurity && !isStackFile) {
        assert(
          !href.includes('github.com/haekii-studio/handbook/') && !href.includes('github.com/haekii-studio/agents/'),
          `예시 원본 코드는 원본 저장소의 고정 커밋으로 겁니다: ${abs} (${href})`,
        );
      }
      if (/^(https?:|mailto:|#)/.test(href)) continue;

      assert(!isGlossary, `최하위 glossary/는 다른 문서를 참조할 수 없습니다(단방향 위반): ${abs} (${href})`);
      if (isReferences) {
        assert(
          !/(^|\/)rules\//.test(href) && !href.includes('playbooks/'),
          `references/는 rules/ 또는 playbooks/를 역참조할 수 없습니다(단방향 위반): ${abs} (${href})`,
        );
      }

      const [relHref, anchor] = href.split('#');
      const target = path.resolve(path.dirname(abs), decodeURI(relHref));
      assert(!path.relative(SKILLS_DIR, target).startsWith('..'), `skills/ 외부 로컬 링크: ${abs} (${href})`);
      assert(await exists(target), `없는 파일을 가리킵니다: ${abs} (${href})`);
      if (anchor && target.endsWith('.md')) {
        const targetText = (await fs.readFile(target, 'utf8')).replace(/\r\n/g, '\n');
        const headings = [...targetText.matchAll(/^#+ (.+)$/gm)].map(([, h]) => toAnchor(h));
        assert(headings.includes(decodeURIComponent(anchor)), `없는 제목을 가리키는 앵커입니다: ${abs} (${href})`);
        totalAnchors++;
      }
      totalLinks++;
    }
  }
}

// 4) evals/ 구조 검사
const evalEntries = await fs.readdir(EVALS_DIR, { withFileTypes: true }).catch(() => []);
const evalDirs = evalEntries.filter(e => e.isDirectory()).map(e => e.name);
for (const evalName of evalDirs) {
  assert(await exists(path.join(EVALS_DIR, evalName, 'prompt.md')), `eval prompt.md 없음: ${evalName}`);
  assert(await exists(path.join(EVALS_DIR, evalName, 'graders', 'rules.md')), `eval graders/rules.md 없음: ${evalName}`);
}

if (warnings.length > 0) {
  console.warn(`경고 ${warnings.length}건:\n- ${warnings.join('\n- ')}`);
}

const publicSkills = skills.filter(s => !s.internal).length;
console.log(
  `핸드북 린트 통과: rules ${rules.length}개, skills ${skills.length}개(공개 ${publicSkills} · 비공개 ${skills.length - publicSkills}), evals ${evalDirs.length}개, 로컬 링크 ${totalLinks}개, 앵커 ${totalAnchors}개, 고정 커밋 ${totalPinned}개, 공통 순수성 ${totalPure}개, 용어집 ${totalGlossary}개`,
);
