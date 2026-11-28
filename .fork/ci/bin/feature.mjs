#!/usr/bin/env node
// Spec 010 feature tools (contracts/feature-cli.md): new | release | set | land | abandon |
// check-status | backfill-status | where | list.
import { UsageError, parseFeatureArgs } from '../lib/args.mjs';

try {
  parseFeatureArgs(process.argv.slice(2));
} catch (e) {
  if (!(e instanceof UsageError)) throw e;
  process.stderr.write(`feature: ${e.message}\n${e.usage}\n`);
  process.exit(2);
}
