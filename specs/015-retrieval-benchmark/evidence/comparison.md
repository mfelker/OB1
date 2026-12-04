# v1 comparison: Danny's run, Cloud and self-hosted (T043)

Danny's figures are from his #529 comment of 2026-11-30. Ours are from `cloud/run-v1/` and `selfhosted/run-v1/` (also shipped as `results/v1-*` in the recipe).

| | Danny | Cloud v1 | Self-hosted v1 |
|---|---|---|---|
| Backend | fork `89bfd05` search handler and pgvector SQL on a disposable local Supabase | upstream `server/` at `238df6ce` (`open-brain-mcp`) on Supabase Cloud | fork `main` `f876a7d1`: `integrations/self-hosted-llm-mcp` on the lean self-hosted Supabase stack (spec 006), Supabase `v0.8.5` |
| Embedding model and dimensions | `openai/text-embedding-3-small`, 1536 | `openai/text-embedding-3-small`, 1536 | `qwen3-embedding:4b` through Ollama, 1536 |
| Search settings | limit 10, threshold 0.50, empty filter | same | same |
| Consumer, served model | not named | `anthropic/claude-haiku-5.5` (OpenRouter; provider "Claude Platform on AWS") | same |
| Consumer settings | not stated | `{"max_tokens": 32, "reasoning": {"enabled": false}, "stop": ["\n"]}` | same |
| How the run was made | manual README procedure, IDs checked through MCP `fetch` | `live_run.py run`, one command, 48 s | `live_run.py run`, one command, 24 s |
| recall@5 | 7/7 | 7/7 | 7/7 |
| recall@10 | 7/7 | 7/7 | 7/7 |
| MRR@10 | not reported | 7/7 | 7/7 |
| Abstentions | 3/3 | 3/3 | 3/3 |
| Decisions | 10/10 | 9/10 | 9/10 |
| Error cases | 0 (all 10 searches succeeded) | 0/10 | 0/10 |
| Result rows returned, per case in question order | not reported | 1, 2, 2, 4, 3, 1, 1, 0, 6, 2 (22) | 6, 8, 6, 8, 7, 1, 7, 0, 10, 3 (56) |
| Duplicate / stale / misleading exposure@10 (slots) | not reported | 2/22, 3/22, 6/22 | 3/56, 3/56, 7/56 |

## Every difference, named

1. **Decisions 9/10 against Danny's 10/10.** Both of our runs miss `c-exact`. The supporting record `r-identifier` is ranked first, and the consumer answered `insufficient_evidence`. The same answer came back on two Cloud runs with different stop settings and on the self-hosted run, so it is the consumer model's stable judgment on that case. It is not a retrieval difference. Danny did not name his consumer, so we cannot say more than "a different consumer".
2. **Backend.** Danny ran the fork's search handler on local Supabase. Our Cloud run used the current upstream server, and our self-hosted run used the fork's self-hosted MCP server. All three give the same recall and abstentions, so on this suite the backend code makes no measurable difference.
3. **Embedding model.** Qwen3 (`qwen3-embedding:4b`, local) matches `text-embedding-3-small` on every recall and abstention figure, and puts every first support at rank 1.
4. **Result volume.** At the same 0.50 threshold, the self-hosted brain returns 2.5 times as many rows (56 against 22). It hits the 10-row limit on `c-conflicted`, and returns 7 rows for `c-missing`, an unanswerable question, where Cloud returns 1. The likely cause is that more unrelated texts score above 0.50 with Qwen3. That is an inference from the counts; the per-row similarities were not compared. The top of each list is nearly the same, so recall does not move, but the consumer reads more off-topic text. Exposure counts in absolute slots are close (duplicate 3 against 2, misleading 7 against 6). As rates they look lower only because the denominator is larger.
5. **Consumer setup.** Our first consumer, `anthropic/claude-sonnet-5.5`, never returned a bare label: it echoed the prompt's `label — description` shape. Its reasoning cannot be disabled on OpenRouter. Haiku with reasoning off returned bare labels except once, label plus explanation on self-hosted `c-exact`. A newline stop sequence fixed that without changing any decision (the Cloud rerun had identical metrics). Danny's README says to stop when the label is not valid, and the harness did so each time (`cloud/stopped-sonnet-5.5/`, `selfhosted/stopped-c-exact/`).
6. **Automation.** Danny's run followed the README by hand. Ours is one command from an empty brain to `report.json`. It checks before loading (MCP tools, the OpenRouter key, an empty brain), uses `verify_mapping.py` unchanged for the 19/19 map, pins the capture and map digests in `observations.json`, and scores with `score.py` unchanged.
