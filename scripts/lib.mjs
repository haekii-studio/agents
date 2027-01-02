import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const RULES_DIR = path.join(REPO_ROOT, 'rules');
export const SKILLS_DIR = path.join(REPO_ROOT, 'skills');
export const EVALS_DIR = path.join(REPO_ROOT, 'evals');

export const ANTIGRAVITY_EXPLICIT_PREFIX = '사용자가 명시적으로 호출했을 때만 사용합니다. ';

export async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

function parseScalar(raw) {
  const val = raw.trim();
  if (val === 'true') return true;
  if (val === 'false') return false;
  if (/^-?\d+$/.test(val)) return Number(val);
  if (val.startsWith('[') && val.endsWith(']')) {
    const inner = val.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map(item => parseScalar(item));
  }
  if (val.startsWith('"') && val.endsWith('"')) {
    try {
      return JSON.parse(val);
    } catch {
      return val.slice(1, -1);
    }
  }
  if (val.startsWith("'") && val.endsWith("'")) {
    return val.slice(1, -1).replace(/''/g, "'");
  }
  return val;
}

/**
 * 1단계 중첩 객체와 인라인 배열(`[a, b]`)을 지원하는 경량 YAML frontmatter 파서.
 */
export function parseFrontmatter(raw) {
  const normalized = raw.replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(normalized);
  if (!match) return { hasFrontmatter: false, meta: {}, body: normalized };
  const meta = {};
  const lines = match[1].split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const kv = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(line);
    if (!kv) continue;
    const key = kv[1];
    const val = kv[2].trim();
    if (val === '|' || val === '>') {
      const block = [];
      while (i + 1 < lines.length && (/^\s+/.test(lines[i + 1]) || lines[i + 1] === '')) {
        i++;
        block.push(lines[i].replace(/^\s{2}/, ''));
      }
      meta[key] = (val === '>' ? block.join(' ') : block.join('\n')).trim();
      continue;
    }
    if (val === '') {
      const nested = {};
      while (i + 1 < lines.length && /^\s+[a-zA-Z0-9_-]+:\s*/.test(lines[i + 1])) {
        i++;
        const nkv = /^\s+([a-zA-Z0-9_-]+):\s*(.*)$/.exec(lines[i]);
        if (nkv) nested[nkv[1]] = parseScalar(nkv[2]);
      }
      meta[key] = Object.keys(nested).length > 0 ? nested : '';
      continue;
    }
    meta[key] = parseScalar(val);
  }
  return { hasFrontmatter: true, meta, body: match[2] };
}

/**
 * 루트 `rules/*.md` 플랫 단일 계층 규칙을 수집한다.
 */
export async function discoverRules(repoRoot = REPO_ROOT) {
  const rulesDir = path.join(repoRoot, 'rules');
  const entries = await fs.readdir(rulesDir, { withFileTypes: true }).catch(() => []);
  const subdirs = [];
  const rules = [];

  for (const entry of entries) {
    if (entry.isDirectory()) {
      subdirs.push(entry.name);
      continue;
    }
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const slug = path.basename(entry.name, '.md');
    const filePath = path.join(rulesDir, entry.name);
    const raw = (await fs.readFile(filePath, 'utf8')).replace(/\r\n/g, '\n');
    const { hasFrontmatter, meta, body } = parseFrontmatter(raw);
    rules.push({ slug, fileName: entry.name, filePath, raw, hasFrontmatter, meta, body });
  }

  rules.sort((a, b) => a.slug.localeCompare(b.slug));
  return { rules, subdirs };
}

/**
 * 루트 `skills/<name>/SKILL.md` 기준으로 모든 스킬을 수집한다.
 */
export async function discoverSkills(repoRoot = REPO_ROOT) {
  const skillsDir = path.join(repoRoot, 'skills');
  const entries = await fs.readdir(skillsDir, { withFileTypes: true }).catch(() => []);
  const out = [];

  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name.startsWith('_')) continue;
    const dir = path.join(skillsDir, entry.name);
    const skillFile = path.join(dir, 'SKILL.md');
    if (!(await exists(skillFile))) continue;
    const raw = (await fs.readFile(skillFile, 'utf8')).replace(/\r\n/g, '\n');
    const { hasFrontmatter, meta, body } = parseFrontmatter(raw);
    const isInternal = meta.metadata?.internal === true;
    const invocation = meta['disable-model-invocation'] === true ? 'explicit' : 'conditional';
    out.push({ name: entry.name, dir, skillFile, raw, hasFrontmatter, meta, body, internal: isInternal, invocation });
  }

  out.sort((a, b) => a.name.localeCompare(b.name));
  return out;
}

export async function walkFiles(dir, base = dir, out = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walkFiles(full, base, out);
    } else {
      out.push({
        abs: full,
        rel: path.relative(base, full).split(path.sep).join('/'),
      });
    }
  }
  return out;
}

export function estimateTokens(text) {
  const chars = text.length;
  const korean = (text.match(/[가-힣]/g) ?? []).length;
  const other = chars - korean;
  return Math.ceil(korean * 0.7 + other * 0.28);
}
