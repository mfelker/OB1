# Live adapter check (T037, quickstart V5)

Research R4 and R11. Run with the harness's own clients (`harness/{http,mcp,rest,consumer,settings}.py`) from a scratch export of `contrib/mfelker/retrieval-benchmark` at `8306c602`, reading a mode-600 env file outside every repo. No key value is recorded here.

## Cloud: `ob1-selfhosted-llm-test` (2026-12-04)

Setup (T036), owner present:

- The project was paused (Free plan) and was restored by the owner from the dashboard. CLI 3.4.0 has no restore command.
- Read-only checks (`supabase db query --read-only`): `match_thoughts(vector, double precision, integer, jsonb)` and `upsert_thought(text, jsonb)` present; `thoughts.embedding` is `vector(1536)`; 45 rows (spec 007's test data); no foreign key references `thoughts`, so `wipe` cannot be blocked by 007's attachment table.
- Upstream `server/` at `238df6cefd307745d1fe49d10b96797903bf25ac` deployed as Edge Function `open-brain-mcp` with `--no-verify-jwt` (owner consented to `--yes`). The deployed `index.ts` SHA-256 equals `git show 238df6ce:server/index.ts` (`bf670fc5…`). It embeds with `openai/text-embedding-3-small` (hard-coded in `server/index.ts`).
- The owner reissued `MCP_ACCESS_KEY` (also used by 007's `thought-attachments`, which nothing depends on now). `OPENROUTER_API_KEY` was already set.
- `tools/list` with a wrong key: JSON-RPC `-32001`, HTTP 200.

| Check | Result |
|-------|--------|
| Env file fields | all five present |
| Service key style | `sb_secret_`: sent as `apikey` only, no `Authorization` header (R4) |
| MCP `tools/list` | `capture_thought`, `fetch`, `list_thoughts`, `search`, `search_thoughts`, `thought_stats` |
| REST identifier | `jwejhhssrpukkhcdmwhw` |
| REST count (`HEAD`, `Prefer: count=exact`) | 45 |
| REST embedding dimensions (one stored row) | 1536 |
| REST `DELETE ?id=in.(00000000-0000-0000-0000-000000000000)` | 2xx |
| REST count after | 45 (nothing removed) |
| OpenRouter `GET /api/v1/key` | 200 |

No adapter change was needed.

## Self-hosted: scratch 006 stack `ob1-bench015` (2026-12-04)

Setup is in `../selfhosted/README.md`. The env file was built from the stack's generated `.env` without printing it.

| Check | Result |
|-------|--------|
| Env file fields | all five present |
| Service key style | JWT: sent as `apikey` and `Authorization: Bearer` (R4) |
| MCP `tools/list` | `capture_thought`, `fetch`, `list_thoughts`, `search`, `search_thoughts`, `thought_stats` |
| REST identifier | `localhost:8000` |
| REST count | 0 (a fresh database) |
| REST embedding dimensions | not measurable on an empty brain (`IndexError`, no row). The run measures it after loading, and `run.json` records 1536 |
| REST `DELETE ?id=in.(00000000-0000-0000-0000-000000000000)` | 2xx |
| REST count after | 0 |
| OpenRouter `GET /api/v1/key` | 200 |

No adapter change was needed.
