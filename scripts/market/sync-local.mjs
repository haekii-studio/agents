#!/usr/bin/env node
/**
 * 로컬 PC의 Claude Code · Codex · Antigravity 3종 에이전트에
 * 단일 공개 플러그인(build@haekiistudio)과 비공개(internal: true) 로컬 스킬을 일괄 동기화한다.
 *
 * 사용법:
 *   node scripts/market/sync-local.mjs                  # origin/main 변경 시 3종 동기화
 *   node scripts/market/sync-local.mjs --force          # SHA 동일해도 강제 동기화
 *   node scripts/market/sync-local.mjs --local          # 현재 로컬 작업 트리 기준으로 즉시 반영
 *   node scripts/market/sync-local.mjs --schedule-hint  # Windows 작업 스케줄러 등록 명령 출력
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPO_ROOT } from './lib.mjs';

const STATE_FILE = path.join(os.homedir(), '.cache', 'haekii-agents', 'plugin-sync.json');
const SOURCES_FILE = path.join(os.homedir(), '.config', 'haekii-agents', 'sources.json');
const ANTIGRAVITY_PLUGINS_ROOT = path.join(os.homedir(), '.gemini', 'config', 'plugins');
const CLAUDE_SKILLS_ROOT = path.join(os.homedir(), '.claude', 'skills');
const CODEX_SKILLS_ROOT = path.join(os.homedir(), '.codex', 'skills');

const args = new Set(process.argv.slice(2));
const force = args.has('--force');
const localMode = args.has('--local');
const isWin = process.platform === 'win32';

if (args.has('--schedule-hint')) {
  const scriptPath = fileURLToPath(import.meta.url);
  console.log('매일 오전 9시 자동 동기화 (Windows PowerShell):');
  console.log(`schtasks /Create /SC DAILY /ST 09:00 /TN "HaekiiAgentsPluginSync" /TR "node \\"${scriptPath}\\"" /F`);
  console.log('\n삭제 시:');
  console.log('schtasks /Delete /TN "HaekiiAgentsPluginSync" /F');
  process.exit(0);
}

function runCommand(cmd, cmdArgs, options = {}) {
  const res = isWin
    ? spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/c', cmd, ...cmdArgs], {
        cwd: options.cwd ?? REPO_ROOT,
        encoding: 'utf8',
        stdio: options.inherit ? 'inherit' : 'pipe',
      })
    : spawnSync(cmd, cmdArgs, {
        cwd: options.cwd ?? REPO_ROOT,
        encoding: 'utf8',
        stdio: options.inherit ? 'inherit' : 'pipe',
      });
  return {
    ok: res.status === 0,
    status: res.status ?? 1,
    stdout: (res.stdout || '').trim(),
    stderr: (res.stderr || '').trim(),
  };
}

function loadRegistries() {
  try {
    const parsed = JSON.parse(fs.readFileSync(SOURCES_FILE, 'utf8'));
    if (Array.isArray(parsed.registries) && parsed.registries.length > 0) {
      return parsed.registries;
    }
  } catch {
    // sources.json이 없으면 현재 저장소 1개만 기본 사용
  }
  return [
    {
      name: 'haekiistudio',
      repo: 'haekii-studio/agents',
      localPath: REPO_ROOT,
      visibility: 'public',
    },
  ];
}

function readState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function writeState(next) {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(next, null, 2) + '\n', 'utf8');
}

function readMarketMeta(repoDir, ref) {
  if (ref) {
    const json = execFileSync('git', ['show', `${ref}:market.json`], { cwd: repoDir, encoding: 'utf8' });
    return JSON.parse(json);
  }
  try {
    return JSON.parse(fs.readFileSync(path.join(repoDir, 'market.json'), 'utf8'));
  } catch {
    return {};
  }
}

function listSkillsFromRef(repoDir, ref) {
  const files = execFileSync('git', ['ls-tree', '-r', '--name-only', ref, 'skills'], {
    cwd: repoDir,
    encoding: 'utf8',
  }).split(/\r?\n/);
  return files
    .flatMap(file => {
      const match = file.match(/^skills\/([^/]+)\/SKILL\.md$/);
      return match ? [match[1]] : [];
    })
    .sort();
}

function listSkillsFromWorktree(repoDir) {
  const skillsDir = path.join(repoDir, 'skills');
  if (!fs.existsSync(skillsDir)) return [];
  return fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter(e => e.isDirectory() && !e.name.startsWith('.') && fs.existsSync(path.join(skillsDir, e.name, 'SKILL.md')))
    .map(e => e.name)
    .sort();
}

function copyFromGitPrefix(repoDir, ref, prefix, dst) {
  const fileList = execFileSync('git', ['ls-tree', '-r', '--name-only', ref, prefix], {
    cwd: repoDir,
    encoding: 'utf8',
  })
    .trim()
    .split(/\r?\n/)
    .filter(Boolean);
  let count = 0;
  for (const gitPath of fileList) {
    const rel = gitPath === prefix ? path.basename(gitPath) : gitPath.slice(prefix.length + 1);
    const outPath = gitPath === prefix ? dst : path.join(dst, rel);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const blob = execFileSync('git', ['show', `${ref}:${gitPath}`], {
      cwd: repoDir,
      maxBuffer: 10 * 1024 * 1024,
    });
    fs.writeFileSync(outPath, blob);
    count++;
  }
  return count;
}

function syncDir(repoDir, srcRel, dst) {
  fs.rmSync(dst, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (localMode) {
    fs.cpSync(path.join(repoDir, srcRel), dst, { recursive: true });
    return 1;
  }
  return copyFromGitPrefix(repoDir, 'origin/main', srcRel, dst);
}

function syncFile(repoDir, srcRel, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (localMode) {
    fs.copyFileSync(path.join(repoDir, srcRel), dst);
    return 1;
  }
  return copyFromGitPrefix(repoDir, 'origin/main', srcRel, dst);
}

function syncInternalSkillsToDir(repoDir, internalSkills, targetRoot) {
  for (const skill of internalSkills) {
    syncDir(repoDir, `skills/${skill}`, path.join(targetRoot, skill));
  }
  return internalSkills;
}

const registries = loadRegistries();
const prevState = readState();
const nextState = { ...prevState, registries: { ...(prevState.registries ?? {}) } };
const hasClaude = runCommand(isWin ? 'where' : 'which', ['claude']).ok;
const hasCodex = runCommand(isWin ? 'where' : 'which', ['codex']).ok;

const currentMarketName = readMarketMeta(REPO_ROOT).name;
let overallOk = true;

for (const reg of registries) {
  const isCurrentWorktree = localMode && Boolean(currentMarketName) && reg.name === currentMarketName;
  const repoDir = isCurrentWorktree
    ? REPO_ROOT
    : reg.localPath
      ? path.resolve(reg.localPath)
      : REPO_ROOT;
  if (!fs.existsSync(repoDir)) {
    console.warn(`[SKIP] ${reg.name}: 로컬 경로가 없습니다 (${repoDir})`);
    continue;
  }

  let sha = 'local';
  if (!localMode) {
    const fetchRes = runCommand('git', ['fetch', 'origin', 'main', '--quiet'], { cwd: repoDir });
    if (!fetchRes.ok) {
      console.error(`[FAIL] ${reg.name}: origin/main 조회 실패: ${fetchRes.stderr || fetchRes.stdout}`);
      overallOk = false;
      continue;
    }
    sha = execFileSync('git', ['rev-parse', 'origin/main'], { cwd: repoDir, encoding: 'utf8' }).trim();
    if (!force && prevState.registries?.[reg.name]?.sha === sha) {
      console.log(`[OK] ${reg.name}: 이미 최신 상태입니다 (origin/main ${sha.slice(0, 8)}). 강제 동기화: --force`);
      continue;
    }
  }

  const marketMeta = readMarketMeta(repoDir, localMode ? undefined : 'origin/main');
  const pluginName = marketMeta.plugin?.name ?? 'build';
  const allSkills = localMode ? listSkillsFromWorktree(repoDir) : listSkillsFromRef(repoDir, 'origin/main');
  const publicSkills = allSkills.filter(s => !marketMeta.skills?.[s]?.internal);
  const internalSkills = allSkills.filter(s => Boolean(marketMeta.skills?.[s]?.internal));

  console.log(
    `\n[${reg.name}] 단일 플러그인 ${pluginName}@${reg.name} · 스킬 ${allSkills.length}개(공개 ${publicSkills.length} · 로컬 ${internalSkills.length}) 동기화 (${localMode ? '로컬 작업 트리' : `origin/main ${sha.slice(0, 8)}`})`,
  );
  const results = [];

  // 1) Claude Code
  if (hasClaude) {
    let claudeOk = true;
    const notes = [];
    if (!localMode && reg.repo) {
      const mkt = runCommand('claude', ['plugin', 'marketplace', 'update', reg.name], { cwd: repoDir });
      if (!mkt.ok) {
        runCommand('claude', ['plugin', 'marketplace', 'add', reg.repo], { cwd: repoDir });
      }
      runCommand('claude', ['plugin', 'uninstall', `${pluginName}@${reg.name}`], { cwd: repoDir });
      const inst = runCommand('claude', ['plugin', 'install', `${pluginName}@${reg.name}`], { cwd: repoDir });
      if (!inst.ok) {
        claudeOk = false;
        notes.push(`${pluginName}: ${(inst.stderr || inst.stdout).split('\n')[0]}`);
      }
    }
    if (internalSkills.length > 0) {
      try {
        syncInternalSkillsToDir(repoDir, internalSkills, CLAUDE_SKILLS_ROOT);
      } catch (error) {
        claudeOk = false;
        notes.push(`internal: ${String(error.message || error)}`);
      }
    }
    const okParts = [];
    if (!localMode && reg.repo) okParts.push(`플러그인 ${pluginName}@${reg.name}`);
    if (internalSkills.length > 0) okParts.push(`로컬 스킬 ${internalSkills.join(', ')}`);
    const localNote = localMode && reg.repo ? ` (공개 ${pluginName}@${reg.name}은 main 푸시 후 반영)` : '';
    results.push({
      agent: 'Claude Code',
      ok: claudeOk,
      note: claudeOk ? `${okParts.join(' + ') || '변경 없음'} 동기화 완료${localNote}` : notes.join('; '),
    });
  } else {
    results.push({ agent: 'Claude Code', ok: true, note: 'CLI 미설치(건너뜀)' });
  }

  // 2) Codex
  if (hasCodex) {
    let codexOk = true;
    const notes = [];
    if (!localMode && reg.repo) {
      const mkt = runCommand('codex', ['plugin', 'marketplace', 'upgrade', reg.name], { cwd: repoDir });
      if (!mkt.ok) {
        runCommand('codex', ['plugin', 'marketplace', 'add', reg.repo, '--ref', 'main'], { cwd: repoDir });
      }
      runCommand('codex', ['plugin', 'remove', `${pluginName}@${reg.name}`], { cwd: repoDir });
      const add = runCommand('codex', ['plugin', 'add', `${pluginName}@${reg.name}`], { cwd: repoDir });
      if (!add.ok) {
        codexOk = false;
        notes.push(`${pluginName}: ${(add.stderr || add.stdout).split('\n')[0]}`);
      }
    }
    if (internalSkills.length > 0) {
      try {
        syncInternalSkillsToDir(repoDir, internalSkills, CODEX_SKILLS_ROOT);
      } catch (error) {
        codexOk = false;
        notes.push(`internal: ${String(error.message || error)}`);
      }
    }
    const okParts = [];
    if (!localMode && reg.repo) okParts.push(`플러그인 ${pluginName}@${reg.name}`);
    if (internalSkills.length > 0) okParts.push(`로컬 스킬 ${internalSkills.join(', ')}`);
    const localNote = localMode && reg.repo ? ` (공개 ${pluginName}@${reg.name}은 main 푸시 후 반영)` : '';
    results.push({
      agent: 'Codex',
      ok: codexOk,
      note: codexOk ? `${okParts.join(' + ') || '변경 없음'} 동기화 완료${localNote}` : notes.join('; '),
    });
  } else {
    results.push({ agent: 'Codex', ok: true, note: 'CLI 미설치(건너뜀)' });
  }

  // 3) Antigravity
  try {
    const dst = path.join(ANTIGRAVITY_PLUGINS_ROOT, pluginName);
    fs.rmSync(dst, { recursive: true, force: true });
    fs.mkdirSync(dst, { recursive: true });

    let fileTotal = 0;
    fileTotal += syncFile(repoDir, 'plugin.json', path.join(dst, 'plugin.json'));
    if (fs.existsSync(path.join(repoDir, 'assets'))) {
      fileTotal += syncDir(repoDir, 'assets', path.join(dst, 'assets'));
    }
    for (const skill of allSkills) {
      fileTotal += syncDir(repoDir, `skills/${skill}`, path.join(dst, 'skills', skill));
    }
    results.push({
      agent: 'Antigravity',
      ok: true,
      note: localMode
        ? `${pluginName} (${allSkills.length}개 스킬) 로컬 복사 완료`
        : `${pluginName} (${allSkills.length}개 스킬 · ${fileTotal}개 파일) 동기화 완료`,
    });
  } catch (error) {
    results.push({ agent: 'Antigravity', ok: false, note: String(error.message || error) });
  }

  for (const item of results) {
    console.log(`- [${item.ok ? 'OK' : 'FAIL'}] ${item.agent}: ${item.note}`);
  }

  const regOk = results.every(r => r.ok);
  if (regOk && !localMode) {
    nextState.registries[reg.name] = { sha, syncedAt: new Date().toISOString() };
  }
  if (!regOk) overallOk = false;
}

if (overallOk && !localMode) {
  writeState(nextState);
}
process.exit(overallOk ? 0 : 1);
