# Self-Hosted LLM MCP Server

> Open Brain's six MCP tools as a Supabase Edge Function that embeds and extracts metadata with a model server you run yourself, with no cloud AI account.

## What It Does

This integration serves the same six tools as the core Open Brain server (`capture_thought`, `search_thoughts`, `list_thoughts`, `thought_stats`, `search`, `fetch`), so your AI clients need no change beyond the connector address. Instead of calling OpenRouter, it sends embedding and metadata requests to any OpenAI-compatible server you choose, such as Ollama or vLLM. It never falls back to a cloud default: if a model setting is missing, every tool fails and names the setting.

It is for owners who already run a Supabase-backed Open Brain and want their model traffic to stay on their own hardware.

How it differs from [`../kubernetes-deployment/`](../kubernetes-deployment/): both offer the same six tools and can talk to a local model. That integration runs on Kubernetes with plain Postgres. This one is a Supabase Edge Function that uses your existing Supabase database, and it deploys the same way on Supabase Cloud and on a self-hosted Supabase stack.

It also adds a `GET .../setup-check` route that tests your configuration, so you can see what is wrong before you capture a thought.

Optionally, it offers a second address, `.../public`, for use from the internet. It takes a separate public key as `Authorization: Bearer`, offers search and save, and refuses everything else. It is off until you set `MCP_PUBLIC_ACCESS_KEY`. See [Public access](#public-access-optional).

## Prerequisites

- A working Open Brain setup with the `thoughts` table, `match_thoughts` and `upsert_thought` created at **1536 dimensions** ([guide](../../docs/01-getting-started.md))
- The [Supabase CLI](https://supabase.com/docs/guides/cli) (for Supabase Cloud deploys)
- An OpenAI-compatible model server with one embedding model and one chat model. See [Choosing an embedding model](#choosing-an-embedding-model).
- For [public access](#public-access-optional) only: an HTTPS tunnel or proxy that forwards only the public address (`<function URL>/public`). This integration ships none.
- The model server must be reachable **from where the function runs**. A function on Supabase Cloud cannot reach `localhost` or a private network address on your machine. For Supabase Cloud, the server must be on the public internet over HTTPS behind an access key. See [Supabase Cloud reachability](#supabase-cloud-reachability).

## Credential Tracker

Copy this block into a text editor and fill it in as you go.

```text
SELF-HOSTED LLM MCP -- CREDENTIAL TRACKER
-----------------------------------------

FROM YOUR OPEN BRAIN SETUP
  Project URL:             ____________
  Secret key:              ____________

MODEL SERVER
  Embedding API base:      ____________   (ends in /v1)
  Embedding API key:       ____________   (leave blank if none)
  Embedding model:         ____________
  Chat API base:           ____________   (leave blank to reuse the embedding base)
  Chat API key:            ____________   (leave blank if none)
  Chat model:              ____________

GENERATED DURING SETUP
  MCP access key:          ____________
  MCP public key:          ____________   (optional; only for public access)
  Function URL:            ____________
  MCP connection URL:      ____________   (function URL + ?key=your-access-key)

-----------------------------------------
```

Generate the MCP access key with `openssl rand -hex 32`. If you turn on public access, make the public key the same way, as a second, different value.

## Configure

The function reads these settings from its environment on every request. Set them as function secrets (see the deploy steps below).

| Setting | Required | What it does |
|---------|----------|--------------|
| `EMBEDDING_API_BASE` | Yes | Base URL of the OpenAI-compatible server used for embeddings, for example `http://ollama:11434/v1`. Must start with `http://` or `https://`. |
| `EMBEDDING_API_KEY` | No | Access key sent as `Authorization: Bearer <key>` to the embedding server. Leave unset if the server needs none; no `Authorization` header is sent then. |
| `EMBEDDING_MODEL` | Yes | Embedding model name, for example `qwen3-embedding:4b`. It must be able to return 1536-dimension vectors. |
| `CHAT_API_BASE` | No | Base URL for the chat model used for metadata extraction. Falls back to `EMBEDDING_API_BASE`. |
| `CHAT_API_KEY` | No | Access key for the chat server. See the key rule below. |
| `CHAT_MODEL` | Yes | Chat model name, for example `qwen3:4b`. There is no fallback between the two model settings. |
| `FETCH_TIMEOUT_MS` | No | Milliseconds to wait for each model request. Default `60000`. |
| `MCP_ACCESS_KEY` | Yes | The key your MCP client sends in the `x-brain-key` header or the `?key=` query parameter. If it is unset, every request is refused. Use at least 32 characters; a shorter key gets a `weak_access_key` warning in the setup check. |
| `MCP_PUBLIC_ACCESS_KEY` | No | The public key, sent as `Authorization: Bearer <public key>` at the public address only. Unset or blank means public access is off. See [Public access](#public-access-optional). |

Rules to know:

- **Chat key rule.** `CHAT_API_KEY` falls back to `EMBEDDING_API_KEY` only when `CHAT_API_BASE` also falls back. If you point chat at a different server with `CHAT_API_BASE`, set `CHAT_API_KEY` yourself, or leave it unset for a server with no key. The embedding key is never sent to a different server.
- **Missing settings.** If `EMBEDDING_API_BASE`, `EMBEDDING_MODEL` or `CHAT_MODEL` is missing, every tool fails with a message naming each missing setting, and no request is sent to any model server. A base URL without `http://` or `https://` is treated the same way.
- **Strict timeout.** `FETCH_TIMEOUT_MS` must be a positive integer. A value such as `60s` or `0` is reported as a configuration error that fails every tool and the setup check. It does not silently fall back to the default.
- **Keep the timeout below 140000.** Both Supabase Cloud and a self-hosted stack stop a request after about 150 seconds. The setup check runs its model requests at the same time, so its worst case is about one timeout.
- **Shared environment.** On a self-hosted Supabase stack, every function in the stack sees the same environment, and Supabase Cloud secrets apply to the whole project. So one `FETCH_TIMEOUT_MS` also applies to any other Open Brain function you deploy in the same place that reads that name, such as `enhanced-mcp`. It means the same thing in each.
- **Key over http.** A key sent to an `http://` address travels unencrypted. The setup check warns about it. Use HTTPS for any endpoint that needs a key.

## Choosing an embedding model

Your Open Brain database stores 1536-dimension vectors. The function asks the model server for 1536 dimensions by sending `"dimensions": 1536` with each embedding request. A model must be able to produce that size, and the server must honor the field. If a server returns any other size, the function refuses to store the thought and names both sizes.

| Server | Status for this integration |
|--------|-----------------------------|
| **Ollama** 0.11.11 or newer | Candidate. Honors `dimensions` on `/v1/embeddings`. Pair it with `qwen3-embedding:4b`, which has a native size of 2560 and can be reduced to 1536. |
| **vLLM** | Fallback. Start it with `--hf-overrides '{"is_matryoshka": true}'` for `Qwen/Qwen3-Embedding-4B`. Without that flag, vLLM rejects the `dimensions` field. |
| **llama.cpp** (`llama-server`) | Not usable. It ignores `dimensions` and returns the model's native size. |
| **LM Studio** | Untested. Its documentation lists no parameters for embeddings. |

Smaller models do not work for this: `qwen3-embedding:0.6b` is native 1024 and cannot produce 1536. A model that natively returns 1536 dimensions also works.

**The `dimensions` retry.** Every embedding request asks for `dimensions: 1536`. If the server answers HTTP 400 or 422 with a body that mentions "dimension" or "matryoshka" (for example Ollama's `dimensions ... exceeds embedding length`, or vLLM's "does not support Matryoshka embeddings"), the function retries once without the field. Whatever comes back must still be exactly 1536 numbers, or the capture is refused and the message names both sizes. In practice, vLLM owners must start the server with `--hf-overrides '{"is_matryoshka": true}'` for a Matryoshka model such as Qwen3-Embedding, so the field is accepted. Otherwise the retry returns the native size and the capture is refused. llama.cpp ignores the field, so it always returns its native size.

These findings come from server documentation and source code, not from a live run. See the table below for what has been checked on real hardware.

### Tested with (known good, not a minimum)

This table records the environment where one embedding and chat setup was checked end to end. It describes a setup that worked once. It is not a list of minimum requirements.

| Item | Value |
|------|-------|
| Self-hosted Supabase version | Official Docker Compose stack from `supabase/supabase` commit `a522111` (2026-11-26): `supabase/postgres:17.6.1.136`, `postgrest/postgrest:v14.18`, `supabase/edge-runtime:v1.79.2`, `envoyproxy/envoy:v1.39.6` gateway |
| Supabase CLI version (Cloud deploys) | Supabase CLI 3.4.0, deploying to a Supabase Cloud project (us-east-2) that reached the model server through the tunnel variant below (Caddy 2.11.9 + Tailscale Funnel) |
| Model server and version | Ollama 0.40.18, on the same machine as the stack |
| Embedding model and digest | `qwen3-embedding:4b` (id `df5bd2e3c74c`, Q4_K_M, native size 2560) |
| Chat model and tag | `llama3.1:8b` (id `46e0c10c039e`) |
| Length of one embedding response with `dimensions: 1536` | 1536 (unit length); 2560 without `dimensions` |
| Machine RAM | 48 GB |
| Machine GPU | Apple M4 Max (integrated) |

## Steps

1. Pick and start your model server (see [Choosing an embedding model](#choosing-an-embedding-model)). With Ollama:

   ```bash
   ollama pull qwen3-embedding:4b
   ollama pull qwen3:4b
   ```

2. Fill in the [Credential Tracker](#credential-tracker).
3. Deploy the function, either to [Supabase Cloud](#deploy-to-supabase-cloud) or to [an existing self-hosted stack](#deploy-to-an-existing-self-hosted-stack).
4. If you deployed to Supabase Cloud, make the model server reachable ([Supabase Cloud reachability](#supabase-cloud-reachability)).
5. [Run the setup check](#run-the-setup-check) and fix anything it reports.
6. Add the connector to your AI client: Settings, Connectors, Add custom connector, and paste your MCP connection URL (the function URL followed by `?key=your-access-key`). The client lists the six tools.
7. Capture a thought, then search for it by its exact text and by a paraphrase.

### Deploy to Supabase Cloud

From the root of your Open Brain project, with the Supabase CLI logged in and linked to your project:

1. Copy this folder to `supabase/functions/self-hosted-llm-mcp/` in your project.
2. Deploy with JWT verification off. MCP clients send only the access key, not a Supabase token:

   ```bash
   supabase functions deploy self-hosted-llm-mcp --no-verify-jwt
   ```

3. Set the secrets. Use placeholder values from your tracker. Skip the `*_API_KEY` lines for a server with no key:

   ```bash
   supabase secrets set \
     MCP_ACCESS_KEY=your-access-key \
     EMBEDDING_API_BASE=https://models.example.com/v1 \
     EMBEDDING_API_KEY=your-model-key \
     EMBEDDING_MODEL=qwen3-embedding:4b \
     CHAT_MODEL=qwen3:4b
   ```

   Add `CHAT_API_BASE`, `CHAT_API_KEY` or `FETCH_TIMEOUT_MS` the same way if you need them. Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to the function itself.
4. Your function URL is `https://<project-ref>.supabase.co/functions/v1/self-hosted-llm-mcp`.

### Deploy to an existing self-hosted stack

This applies to the official Supabase Docker Compose stack. The stack itself is not part of this integration.

1. Copy this folder to `docker/volumes/functions/self-hosted-llm-mcp/` in your Supabase stack.
2. Add the settings from the [Configure](#configure) table to the environment of the `functions` service. The stack pins `COMPOSE_FILE` in its `.env`, so a plain `docker-compose.override.yml` is ignored. Put the settings in a file such as `docker-compose.ob1-llm.yml` with a `services: functions: environment:` block, then register it with `sh run.sh config add ob1-llm`. The router passes the container environment to every function, so there is no per-function setting.
3. Recreate the functions container so it picks up the new environment: `docker compose up -d --force-recreate functions`. A plain `docker compose restart functions` keeps the old environment.
4. Make sure `FUNCTIONS_VERIFY_JWT=false` in the stack's `.env`. That is the default. MCP clients send only the access key.
5. Your function URL is `http://<host>:8000/functions/v1/self-hosted-llm-mcp`.

If the model server runs on the same machine as the stack (for example Ollama on a laptop), the containers cannot reach it at `localhost`. On Docker Desktop use `EMBEDDING_API_BASE=http://host.docker.internal:11434/v1`. On Linux, add `extra_hosts: ["host.docker.internal:host-gateway"]` to the `functions` service.

The stack's API gateway is Envoy by default (Kong is an optional overlay). Neither requires an `apikey` on `/functions/v1/`, so the access key alone reaches the function.

Warning: JWT checking on the Compose stack is one setting for all functions. With `FUNCTIONS_VERIFY_JWT=false`, every function in that stack is reachable without a Supabase JWT, so each one must check its own credentials. The functions container also hands `SUPABASE_SERVICE_ROLE_KEY` to every function. If you need `FUNCTIONS_VERIFY_JWT=true` for other functions, the only option is a local edit to `volumes/functions/main/index.ts` that exempts this function by name. Supabase does not document that, and you must redo the edit after each stack update. This README gives no patch.

These files change often, so each link is pinned to a commit:

- [`docker-compose.yml`](https://github.com/supabase/supabase/blob/160f233b4e/docker/docker-compose.yml) (the `VERIFY_JWT` variable and its TODO)
- [`volumes/functions/main/index.ts`](https://github.com/supabase/supabase/blob/3580c144a4/docker/volumes/functions/main/index.ts) (the single `VERIFY_JWT` switch and the shared import map)
- [`volumes/api/envoy/lds.template.yaml`](https://github.com/supabase/supabase/blob/a522111/docker/volumes/api/envoy/lds.template.yaml) (the default gateway's `functions-v1-all` route: RBAC `allow_all`, no key requirement)
- [`volumes/api/kong.yml`](https://github.com/supabase/supabase/blob/1b5d89f78a/docker/volumes/api/kong.yml) (the optional Kong gateway's `functions-v1` route, also with no key requirement)

### Supabase Cloud reachability

A function on Supabase Cloud runs on the public internet. It can reach your model server only if that server is on the public internet over HTTPS, behind an access key enforced in front of it. This integration ships no tunnel tooling. The worked example below uses a reverse proxy that you run next to the model server. Any proxy or tunnel that serves HTTPS and rejects requests without the key works the same way.

Example with [Caddy](https://caddyserver.com/), Ollama on the same machine, and the placeholder host `models.example.com`:

1. Point a DNS record for `models.example.com` at the machine, and open ports 80 and 443 to it. Keep Ollama's own port (11434) closed to the internet.
2. Choose a model key, for example with `openssl rand -hex 32`. Write it in your tracker.
3. Put this in your Caddyfile. Caddy gets an HTTPS certificate for the host by itself. Requests without the exact header get a 401 and never reach Ollama:

   ```text
   models.example.com {
       @authorized header Authorization "Bearer your-model-key"
       handle @authorized {
           reverse_proxy localhost:11434 {
               header_up Host localhost:11434
           }
       }
       handle {
           respond "Unauthorized" 401
       }
   }
   ```

4. Reload Caddy, then test from another machine:

   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" https://models.example.com/v1/models
   curl -s -o /dev/null -w "%{http_code}\n" -H "Authorization: Bearer your-model-key" https://models.example.com/v1/models
   ```

   The first prints `401`. The second prints `200`. If the first also prints `200`, the request is not reaching your site block: Caddy answers a host it has no site for with an empty `200`. Check that the second command returns a model list, not an empty body.
5. Set the secrets so the function sends the same key:

   ```bash
   supabase secrets set \
     EMBEDDING_API_BASE=https://models.example.com/v1 \
     EMBEDDING_API_KEY=your-model-key
   ```

   If chat uses the same server, leave `CHAT_API_BASE` and `CHAT_API_KEY` unset so they inherit these values. If chat is on a different server, set `CHAT_API_BASE` and `CHAT_API_KEY` for it.
6. Run the setup check. The reachability checks should now pass.

**Variant without a public IP (tested): a tunnel.** If the model server is behind NAT (a home network, a hotel), a tunnel such as [Tailscale Funnel](https://tailscale.com/kb/1223/funnel) can provide the public HTTPS address instead of DNS and open ports. Run Caddy on the loopback interface only, and let the tunnel forward to it. A tunnel forwards its own public hostname in the `Host` header, so the site must accept any host:

```text
http://:8443 {
    bind 127.0.0.1
    @authorized header Authorization "Bearer your-model-key"
    handle @authorized {
        reverse_proxy localhost:11434 {
            header_up Host localhost:11434
        }
    }
    handle {
        respond "Unauthorized" 401
    }
}
```

Then run `tailscale funnel --bg 8443`, test the printed `https://<machine>.<tailnet>.ts.net` address as in step 4, and use it as `EMBEDDING_API_BASE` (with `/v1`) in step 5. Turn the tunnel off when you no longer need it: `tailscale funnel --https=443 off`.

The setup check cannot tell whether an unkeyed `http://` endpoint is exposed to the internet. Keeping the endpoint behind HTTPS and a key is your responsibility.

## Run the setup check

The setup check is an HTTP route on the function, not an MCP tool. Send the access key in the `x-brain-key` header. Prefer the header over the `?key=` query parameter, because query strings can end up in access logs.

```bash
curl -s -H "x-brain-key: your-access-key" \
  "https://<project-ref>.supabase.co/functions/v1/self-hosted-llm-mcp/setup-check"
```

On a self-hosted stack, use `http://<host>:8000/functions/v1/self-hosted-llm-mcp/setup-check`.

The response is JSON. Read the HTTP status and the `checks` list:

| Status | Meaning |
|--------|---------|
| 200 | `"ok": true`. Every check passed. Warnings do not change this. |
| 503 | At least one check failed. Read `checks` to see which. |
| 401 | The access key is missing or wrong. Since the public-access change, this is a real HTTP 401, not the earlier HTTP 200 with a JSON-RPC error. See [A 401 now replaces the old HTTP 200](#a-401-now-replaces-the-old-http-200). |
| 500 | The check itself crashed. The body reads `Setup check failed unexpectedly.` |
| 502 or 504 with no JSON body | The Supabase gateway answered, not the function. The function did not respond. |

Each entry in `checks` has an `id`, a `role` (`embedding` or `chat`) where it applies, `ok`, and a `reason` when it failed:

| Check id | What it tests |
|----------|---------------|
| `config` | All required settings are present and valid. When this fails, every other check is skipped and no request is sent to any model server. |
| `embedding_reachable`, `chat_reachable` | The server answers `GET <base>/models` with something other than 401 or 403. |
| `embedding_model`, `chat_model` | The model is listed by the server, or a real request to it succeeded. |
| `embedding_dimension` | A real embedding of a sample sentence returns exactly 1536 numbers. |
| `chat_metadata` | A real chat request returns usable metadata. |

Other fields:

- `warnings` lists problems that do not fail the check. `key_over_http` means a key is set for an `http://` endpoint. `weak_access_key` means `MCP_ACCESS_KEY` is under 32 characters.
- `public_access` reports `{ "state": "off" }`, `{ "state": "on" }` or `{ "state": "misconfigured", "reason": "..." }`. See [Set up public access](#set-up-public-access).
- A `weak_access_key` warning means `MCP_ACCESS_KEY` is shorter than 32 characters. It does not fail the check.
- `thoughts.other_model` is how many stored thoughts were embedded by a different or unknown model. See [Switching an existing brain](#switching-an-existing-brain).
- `config` shows each role's base, model and whether a key is set. It never shows a key.

## Public access (optional)

Public access gives AI clients that call from the internet, such as a Claude connector, a second address that takes a different key from the one you use at home. It is off by default. Nothing here changes for you if you never set `MCP_PUBLIC_ACCESS_KEY`.

The two addresses, where `F` is your function URL:

| Address | Key | Setup check | Tools |
|---------|-----|-------------|-------|
| `F` (the original address) | `MCP_ACCESS_KEY` in `x-brain-key` or `?key=` | Yes, at `F/setup-check` | All six |
| `F/public` (the public address) | `MCP_PUBLIC_ACCESS_KEY` as `Authorization: Bearer <public key>` | Never | All six, over POST only |

Each key works at one address only. The public address refuses the original key in every form. The original address refuses the public key. The public address also refuses any request with a `key` value in its URL or an `x-brain-key` header, even next to the right public key, so a key never lands in a logged address.

### Set up public access

1. Make a public key with a random generator, and write it in your tracker. It must differ from `MCP_ACCESS_KEY`:

   ```bash
   openssl rand -hex 32
   ```

2. Set it as a function secret, in the same way as the other settings. On Supabase Cloud:

   ```bash
   supabase secrets set MCP_PUBLIC_ACCESS_KEY=<public key>
   ```

   On a self-hosted stack, add `MCP_PUBLIC_ACCESS_KEY` to the `functions` service environment and recreate the container, as in [Deploy to an existing self-hosted stack](#deploy-to-an-existing-self-hosted-stack).

3. Check it with the setup check at the original address, using the original key (see [Run the setup check](#run-the-setup-check)). The report must show `"public_access": { "state": "on" }`. If it shows `misconfigured`, the `reason` says why, and the public address refuses every request until you fix it:

   | `reason` | Fix |
   |----------|-----|
   | `MCP_PUBLIC_ACCESS_KEY is the same as MCP_ACCESS_KEY.` | Make a different public key. |
   | `MCP_PUBLIC_ACCESS_KEY is shorter than 32 characters.` | Use `openssl rand -hex 32`. |
   | `MCP_PUBLIC_ACCESS_KEY contains a space or a character that can't be sent in a header.` | Use letters and digits, as `openssl rand -hex 32` makes. |
   | `MCP_ACCESS_KEY is shorter than 32 characters; public access needs a longer one.` | Make a longer original key. Public access stays blocked while the original key is short. |

   `misconfigured` makes the report's `ok` false and the status 503. `off` and `on` do not affect `ok`. The report never shows either key.

4. Put an HTTPS tunnel or proxy in front of the function, and expose **only** the public address, `<function URL>/public`. Do not expose the original address. This integration does not ship the tunnel. A separate remote-access recipe is planned for it.
5. Confirm from outside, from a machine that is not on your network, that a request without the key is refused. Use your public HTTPS address, with no key:

   ```bash
   curl -s -i -X POST "https://<your public host>/functions/v1/self-hosted-llm-mcp/public" \
     -H "Content-Type: application/json" \
     -d '{}'
   ```

   Expected: `HTTP 401`, a `WWW-Authenticate: Bearer` header, and the body `{"error":"Unauthorized: missing or invalid authentication."}`. Then confirm the key works, listing the tools:

   ```bash
   curl -s -X POST "https://<your public host>/functions/v1/self-hosted-llm-mcp/public" \
     -H "Authorization: Bearer <public key>" \
     -H "Content-Type: application/json" \
     -H "Accept: application/json, text/event-stream" \
     -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
   ```

   Expected: the six tools. Also try the original address through the tunnel (without a key), and `<public address>/../setup-check`. See [Expose only the public address](#expose-only-the-public-address).
6. Give your AI client the public address and the public key. Where the client takes a key, it sends it as `Authorization: Bearer`.

### What the public address does

- **Tools.** Exactly these six: `search`, `fetch`, `search_thoughts`, `list_thoughts`, `thought_stats` and `capture_thought`. A tool added later does not appear there unless it is added to that list on purpose. The schemas and annotations match the original address.
- **Refusals.** A request without the right key gets HTTP 401 with `WWW-Authenticate: Bearer` and the body `{"error":"Unauthorized: missing or invalid authentication."}`. The reply is the same for a missing, wrong or misconfigured key, for any method, and it never says which applied. It is decided before the body is read, and no database or model server is contacted.
- **With the right key:**

  | Request | Status | Body |
  |---------|--------|------|
  | A method other than POST | 405, with `Allow: POST` | `{"error":"Method not allowed."}` |
  | A body above 256 KiB (262,144 bytes), whether or not it states its length | 413 | `{"error":"Request body too large."}` |
  | A look-alike path (see below) | 404 | `{"error":"Not found."}` |
  | A JSON array body, a batch | 400 | `{"error":"Batch requests are not accepted."}` |

  Claude does not send batches.
- **Setup check.** `<public address>/setup-check` gives 401 without the public key and 404 with it. It shows no configuration.
- **Look-alike paths.** A path below the function whose segment starts with `public` after decoding, in any letter case (`/PUBLIC`, `/publicx`, `/public;a=b`, `/%70ublic`), or that hides a `/` or `\` before such a part, follows the public rules: 401 without the public key, 404 with it. The public address itself is `/public`, in that exact spelling, with at most one trailing slash.
- **No cross-site headers.** The public address sends no `Access-Control-*` headers. Claude connects from a server and does not need them.
- **Model server address.** A tool error at the public address shows `[model server]` where the original address names the model server's address. The original address keeps the full message for troubleshooting.
- **Saved thoughts.** A thought saved at the public address is stored exactly as one saved at the original address. Nothing marks where it came from. Both addresses use one brain.
- **Every request.** Each request is checked for its own key. No session or earlier request stands in for one.

### Expose only the public address

Point your tunnel or proxy at `<function URL>/public` and nothing else. The server cannot tell which address a tunnel forwards, so what you expose is your decision.

- **Do not rely on the original address staying hidden.** Some gateways tidy a path before the function sees it. With the pinned self-hosted gateway, `<function>/public/../setup-check`, also with the dots encoded, arrives at the function as `<function>/setup-check`, the original address. A tunnel that forwards `/public/../` unchanged gives a stranger a way to the original address.
- **What protects the original address then.** A request without the original key gets 401 before its body is read. A body above 256 KiB gets 413. A short original key (under 32 characters) is a setup-check warning, and it blocks public access altogether. The `?key=` form still works there, which is a known weakness kept for clients that cannot send a header, because a key in an address can end up in logs. Use `x-brain-key` where your client can, and a long random `MCP_ACCESS_KEY` always.
- **Test it from outside.** Try `<public address>/../setup-check` and `<public address>/../?key=<original key>` against your tunnel, and expect them to fail. If one reaches the function, fix the tunnel rule. Do the test with a key you can change afterwards.
- **Do not deploy the function under the name `public`.** Every path would then count as public or a look-alike. It fails closed, so nothing leaks, but nothing works either.
- **Claude's sign-in lookups.** After a 401, Claude asks the tunnel's host for sign-in details at `/.well-known/` addresses. Those never reach this function. Make sure your tunnel answers them with a 404.

### Read the log of public calls

The function writes one JSON line per event on its normal log output. For a self-hosted stack:

```bash
docker compose logs functions | grep '"event":"public_'
```

The runtime puts its own prefix before each line, for example `[Info]`, and Compose adds the service name; the JSON follows.

On Supabase Cloud, read the function's logs in the Supabase dashboard. These are the three line shapes, with the time in UTC:

```json
{"event":"public_refused","time":"2026-12-17T05:00:00.000Z","status":401}
{"event":"public_thought_saved","time":"2026-12-17T05:00:01.000Z","thought_id":"6f0c0c5e-0000-4000-8000-000000000000"}
{"event":"public_tool_call","time":"2026-12-17T05:00:01.000Z","tool":"capture_thought","ok":true}
```

- `public_refused`: one per refused request at the public address or a look-alike. `status` is 400, 401, 404, 405 or 413.
- `public_thought_saved`: written at the moment a thought is stored, or may have been stored, before any reply is sent. So it is logged even when the caller never reads the reply.
- `public_tool_call`: one per accepted tool call, with `tool` (one of the six names, or `unknown`) and `ok`. `ok` is false when the tool reports an error, the arguments are invalid, the tool is unknown, or the reply cannot be read.

No line holds a key, a path, a query, a header, a search text, a thought text or a result. Requests that are not tool calls, such as `tools/list`, and anything at the original address write no line.

Two limits apply:

- **Keep the logs.** Strangers can flood the public address with refused requests, and a deployment that rotates logs quickly can lose your evidence. Limit the size of Docker's log files and set them to keep enough history for your needs, for example with the `logging` options of the `functions` service. Limiting how many lines are kept belongs to your deployment.
- **A logged ID may be an old thought.** Saving text that is already in your brain, word for word, refreshes that thought's metadata instead of adding a copy. So a `thought_id` may name a thought you wrote yourself. Check `created_at` before you remove anything.

### Change or clear the public key

- **Change it.** Make a new key with `openssl rand -hex 32`, set `MCP_PUBLIC_ACCESS_KEY` to it, and apply the setting (recreate the functions container on a self-hosted stack). From then on the old key gets 401, the new one works, and the original key is not affected.
- **Clear it.** Unset `MCP_PUBLIC_ACCESS_KEY` or set it to a blank value. The public address then gets 401 for every request. Tools that use the original key carry on.
- **A Claude connector must be removed and re-added.** A key saved in a Claude connector cannot be edited, so after a change you remove the connector and add it again with the new key.
- **If you think the key leaked,** change or clear it at once, then read the log (above) for saves.

### Remove planted thoughts

No tool deletes a thought. After a leak, find the saved IDs in the log and check each one in the Supabase SQL editor before you remove it:

```sql
select id, created_at, content
from thoughts
where id = '<thought id from the log>';
```

If `created_at` is older than the leak, it is a thought you wrote, refreshed by a repeat save. Leave it. If it was planted, remove that one row by its ID:

```sql
delete from thoughts
where id = '<thought id from the log>';
```

### Keep Claude's approval prompt on for saves

Claude can ask you to approve a tool call. Keep that on for `capture_thought`. It guards saves only, not reads: a search or fetch runs without a prompt, and what it returns goes to Claude.

### Accepted risks

You accept these by turning public access on.

- **The public key opens the whole brain.** It reads everything the original key can and saves new thoughts. It is a separate key, not a weaker one. It cannot edit or delete.
- **Harm from a leak outlasts the key.** Changing the key stops new access. Anything already read stays read. False thoughts stay in the brain, reach later AI sessions, and cannot be deleted with these tools.
- **Spotting misuse depends on the logs.** They show that a call was made, not who made it or what it returned, and only for as long as your deployment keeps them.
- **A key holder can save without limit,** which loads the model server and fills the disk.
- **Anthropic holds the key and sees results.** Claude stores the key and receives everything it searches or saves.
- **Some tunnels can read the traffic.** A tunnel that ends the encryption at its operator lets that operator see the key and your thoughts. The server cannot tell which kind you use.
- **Claude can be steered.** Text in a conversation, or in a saved thought, can lead Claude to search or save in ways you did not ask for. The server cannot tell the difference.
- **No limit on guesses.** The server keeps no state between requests, so it does not limit guesses or request rates. A random 64-character key makes guessing unrealistic. Rate limits belong in front of the server, with the tunnel.

### A 401 now replaces the old HTTP 200

Before this change, a missing or wrong key at the original address got HTTP 200 with a JSON-RPC error. It now gets HTTP 401 with `WWW-Authenticate: Bearer`, decided before the body is read, and the same body as at the public address. A client that retries without end on a 200 stops on a 401. The challenge names Bearer although the original address does not take it, because a 401 must name a scheme and clients look for this one. A right `x-brain-key` or `?key=`, the setup check and the tools work as before, with one new limit: a body above 256 KiB at the original address gets 413.

### What has been measured

The path and body behavior above was measured on the official Docker Compose stack pinned at `self-hosted/v0.8.5` (`envoyproxy/envoy:v1.39.6` gateway, `supabase/edge-runtime:v1.79.2`), on loopback with a probe function. That stack passes `Authorization: Bearer` to the function unchanged and returns the function's 401 and `WWW-Authenticate` intact, as long as `FUNCTIONS_VERIFY_JWT=false`. That setting covers every function in the stack, so each must check its own callers. With `FUNCTIONS_VERIFY_JWT=true`, the stack refuses every key this server uses.

- **Supabase Cloud's path handling is not measured.** Whether it tidies `/public/../` the way the pinned gateway does is unknown. Test it from outside, as above.
- **A gateway upgrade needs the check again.**
- **The finished function was checked live behind the pinned gateway** on 2026-12-17, on loopback with Ollama: every status in the tables above, a batch, look-alikes, a capture whose client disconnected (both log lines written, the thought stored), and a key change and clear. Neither key appeared in the function's log.
- **A real Claude connector test is pending.** In one earlier trial with a throwaway server, a fixed Bearer key worked from the Claude iOS app. One trial is not a guarantee.

## Expected Outcome

- The setup check returns HTTP 200 with `"ok": true`, and `thoughts.other_model` is `0` on a new brain.
- Your AI client lists the six tools: `capture_thought`, `search_thoughts`, `list_thoughts`, `thought_stats`, `search` and `fetch`.
- Capturing a thought returns `Captured as <type> ...`. The stored thought carries `metadata.embedding_model` with your embedding model's name, and `metadata.enrichment_status` of `complete`.
- Searching for the thought's exact text returns it as the top result, and a paraphrase of it also returns it.
- If you turned on public access: the setup check shows `"public_access": { "state": "on" }`, `<public address>` answers the public key and refuses everything else with the statuses above, and clients with the original key are unaffected.
- Your model server's log shows `/v1/embeddings` and `/v1/chat/completions` requests, and no cloud AI account is involved.

## Troubleshooting

**Issue: On Supabase Cloud, the setup check times out against a `10.x`, `192.168.x` or `172.16–31.x` address**
Solution: The model server is on a private network that Supabase Cloud cannot route to. The request is dropped silently, so the check reports a timeout after `FETCH_TIMEOUT_MS` instead of a quick "could not be reached". Follow [Supabase Cloud reachability](#supabase-cloud-reachability).

**Issue: A tool or the setup check says "Model endpoint not configured: missing ..."**
Solution: Set each setting the message names (see [Configure](#configure)). The same message appears for a base URL without `http://` or `https://` and for a `FETCH_TIMEOUT_MS` that is not a positive integer. On Supabase Cloud, new secrets apply after the next request. On a self-hosted stack, recreate the functions container (`docker compose up -d --force-recreate functions`); a plain restart keeps the old environment.

**Reference: exact message shapes**
Missing settings:

```text
Model endpoint not configured: missing EMBEDDING_API_BASE, EMBEDDING_MODEL. Set these as function secrets (see README → Configure).
```

Invalid settings (the setting name, then the reason in parentheses):

```text
Model endpoint not configured: invalid EMBEDDING_API_BASE (must start with http:// or https://), invalid FETCH_TIMEOUT_MS (must be a positive whole number of milliseconds). Set these as function secrets (see README → Configure).
```

When both kinds are present, the two parts are joined with a semicolon and a space, missing first: `missing A; invalid B (reason)`. A tool whose embedding call fails returns the word Error, a colon and a space, then the cause, the same prefix core Open Brain uses.

**Issue: The server could not be reached (`embedding_reachable` or `chat_reachable` fails, or a capture names the base URL as unreachable)**
Solution: Check from where the function runs, not from your laptop. On Supabase Cloud, the model server must be public over HTTPS behind a key; see [Supabase Cloud reachability](#supabase-cloud-reachability). On a self-hosted stack, use an address the `functions` container can resolve, such as a Compose service name. Nothing is stored when the embedding server is unreachable.

**Issue: The access key was rejected (HTTP 401 or 403 from the model server)**
Solution: The key in `EMBEDDING_API_KEY` or `CHAT_API_KEY` does not match what your proxy expects. Remember the chat key rule: a separate `CHAT_API_BASE` does not inherit the embedding key.

**Issue: Unknown model (`embedding_model` or `chat_model` fails, naming the model)**
Solution: The server does not have that model. Check the exact tag with `ollama list`, and pull it on the server (for example `ollama pull qwen3-embedding:4b`).

**Issue: Wrong vector size (`embedding_dimension` fails, or a capture says the model "returned N-dimension vectors; this brain stores 1536")**
Solution: Choose a model that can output 1536 dimensions on a server that honors `dimensions` (see [Choosing an embedding model](#choosing-an-embedding-model)). A 768-dimension model such as `nomic-embed-text` cannot work. llama.cpp ignores the field. vLLM needs `--hf-overrides '{"is_matryoshka": true}'` for Qwen3-Embedding. Nothing is stored until the size is right.

**Issue: The request timed out**
Solution: The model did not answer within `FETCH_TIMEOUT_MS` (60000 ms by default). The first request after idle time is slow because the server must load the model into memory. With Ollama, keep the models loaded by setting `keep_alive` (for example the `OLLAMA_KEEP_ALIVE=24h` environment variable) so later requests are fast. If your hardware is slow, raise `FETCH_TIMEOUT_MS`, and keep it below 140000. A timed-out embedding stores nothing. A timed-out chat request still saves the thought with default metadata.

**Issue: "Metadata extraction skipped: ..." appears after a capture, or `chat_metadata` fails**
Solution: The chat model returned something other than a JSON object, or failed. The thought was saved with its embedding and default metadata (`topics: ["uncategorized"]`, `type: "observation"`, `enrichment_status: "fallback"`). Search still works. Try a stronger chat model, or one that follows JSON instructions better. Capturing the same text again with chat working replaces the default metadata and sets the status back to `complete`.

**Issue: The public address returns 401 with the right key**
Solution: The reply is the same for every cause, on purpose. Check, in order: the setup check shows `public_access.state` `on` (and not `off` or `misconfigured`); the key is sent as `Authorization: Bearer <public key>` and nowhere else (`x-api-key`, `x-auth-token`, `x-brain-key` and `?key=` are refused); the request has one `Authorization` header; and you applied the setting after a change (recreate the functions container on a self-hosted stack).

**Issue: The public address returns 404 with the right key**
Solution: The path is a look-alike, such as `/Public`, `/public/setup-check` or `/publicx`. The public address is exactly `<function URL>/public`, with at most one trailing slash.

**Issue: A large upload to the public address sometimes gets a platform 503 instead of 401 or 413**
Solution: This is expected now and then. When the function refuses a large body and the platform cuts the upload off, the platform now and then (about 1 in 25 in the pinned-stack measurements) answers with its own 503. The request was still refused: nothing was run or stored. Retry with a smaller body, or ignore it.

**Issue: The public address returns 413**
Solution: The body is above 256 KiB (262,144 bytes). No thought or tool request needs that much. The same limit applies at the original address after the key is checked.

**Issue: The setup check warns `key_over_http`**
Solution: A key is set for an endpoint that starts with `http://`, so the key travels unencrypted. Serve the endpoint over HTTPS, or remove the key if the server is on a trusted private network.

**Issue: "Embedding could not be saved: ... The thought was not kept; capture it again."**
Solution: The database rejected the embedding update. The function removed the row it had just created. Capture the thought again.

**Issue: "... This text was already in your brain; its metadata was updated but its embedding was not. Capture it again to repair."**
Solution: The same text was already saved. Its metadata was updated, but the new embedding was not written. Nothing was deleted. Capture the same text again. It reaches the same row and writes the embedding.

**Issue: "... The thought may be saved without its embedding; capture it again to repair."**
Solution: The database failed twice in a row, so the function could not tell what is stored. Capture the thought again. A retry reaches the same row and writes the embedding.

## Switching an existing brain

If your brain already holds thoughts embedded by a cloud model, such as `openai/text-embedding-3-small`, note the following:

- **Old embeddings are not comparable.** Embeddings from different models do not live in the same space. Until those thoughts are re-embedded, searches mix good and meaningless matches. This integration provides **no re-embedding tool**. A bulk re-embed belongs to a follow-up feature, or to upstream pull request #252 (which adds a re-embed command to `recipes/local-ollama-embeddings`). Until then, thoughts saved before the switch are not reliably searchable.
- **See how many are affected.** The setup check reports `thoughts.other_model`: the count of thoughts whose `metadata.embedding_model` is missing or different from your `EMBEDDING_MODEL`. Every thought captured through this integration records the model name.
- **Find thoughts saved with default metadata.** When the chat model fails, the thought is saved with default metadata and marked. List them in the Supabase SQL editor:

  ```sql
  select id, created_at
  from thoughts
  where metadata->>'enrichment_status' = 'fallback';
  ```

  Capturing the same text again with chat working restores real metadata and sets the status to `complete`.
- **Switching back.** Nothing about this integration changes your data layout. To go back, reconnect your AI client's connector to the core Open Brain server, or point both model roles here at a cloud endpoint that serves your original models. Thoughts captured through this integration keep their new embeddings, so they need re-embedding if you return to the old model.

## Tool Surface Area

> This integration exposes the same six MCP tools as the core server, so deploying it in place of the core server does not add tools. If you connect both, the tools appear twice. See the [MCP Tool Audit & Optimization Guide](../../docs/05-tool-audit.md) for strategies on managing your tool count as your Open Brain grows.
