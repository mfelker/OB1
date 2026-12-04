# Cloud v1 run (T038, T039)

Project `ob1-selfhosted-llm-test`, upstream `server/` at `238df6cefd307745d1fe49d10b96797903bf25ac` deployed as `open-brain-mcp`, embeddings `openai/text-embedding-3-small`. Setup and the adapter check are in `../adapter-check/README.md`. No key value is recorded here.

## Attempt 1: stopped on the consumer (2026-12-04)

- Wipe: the owner typed the project ref; 45 rows (spec 007's) went to 0. The first try looked hung, which found U146 (the prompt was not flushed); fixed at `f14cbd67` before the wipe that ran.
- Run from a scratch export of `f14cbd67`, consumer `anthropic/claude-sonnet-5.5`, settings `{"max_tokens": 32}`: loading, export and the 19/19 verified map completed, then the run stopped (exit 1, 47 s): `case c-paraphrase: the consumer reply was not an exact label`. The run directory is kept as `stopped-sonnet-5.5/` (`scan` clean). `observations.json` was not written and the judgments were not opened.
- Cause: Sonnet 5.5 follows the shape of the prompt's label lines (`supported — <description>`) and appends a reason, or answers in prose (`c-changed`, `c-stable`); `c-paraphrase` came back empty after 32 tokens. Danny's procedure says to stop in this case, and the harness did.
- Probe (two neutral inputs that are not benchmark cases, `max_tokens` 32): Sonnet 5.5 appends a reason; Opus 5.5 answers `**label**` plus a reason; Haiku 5.5 and Fable 5.2 give one bare label and one empty reply (hidden reasoning spends the budget). With `"reasoning": {"enabled": false}`, Haiku 5.5 returned bare labels on both; Sonnet 5.5 and Fable 5.2 answered "Reasoning is mandatory for this endpoint and cannot be disabled."
- Owner decision: both v1 runs use `anthropic/claude-haiku-5.5` with `{"max_tokens": 32, "reasoning": {"enabled": false}}` (spec Clarifications, 2026-12-04).
