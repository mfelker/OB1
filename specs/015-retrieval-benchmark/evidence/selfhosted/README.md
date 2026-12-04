# Self-hosted v1 run (T040)

A scratch spec 006 stack on this Mac. No key value is recorded here.

## Setup (T036), owner present

- A scratch export of fork `main` at `f876a7d17c9919ead80e547c0db4787c9b757474` (`integrations/self-hosted-llm-mcp/` last changed at `73ee7263`) holds `recipes/self-hosted-supabase-mcp/`. `sh setup.sh` cloned Supabase self-hosted `v0.8.5` and generated fresh secrets.
- Models in its `.env`: `EMBEDDING_API_BASE=http://host.docker.internal:11434/v1`, `EMBEDDING_MODEL=qwen3-embedding:4b`, `CHAT_MODEL=llama3.1:8b`, all through Ollama on the host. `docker compose -p ob1-bench015 up -d`: `db`, `rest`, `api-gw`, `functions` and `storage` healthy, `ob1-init` exited 0.
- `/setup-check`: all 7 checks `ok`, including `embedding_dimension` (1536).
- The backend revision given to the harness is the fork `main` commit above.

## Attempt 1: stopped on the consumer

The run used the Cloud attempt 2 settings, `{"max_tokens": 32, "reasoning": {"enabled": false}}`. Loading, the 19/19 map and all 10 searches completed. The run then stopped (exit 1): `case c-exact: the consumer reply was not an exact label`. Haiku answered `insufficient_evidence` followed by an explanation, using the full 32 tokens. Every other reply was a bare label. The directory is kept as `stopped-c-exact/` (`scan` clean). The owner added `"stop": ["\n"]` for both runs, then wiped the scratch brain by typing `localhost:8000`.

## Attempt 2: complete, the v1 self-hosted result

- The run used the same consumer and settings as Cloud attempt 3: `anthropic/claude-haiku-5.5`, `{"max_tokens": 32, "reasoning": {"enabled": false}, "stop": ["\n"]}` (FR-014). Exit 0. The directory is `run-v1/` (byte-identical to the scratch run, `scan` clean on both).
- `run.json`: `status: complete`, `embedding_model: qwen3-embedding:4b`, `embedding_dimensions: 1536`. The consumer served `anthropic/claude-haiku-5.5`.
- The digests match and re-scoring equals `report.json`. `cleanup` brought the count to 0.

| Metric | Self-hosted v1 |
|--------|----------------|
| recall@5 | 7/7 |
| recall@10 | 7/7 |
| MRR@10 | 7/7 (every first support at rank 1) |
| abstentions | 3/3 |
| decisions | 9/10 (`c-exact`: `insufficient_evidence`, support at rank 1) |
| error cases | 0/10 |
| duplicate / stale / misleading exposure@10 (slots) | 3/56, 3/56, 7/56 |

The comparison with Cloud and with Danny's run is T043 (`../comparison.md`).
- Teardown: `docker compose -p ob1-bench015 down -v`; no `ob1-bench015` container remains (the older, stopped `ob1-006-pgtest` is unrelated and untouched). The bind-mounted database folder stays in the scratch export, which is outside every repo.
