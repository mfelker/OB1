# Draft reply for #529 (T045): NOT POSTED

Status: wording approved by the owner (2026-12-04). Not posted: it goes up with the upstream PR (T055).

---

Thanks again, @dannymitchelldev. The bundle was easy to work with. I ran it on two backends, and the retrieval results match yours.

**What I built around it.** I imported the ZIP unchanged: the hashes are pinned by a test, your README is kept as `BENCHMARK.md`, and your LICENSE is kept. Around it I added a standard-library harness, `live_run.py`, which follows your README procedure end to end in one command. It loads the 19 texts into an empty brain, exports them, and verifies the 19/19 map with your `verify_mapping.py`. Then it calls MCP `search` once per question, asks the `ob1-consumer-v1` prompt through OpenRouter, writes `observations.json` with the capture and map digests, and scores it with your `score.py`. It refuses a brain that isn't empty and checks the MCP tools and the OpenRouter key before writing anything. It stops before scoring if a label isn't exact, as your README says.

**Results** (limit 10, threshold 0.50, empty filter, as in your run):

| | Yours (fork `89bfd05`, local Supabase) | Supabase Cloud, upstream `server/` at `238df6c` | Self-hosted (lean Supabase stack + `self-hosted-llm-mcp`) |
|---|---|---|---|
| Embeddings | `text-embedding-3-small` | `text-embedding-3-small` | `qwen3-embedding:4b` (Ollama), 1536 dims |
| recall@5 | 7/7 | 7/7 | 7/7 |
| recall@10 | 7/7 | 7/7 | 7/7 |
| abstentions | 3/3 | 3/3 | 3/3 |
| decisions | 10/10 | 9/10 | 9/10 |

Both decision misses are `c-exact`. `r-identifier` was ranked first, and the consumer (`anthropic/claude-haiku-5.5`) still answered `insufficient_evidence`, consistently across repeat runs. So that's the consumer, not retrieval. Which consumer model did you use?

The largest difference is volume. At the same 0.50 threshold, the Qwen3 brain returned 56 rows across the 10 questions against Cloud's 22. That includes 10 for `c-conflicted` and 7 for the unanswerable `c-missing`. The top of each list is nearly the same, so recall doesn't move, but the consumer has more noise to read. The exposure metrics capture it nicely.

**Two things I learned that might be useful for the README:**

1. **The consumer prompt and exact labels.** The prompt lays out the labels as `supported — <description>`, and several Claude models copy that shape. Sonnet 5.5 answered `supported — The first evidence item…` on every case, and its reasoning can't be turned off on OpenRouter. Opus wrapped the label in `**…**`. What worked was Haiku 5.5 with reasoning off, `max_tokens` 32 and a newline stop sequence. It might be worth saying in the README that a bare-label consumer setup is needed, or naming the one you used.
2. **A gap in `test_score.py`.** While characterizing the scorer before building on it, I applied small mutations to a copy of `score.py`. Changing `rank <= 5` to `rank < 5` in the recall@5 count still passes all 12 tests, because no fixture puts a supporting record at exactly rank 5. A test with support at rank 5 (and one at rank 6) would pin the boundary. I left your files byte-identical, so this is just a suggestion.

The import, the harness, both run directories and the tests (163, stdlib only, Python 3.10+) are in my fork as a recipe, `recipes/retrieval-benchmark/`. If it looks right to you, I'd like to open it here as a recipe PR, with you credited as co-author of the benchmark, and I'd welcome your review. Happy to change anything in how it's packaged.
