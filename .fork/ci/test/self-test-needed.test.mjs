import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { selfTestNeeded } from '../lib/self-test-needed.mjs';
import { makeRepo, writeFiles, commit } from './helpers/git-fixture.mjs';

const BIN = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'self-test-needed.mjs');

test('true when fork-ci code or its workflow changed', () => {
  assert.equal(selfTestNeeded(['.fork/ci/lib/paths.mjs']), true);
  assert.equal(selfTestNeeded(['README.md', '.github/workflows/fork-ci.yml']), true);
});

test('false for other paths, including other fork-only paths', () => {
  assert.equal(selfTestNeeded(['specs/001/spec.md', 'recipes/a/index.ts']), false);
  assert.equal(selfTestNeeded(['.github/workflows/ob1-gate-v2.yml']), false);
  assert.equal(selfTestNeeded([]), false);
});

test('U36 true for TDD overrides, the tdd extension, the constitution and .fork/README.md', () => {
  for (const p of [
    '.specify/templates/overrides/tdd-loop-playbook.md',
    '.specify/extensions/tdd/templates/tdd-test-quality-rubric.md',
    '.specify/memory/constitution.md',
    '.fork/README.md',
    '.specify/memory/tdd-profile.md', // spec 017: mutate-docs.test.mjs reads it
  ]) assert.equal(selfTestNeeded([p]), true, p);
  for (const p of [
    '.specify/templates/spec-template.md',
    '.specify/extensions/other/x.md',
    '.specify/extensions/tddx/x.md',
    '.specify/memory/tdd-profile.md.bak',
    '.fork/README.md.bak',
    'docs/.fork/README.md',
  ]) assert.equal(selfTestNeeded([p]), false, p);
});

test('bin prints true/false for a push range', () => {
  const repo = makeRepo();
  writeFiles(repo, { 'README.md': 'x' });
  const before = commit(repo, 'base');
  writeFiles(repo, { '.fork/ci/lib/x.mjs': 'export {}' });
  const after = commit(repo, 'touch fork-ci');
  const p = spawnSync(process.execPath, [BIN, '--event', 'push', '--before', before, '--after', after], { cwd: repo.dir, encoding: 'utf8' });
  assert.equal(p.status, 0, p.stderr);
  assert.equal(p.stdout.trim(), 'true');
});

test('U30 true for .fork/githooks/ paths and .claude/settings.json, not look-alikes', () => {
  for (const p of ['.fork/githooks/pre-commit', '.fork/githooks/other']) assert.equal(selfTestNeeded([p]), true, p);
  assert.equal(selfTestNeeded(['.claude/settings.json']), true, '.claude/settings.json');
  for (const p of ['.claude/settings.local.json', '.claude/skills/review-pr.md', '.fork/githooks', '.fork/githooksx/a', 'docs/.claude/settings.json'])
    assert.equal(selfTestNeeded([p]), false, p);
});

test('U197 a change to the plan or tasks template triggers the self-test (spec 010 docs tests read them)', () => {
  assert.equal(selfTestNeeded(['.specify/templates/tasks-template.md']), true, 'tasks template');
  assert.equal(selfTestNeeded(['.specify/templates/plan-template.md']), true, 'plan template');
});

test('U198 a change to .claude/skills/speckit-specify/ triggers the self-test', () => {
  assert.equal(selfTestNeeded(['.claude/skills/speckit-specify/SKILL.md']), true);
});

test('U199 a change to another skill, such as .claude/skills/speckit-plan/, does not trigger it', () => {
  assert.equal(selfTestNeeded(['.claude/skills/speckit-plan/SKILL.md']), false);
});
