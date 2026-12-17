# Quickstart: check the public address

Two levels. Neither exposes anything to the internet. Expected replies are in [contracts/public-address.md](contracts/public-address.md).

## 1. Tests

```bash
cd /Users/mfelker/Projects/ob1/.worktrees/contrib-self-hosted-public-key/integrations/self-hosted-llm-mcp
deno task test
```

Expected: all pass, with no network access.

## 2. The real stack, locally

Needs Docker and an OpenAI-compatible model server on this machine.

1. Copy `recipes/self-hosted-supabase-mcp` from fork `main`, and this feature's `integrations/self-hosted-llm-mcp`, into one scratch folder with the same layout. Run the recipe's `setup.sh` there.
2. Add a local compose override that passes `MCP_PUBLIC_ACCESS_KEY` to the `functions` service, and set it to the output of `openssl rand -hex 32`. Publish the gateway on `127.0.0.1` only.
3. Start the stack and run the setup check with the original key. Expected: `public_access.state` is `on`.
4. Send each request below to `F/public`:

   | Request | Expected |
   |---------|----------|
   | `tools/list` with the public key | 200, six tools |
   | `capture_thought`, then `search_thoughts` for it | saved, then found; also found at `F` with the original key |
   | no key; a wrong key; the original key in each form | 401 |
   | the public key as `?key=` or `x-brain-key` | 401 |
   | the public key and a 300 KB body, with and without a stated length | 413 |
   | a 50 MB body with no key | 401, or now and then a platform 503; only a small part is taken in |
   | `GET` with the key | 405 |
   | `F/public/setup-check` with the key | 404 |
   | `F/public/../setup-check` with the public key | 401, because it arrives at the original address |

5. Read the function's log. Expected: one line per refusal and per tool call, as in [contracts/log-lines.md](contracts/log-lines.md), and neither key anywhere in the log.
6. Change the public key and recreate the functions container. Expected: the old key gets 401, the new one works, and the original key still works. Then clear it. Expected: 401 for everyone at `F/public`.
7. Remove the stack with its volumes, and the scratch folder.

Keys stay in files only the owner can read and are never printed.

## Not covered here

The real Claude connector, through a tunnel. The recipe's spec covers that.
