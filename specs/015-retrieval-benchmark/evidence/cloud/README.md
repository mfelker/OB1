# Cloud v1 run (T038, T039)

Project `ob1-selfhosted-llm-test`, upstream `server/` at `238df6cefd307745d1fe49d10b96797903bf25ac` deployed as `open-brain-mcp`, embeddings `openai/text-embedding-3-small`. Setup and the adapter check are in `../adapter-check/README.md`. No key value is recorded here.

## Attempt 1: stopped on the consumer (2026-12-04)

- Wipe: the owner typed the project ref; 45 rows (spec 007's) went to 0. The first try looked hung, which found U146 (the prompt was not flushed); fixed at `f14cbd67` before the wipe that ran.
- Run from a scratch export of `f14cbd67`, consumer `anthropic/claude-sonnet-5.5`, settings `{"max_tokens": 32}`: loading, export and the 19/19 verified map completed, then the run stopped (exit 1, 47 s): `case c-paraphrase: the consumer reply was not an exact label`. The run directory is kept as `stopped-sonnet-5.5/` (`scan` clean). `observations.json` was not written and the judgments were not opened.
- Cause: Sonnet 5.5 follows the shape of the prompt's label lines (`supported — <description>`) and appends a reason, or answers in prose (`c-changed`, `c-stable`); `c-paraphrase` came back empty after 32 tokens. Danny's procedure says to stop in this case, and the harness did.
- Probe (two neutral inputs that are not benchmark cases, `max_tokens` 32): Sonnet 5.5 appends a reason; Opus 5.5 answers `**label**` plus a reason; Haiku 5.5 and Fable 5.2 give one bare label and one empty reply (hidden reasoning spends the budget). With `"reasoning": {"enabled": false}`, Haiku 5.5 returned bare labels on both; Sonnet 5.5 and Fable 5.2 answered "Reasoning is mandatory for this endpoint and cannot be disabled."
- Owner decision: both v1 runs use `anthropic/claude-haiku-5.5` with `{"max_tokens": 32, "reasoning": {"enabled": false}}` (spec Clarifications, 2026-12-04).

## Attempt 2: complete, superseded by attempt 3 (2026-12-04)

- The owner wiped the 19 rows left by attempt 1 (typed ref; count 0).
- Run from the same `f14cbd67` export, consumer `anthropic/claude-haiku-5.5`, settings `{"max_tokens": 32, "reasoning": {"enabled": false}}`: exit 0 in 47.5 s. The directory is `superseded-no-stop/` (byte-identical to the scratch run, `scan` clean on both).
- `run.json`: `status: complete`, `embedding_model: openai/text-embedding-3-small`, `embedding_dimensions: 1536`, backend revision `238df6ce…`. The consumer served `anthropic/claude-haiku-5.5` (provider "Claude Platform on AWS") on all 10 cases.
- `capture.json` and `verified-map.json` re-hash to the digests in `observations.json`. Re-scoring `observations.json` with `score.py` equals `report.json`.
- `cleanup` deleted the 19 mapped rows; count 0.

| Metric | Cloud v1 | Danny (`89bfd05`) |
|--------|----------|-------------------|
| recall@5 | 7/7 | 7/7 |
| recall@10 | 7/7 | 7/7 |
| MRR@10 | 7/7 (every first support at rank 1) | |
| abstentions (insufficient-evidence accuracy) | 3/3 | 3/3 |
| decisions | 9/10 | 10/10 |
| error cases | 0/10 | |
| duplicate / stale / misleading exposure@10 (slots) | 2/22, 3/22, 6/22 | |

Attempt 2 met SC-002 too. It was superseded only because the self-hosted run then needed `"stop": ["\n"]` and FR-014 requires the same settings on both runs.

Attempt 2's T039 note, which attempt 3 repeats: Recall and abstentions equal Danny's. The decisions-only miss does not block (spec US3 scenario 4): **`c-exact`**, where the supporting record was ranked first and the consumer answered `insufficient_evidence` (the judged label is `supported`). It is a consumer miss, not a retrieval miss. Danny's consumer model is not named in his README, so the 10/10 vs 9/10 difference is a consumer difference.

## Attempt 3: complete (2026-12-04), the v1 Cloud result

- Why: the self-hosted run stopped on `c-exact` because Haiku put the label first and then an explanation (`insufficient_evidence\n\nThe evidence shows…`). The owner chose to add `"stop": ["\n"]` to both runs (spec Clarifications, 2026-12-04). OpenRouter accepted it in a neutral probe.
- The brain was already empty after attempt 2's `cleanup`, so no wipe. Run from the `f14cbd67` export with `anthropic/claude-haiku-5.5` and `{"max_tokens": 32, "reasoning": {"enabled": false}, "stop": ["\n"]}`: exit 0. The directory is `run-v1/` (byte-identical to the scratch run, `scan` clean on both). The digests match and re-scoring equals `report.json`. `cleanup` brought the count to 0.
- **Every metric is identical to attempt 2**: recall@5 7/7, recall@10 7/7, MRR@10 7/7, abstentions 3/3, decisions 9/10, exposure 2/22, 3/22 and 6/22, 0 errors. `c-exact` is again the only miss, with `insufficient_evidence` and support ranked first. So the stop sequence changed no decision, and the `c-exact` miss is the consumer's stable judgment.

**T039 (SC-002): met** on the v1 result (attempt 3).
