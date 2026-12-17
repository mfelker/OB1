# T052: live check behind the pinned gateway

**When and where.** Run 2026-12-17 on the owner's laptop (Apple M4 Max, macOS 15.7.2), following `quickstart.md` part 2:

- **Stack:** spec 006's recipe `recipes/self-hosted-supabase-mcp` from fork `main` (`8d78529b`), with `setup.sh` at its pin `self-hosted/v0.8.5`: `envoyproxy/envoy:v1.39.6` gateway and `supabase/edge-runtime:v1.79.2`.
- **Function:** `integrations/self-hosted-llm-mcp` from `contrib/mfelker/self-hosted-public-key` at `25f491e5`.
- **Models:** Ollama 0.40.19 on the host, with `qwen3-embedding:4b` and `llama3.1:8b`.

A local Compose override published the gateway on `127.0.0.1:8000` only and passed `MCP_PUBLIC_ACCESS_KEY` to `functions` from a mode-600 file. `setup.sh` left `supabase/docker/.env` at mode 644, so it was set to 600 before use.

Both keys came from `openssl rand -hex 32`. The driver read them from their files and never printed them. Every saved output had both keys and their first 8 characters replaced before it was written, and a final scan found no 64-character hex string and no key fragment. The stack was removed with `docker compose down -v` and the scratch folder deleted.

Raw output is in the numbered files here.

| Check | Result | File |
|-------|--------|------|
| Setup check with the original key | `ok: true`, `public_access` `on`, all seven checks pass, no warning | `01-table.txt` |
| `tools/list` with the public key | 200, the six tools | `01-table.txt` |
| Capture, then search, through `/public` | saved; found through `/public` and at `F` with the original key | `01-table.txt` |
| No key, a wrong key, the original key as Bearer, `x-brain-key` or `?key=` | 401 each, with the contract body | `01-table.txt` |
| The public key as `?key=` or `x-brain-key` | 401 each | `01-table.txt` |
| The public key with a 300 KB body, with a stated length and chunked | 413 each | `01b-rerun.txt` |
| 50 MB with no key | 401 (no platform 503 this time) | `01-table.txt` |
| `GET` with the key; `OPTIONS` with the key | 405 each | `01-table.txt` |
| `OPTIONS` without the key | 401 | `01-table.txt` |
| `F/public/setup-check` with the key | 404 | `01-table.txt` |
| `F/public/../setup-check` (sent as is) with the public key | 401: the gateway delivers it to the original address | `01-table.txt` |
| A batch with the key | 400 | `01-table.txt` |
| Look-alikes `/PUBLIC` and `/publicx` with the key | 404 each | `01-table.txt` |
| `/public%2Fsetup-check` with the key | 400 from the gateway, before the function (research R2) | `01-table.txt` |
| `/%70ublic` and `//public` | the gateway turns each into `/public` (research R2): 200 with the public key, 401 without it or with the original key | `01-table.txt`, `01b-rerun.txt` |
| Original address: wrong key; right key with 300 KB; right key `tools/list` | 401; 413; 200 | `01-table.txt`, `01b-rerun.txt` |
| `F/public/../?key=<original>` (sent as is) | **200 with the six tools.** The gateway turns it into the original address, where `?key=` works. This is the known weakness the README states (FR-006, Q8, Accepted Risks) | `01-table.txt` |
| A capture whose client disconnects at 0.3 s | `public_thought_saved` and `public_tool_call` (`ok: true`) both logged; the thought is stored with its embedding | `01-table.txt`, `02b-events.txt` |
| The function's log | 24 event lines with exactly the contract's fields: 19 `public_refused` (11 × 401, 3 × 404, 2 × 405, 2 × 413, 1 × 400), 3 `public_tool_call`, 2 `public_thought_saved`, each matching a request above. No line for the original address or for `tools/list` | `02b-events.txt` |
| Keys in the log | neither key, in full or as its first 8 characters, in 88 log lines; none in the recreated containers' logs | `02b-events.txt`, `03-rotate.txt` |
| Change the public key, recreate `functions` | the old key 401, the new key 200, the original key still 200 at `F` | `03-rotate.txt` |
| Clear the public key, recreate `functions` | 401 for the last key, no key and the original key as Bearer; `public_access` `off`, `ok: true` | `03-rotate.txt` |

## Notes

- **The driver had a mistake on the first pass.** A wrong file path meant the three 300 KB requests never ran; `01-table.txt` shows them as FAIL with no status. They were rerun with the path fixed (`01b-rerun.txt`), and all three got 413.
- **One expected value was wrong on the first pass.** The `/%70ublic` row expected 404. Research R2 had already measured that this gateway decodes it to `/public`. The rerun shows it behaves as the public address in every case, including 401 without the key, so this is not a bypass.
- **The runtime prefixes every `console.log` line with `[Info]` and a space.** The README's `grep '"event":"public_'` still finds the lines. The README now says so (`17f83445`).
- **Five other log lines** are the runtime's own notices about connections cut short (the disconnected client and the refused large bodies). They hold no key and no request content.
- **Not covered here:** Supabase Cloud, the tunnel, and a real Claude connector. These belong to the recipe spec.
