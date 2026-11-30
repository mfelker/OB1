import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ownerOnlyCommand, writesActiveFeature } from '../lib/feature-shell.mjs';

test('U82 classifies node .fork/ci/bin/feature.mjs release as owner-only', () => {
  assert.equal(ownerOnlyCommand('node .fork/ci/bin/feature.mjs release'), 'release');
});

test('U83 classifies an absolute-path feature.mjs release with node flags as owner-only', () => {
  assert.equal(ownerOnlyCommand("node --no-warnings '/Users/me/ob1/.worktrees/spec-010/.fork/ci/bin/feature.mjs'  release --checkout ."), 'release');
});

test('U84 classifies feature.mjs land <id> as owner-only', () => {
  assert.equal(ownerOnlyCommand('node .fork/ci/bin/feature.mjs land 010-parallel-sessions'), 'land');
});

test('U85 classifies feature.mjs abandon <id> as owner-only', () => {
  assert.equal(ownerOnlyCommand('node .fork/ci/bin/feature.mjs abandon 012-demo'), 'abandon');
});

test('U86 classifies each feature.mjs backfill-status call without its own --dry-run as owner-only, whatever the separator', () => {
  assert.equal(ownerOnlyCommand('node .fork/ci/bin/feature.mjs backfill-status --repo /Users/me/ob1'), 'backfill-status');
  // A --dry-run that belongs to another command does not exempt it (re-audit T125 Finding 10).
  for (const cmd of ['node .fork/ci/bin/feature.mjs backfill-status && git push --dry-run origin x', 'node .fork/ci/bin/feature.mjs backfill-status; echo --dry-run']) {
    assert.equal(ownerOnlyCommand(cmd), 'backfill-status', cmd);
  }
  // Every feature.mjs call in the command counts, and a comment is not an argument (re-audit T139 Finding 13).
  const F = 'node .fork/ci/bin/feature.mjs';
  for (const [cmd, owner] of [
    [`${F} backfill-status --dry-run && ${F} backfill-status`, 'backfill-status'],
    [`${F} backfill-status --dry-run; ${F} land 010-x`, 'land'],
    [`${F} backfill-status # --dry-run`, 'backfill-status'],
    // The other separators the argument scan stops at: a pipe, a newline, a closing parenthesis.
    [`${F} backfill-status | grep --dry-run`, 'backfill-status'],
    [`${F} backfill-status\necho --dry-run`, 'backfill-status'],
    [`echo $(${F} backfill-status) --dry-run`, 'backfill-status'],
  ]) {
    assert.equal(ownerOnlyCommand(cmd), owner, cmd);
  }
});

test('U87 does not classify feature.mjs backfill-status --dry-run as owner-only', () => {
  assert.equal(ownerOnlyCommand('node .fork/ci/bin/feature.mjs backfill-status --dry-run --repo /Users/me/ob1'), null);
});

test('U88 does not classify feature.mjs new, where, list, set or check-status as owner-only', () => {
  for (const sub of ['new foo --lane fork', 'where', 'list', 'set 011-foo', 'check-status']) {
    assert.equal(ownerOnlyCommand(`node .fork/ci/bin/feature.mjs ${sub}`), null, sub);
  }
});

test('U89 detects a redirection into .specify/feature.json as a write', () => {
  assert.equal(writesActiveFeature(`echo '{}' > .specify/feature.json`), true);
  assert.equal(writesActiveFeature('printf x >> /repo/.specify/feature.json'), true);
});

test('U90 detects tee, cp, mv, rm, ln or truncate on .specify/feature.json as a write', () => {
  for (const cmd of [
    'echo x | tee .specify/feature.json', 'cp /tmp/f.json .specify/feature.json', 'mv a .specify/feature.json',
    'rm -f .specify/feature.json', 'ln -sf ../x .specify/feature.json', 'truncate -s 0 .specify/feature.json',
  ]) assert.equal(writesActiveFeature(cmd), true, cmd);
});

test('U91 detects an in-place sed -i or perl -i on .specify/feature.json as a write', () => {
  assert.equal(writesActiveFeature(`sed -i '' 's/009/011/' .specify/feature.json`), true);
  assert.equal(writesActiveFeature(`perl -pi -e 's/009/011/' .specify/feature.json`), true);
});

test('U92 detects inline python -c, node -e or --eval, or deno eval code naming .specify/feature.json as a write', () => {
  for (const cmd of [
    `python3 -c "open('.specify/feature.json','w').write('{}')"`,
    `node -e "require('fs').writeFileSync('.specify/feature.json','{}')"`,
    `node --eval "require('fs').writeFileSync('.specify/feature.json','{}')"`,
    `deno eval "Deno.writeTextFileSync('.specify/feature.json','{}')"`,
  ]) assert.equal(writesActiveFeature(cmd), true, cmd);
});

test('U93 does not flag reading .specify/feature.json with cat, jq, grep, sed -n or perl -ne', () => {
  // sed and perl without -i only read (re-audit T125 Finding 6).
  for (const cmd of ['cat .specify/feature.json', 'jq -r .feature_directory .specify/feature.json', 'grep feature_directory .specify/feature.json', 'sed -n 1p .specify/feature.json', 'perl -ne print .specify/feature.json']) {
    assert.equal(writesActiveFeature(cmd), false, cmd);
  }
});

test('U94 does not flag a write to a feature.json outside .specify/', () => {
  assert.equal(writesActiveFeature(`echo '{}' > recipes/x/feature.json`), false);
  assert.equal(writesActiveFeature('cp a not-specify/feature.json'), false);
  // .specify must start a path segment (re-audit T094 Finding 10).
  assert.equal(writesActiveFeature(`echo '{}' > x.specify/feature.json`), false, 'x.specify/');
  assert.equal(writesActiveFeature(`echo '{}' > foo/my.specify/feature.json`), false, 'my.specify/');
});
