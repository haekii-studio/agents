#!/usr/bin/env node
/**
 * rules/ 와 skills/ 안의 40자리 고정 커밋 GitHub 예시 링크 유효성(HTTP 200)을 온라인으로 검사한다.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { RULES_DIR, SKILLS_DIR, walkFiles } from './lib.mjs';

const GITHUB_PINNED_LINK = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/(blob|tree)\/([0-9a-f]{40})\/([^#?]+)/;

const files = [
  ...(await walkFiles(RULES_DIR, RULES_DIR)),
  ...(await walkFiles(SKILLS_DIR, SKILLS_DIR)),
];
const links = new Set();

for (const { abs, rel } of files) {
  if (!rel.endsWith('.md')) continue;
  const text = (await fs.readFile(abs, 'utf8')).replace(/```[\s\S]*?```/g, '');
  for (const [, href] of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    if (GITHUB_PINNED_LINK.test(href)) links.add(href.split('#')[0]);
  }
}

const failures = [];
for (const url of links) {
  const res = await fetch(url, { method: 'HEAD', redirect: 'follow' }).catch(err => ({ ok: false, status: err.message }));
  if (!res.ok) failures.push(`${res.status} ${url}`);
}

assert.equal(failures.length, 0, `깨진 고정 커밋 링크:\n- ${failures.join('\n- ')}`);
console.log(`고정 커밋 링크 ${links.size}건 정상 확인`);
