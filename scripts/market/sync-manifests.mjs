#!/usr/bin/env node
/**
 * market.json + 루트 skills/를 단일 원본으로 삼아
 * 단일 공개 플러그인 매니페스트(plugin.json, .claude-plugin/plugin.json, .codex-plugin/plugin.json),
 * 명시 호출 스킬의 Codex 정책(skills/<skill>/agents/openai.yaml),
 * 루트 마켓플레이스(.claude-plugin/marketplace.json, .agents/plugins/marketplace.json)를 동기화한다.
 *
 * 사용법:
 *   node scripts/market/sync-manifests.mjs          # 파일 생성·갱신
 *   node scripts/market/sync-manifests.mjs --check  # 변경 필요한 파일이 있으면 실패(CI용)
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPO_ROOT, discoverSkills, jsonString, readMarket, writeIfChanged } from './lib.mjs';

const CODEX_EXPLICIT_YAML = 'policy:\n  allow_implicit_invocation: false\n';

export async function computeExpectedManifests(repoRoot = REPO_ROOT) {
  const market = await readMarket(repoRoot);
  const skills = await discoverSkills(repoRoot);
  const publicSkills = skills.filter(s => !s.internal);
  const plugin = market.plugin;
  const externalPlugins = Array.isArray(market.externalPlugins) ? market.externalPlugins : [];
  const expected = new Map();

  // 1) Antigravity root plugin.json (공개 플러그인 메타)
  const antigravityManifest = {
    name: plugin.name,
    displayName: plugin.displayName ?? plugin.name,
    version: plugin.version,
    logo: plugin.logo,
    description: plugin.description,
    author: market.owner,
    homepage: plugin.homepage ?? market.homepage,
    repository: {
      type: 'git',
      url: market.repository,
    },
    ...(plugin.suggestedPrompts ? { suggestedPrompts: plugin.suggestedPrompts } : {}),
  };
  expected.set('plugin.json', jsonString(antigravityManifest));

  // 2) Claude plugin manifest (공개 스킬만 명시 배열로 노출 -> internal 스킬 차단)
  const claudeManifest = {
    name: plugin.name,
    version: plugin.version,
    description: plugin.description,
    ...(plugin.license ? { license: plugin.license } : {}),
    author: market.owner,
    skills: publicSkills.map(s => `./skills/${s.name}`),
  };
  expected.set('.claude-plugin/plugin.json', jsonString(claudeManifest));

  // 3) Codex plugin manifest
  const codexManifest = {
    name: plugin.name,
    version: plugin.version,
    description: plugin.description,
    author: market.owner,
    skills: './skills/',
    requires_local_executor: true,
    interface: {
      displayName: plugin.displayName ?? plugin.name,
      shortDescription: plugin.description,
      developerName: market.owner?.name ?? market.name,
    },
  };
  expected.set('.codex-plugin/plugin.json', jsonString(codexManifest));

  // 4) Codex explicit invocation policy per explicit skill
  for (const skill of skills) {
    if (skill.invocation === 'explicit') {
      expected.set(`skills/${skill.name}/agents/openai.yaml`, CODEX_EXPLICIT_YAML);
    }
  }

  // 5) Root marketplace manifests (기본 공개 플러그인 source: "./" + 선택적 외부 플러그인 목록)
  expected.set(
    '.claude-plugin/marketplace.json',
    jsonString({
      name: market.name,
      description: market.description,
      owner: market.owner,
      plugins: [
        {
          name: plugin.name,
          source: './',
          description: plugin.description,
        },
        ...externalPlugins.map(ext => ({
          name: ext.name,
          source: ext.source,
          description: ext.description,
        })),
      ],
    }),
  );

  expected.set(
    '.agents/plugins/marketplace.json',
    jsonString({
      name: market.name,
      interface: {
        displayName: market.displayName ?? market.name,
      },
      plugins: [
        {
          name: plugin.name,
          source: {
            source: 'local',
            path: './',
          },
          policy: {
            installation: 'AVAILABLE',
            authentication: 'ON_INSTALL',
          },
          category: plugin.category ?? 'Development',
        },
      ],
    }),
  );

  return { expected, skills, publicSkills, market };
}

export async function syncManifests({ checkOnly = false, repoRoot = REPO_ROOT } = {}) {
  const { expected, skills, publicSkills } = await computeExpectedManifests(repoRoot);
  const stale = [];
  let updated = 0;

  for (const [relPath, content] of expected) {
    const absPath = path.join(repoRoot, relPath);
    if (checkOnly) {
      const actual = await fs.readFile(absPath, 'utf8').catch(() => null);
      if (actual?.replace(/\r\n/g, '\n') !== content) stale.push(relPath);
    } else {
      const changed = await writeIfChanged(absPath, content);
      if (changed) updated++;
    }
  }

  return {
    stale,
    updated,
    total: expected.size,
    skillCount: skills.length,
    publicSkillCount: publicSkills.length,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const checkOnly = process.argv.includes('--check');
  const res = await syncManifests({ checkOnly });
  if (checkOnly) {
    if (res.stale.length > 0) {
      console.error(
        `매니페스트가 최신이 아닙니다. \`node scripts/market/sync-manifests.mjs\`를 먼저 실행하세요:\n- ${res.stale.join('\n- ')}`,
      );
      process.exit(1);
    }
    console.log(
      `매니페스트 최신 확인 완료 (스킬 ${res.skillCount}개 · 공개 ${res.publicSkillCount}개, 생성 파일 ${res.total}개)`,
    );
  } else {
    console.log(
      `매니페스트 동기화 완료 (스킬 ${res.skillCount}개 · 공개 ${res.publicSkillCount}개, 총 ${res.total}개 중 ${res.updated}개 갱신)`,
    );
  }
}
