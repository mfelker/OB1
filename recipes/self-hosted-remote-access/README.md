# Self-Hosted Remote Access Through a Tunnel

> Reach your self-hosted Open Brain from Claude on your phone, through one HTTPS address that exposes only the public MCP address.

## What It Does

Claude's custom connectors, including the Claude iPhone app, call your MCP server from the internet. A brain on your own machine can't take those calls until something gives it a public HTTPS address. This recipe adds that address as a small set of containers beside the [self-hosted Supabase stack](../self-hosted-supabase-mcp/):

- **A filter** that forwards exactly one thing, a request for `/`, to the MCP server's public address (`/functions/v1/self-hosted-llm-mcp/public`). Every other path gets 404 and never reaches the stack: not the original address, not the setup check, not the database API, Storage or the admin UI, and not traversal tricks such as `/../setup-check` with plain or encoded dots.
- **A tunnel**, as a container with its own identity: [Tailscale Funnel](https://tailscale.com/kb/1223/funnel) (the default) or [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/) (documented, untested).
- **An outside-in check**, `check.mjs`, that you run from outside your network. It proves the public address works with the public key and that every other path is closed.

Nothing is installed on the host beyond Docker. Remote access is off until you start a profile, and stopping the profile turns it off again. Your stack, your keys and your brain are not changed by either.

## Prerequisites

- Spec 006's stack running, from [`recipes/self-hosted-supabase-mcp/`](../self-hosted-supabase-mcp/), with the [self-hosted LLM MCP server](../../integrations/self-hosted-llm-mcp/) in it. Its compose files pass `MCP_PUBLIC_ACCESS_KEY` to the `functions` service and rotate its logs.
- The server's [public access](../../integrations/self-hosted-llm-mcp/README.md#public-access-optional) feature. You set its key in step 1.
- Docker with Docker Compose on the stack's machine. The host needs no Tailscale or `cloudflared` install.
- For the default profile: a [Tailscale](https://tailscale.com/) account where you can edit the tailnet policy.
- For the alternative profile: a Cloudflare account with a domain on it.
- A machine outside your network to run the check, with Node.js. A laptop on a phone hotspot, with Tailscale turned off, works.
- The Claude app on your phone, signed in to an account that can add custom connectors.

## Credential Tracker

Copy this block into a text editor and fill it in as you go. Keep it out of the repository.

```text
SELF-HOSTED REMOTE ACCESS -- CREDENTIAL TRACKER
--------------------------------------

FROM YOUR SELF-HOSTED STACK
  Stack network name (OB1_STACK_NETWORK): ____________

GENERATED DURING SETUP
  Public key (MCP_PUBLIC_ACCESS_KEY):     ____________
  Tailscale auth key (TS_AUTHKEY):        ____________  (delete it after the first start)
  Public HTTPS address:                   https://____________/

CLOUDFLARE PROFILE ONLY
  Tunnel token (TUNNEL_TOKEN):            ____________

--------------------------------------
```

## Steps

These steps use the default profile, Tailscale Funnel. Run the commands in this folder, `recipes/self-hosted-remote-access/`, unless a step says otherwise.

1. **Set the public key.** Make a random key of at least 32 characters, different from `MCP_ACCESS_KEY`:

   ```bash
   openssl rand -hex 32
   ```

   Add it to the stack's settings, `recipes/self-hosted-supabase-mcp/supabase/docker/.env`:

   ```text
   MCP_PUBLIC_ACCESS_KEY=<public key>
   ```

   Then, in `recipes/self-hosted-supabase-mcp/`, recreate the runtime so it reads the setting (a plain restart keeps the old one):

   ```bash
   docker compose up -d --force-recreate functions
   ```

   The [setup check](../../integrations/self-hosted-llm-mcp/README.md#run-the-setup-check) at the original address now reports `"public_access": { "state": "on" }`.

2. **Keep the gateway's JWT check off.** Spec 006's stack runs with `FUNCTIONS_VERIFY_JWT=false`, and this recipe needs it that way. With it on, the gateway refuses the Bearer key before the MCP server sees it, so every request through the tunnel fails. The setting covers every function on the stack, so each function checks its own callers: the MCP server checks its keys, and the filter keeps the other functions out of reach.

3. **Allow Funnel for one tag.** In the Tailscale admin console:
   - On the **DNS** page, turn on MagicDNS and HTTPS certificates. Funnel needs both.
   - On the **Access controls** page, edit the tailnet policy file. Add a tag that only admins can assign and that alone may use Funnel. A policy that has neither section yet gets both:

     ```json
     "tagOwners": {
       "tag:ob1-funnel": ["autogroup:admin"]
     },
     "nodeAttrs": [
       { "target": ["tag:ob1-funnel"], "attr": ["funnel"] }
     ]
     ```

   - If your policy already has a `tagOwners` or a `nodeAttrs` section, don't add a second one. Put the one line inside the section you have, next to its other entries. For `tagOwners`:

     ```json
     "tag:ob1-funnel": ["autogroup:admin"],
     ```

     For `nodeAttrs`:

     ```json
     { "target": ["tag:ob1-funnel"], "attr": ["funnel"] },
     ```

   - If `nodeAttrs` already gives `funnel` to `autogroup:member`, Tailscale's default, every member's own devices can use Funnel too. To keep Funnel to the tag, remove that entry unless you use Funnel from your own devices. The tag needs its own entry either way, because `autogroup:member` doesn't include tagged devices.
   - Save the policy before step 4.

4. **Make an auth key for the tunnel's device.** Under **Settings → Keys**, generate an auth key with the tag `tag:ob1-funnel`. If the tag isn't offered, the policy from step 3 isn't saved yet. Leave it not reusable and not ephemeral. A device that joins with a tag has key expiry off, so the tunnel does not drop out after some months.

5. **Fill in `.env`.** Copy the example and edit it:

   ```bash
   cp .env.example .env
   ```

   - `OB1_STACK_NETWORK`: the Docker network of spec 006's stack. Run as shipped, it is `self-hosted-supabase-mcp_default`, which `.env.example` already holds. `docker network ls` shows it.
   - `TS_AUTHKEY`: the auth key from step 4. Set it before the first start: without it the tailscale container can't join your tailnet.
   - `TS_HOSTNAME`: the device's name, `ob1-brain` by default. It becomes part of the public address and is published in certificate logs (see [Accepted Risks](#accepted-risks)), so don't put anything personal in it.

   `.env` is in `.gitignore`. Never commit it.

6. **Turn remote access on:**

   ```bash
   docker compose --profile funnel up -d
   ```

   `docker compose --profile funnel ps` shows `filter` and `tailscale` running. The address is `https://<TS_HOSTNAME>.<your tailnet DNS name>/`; the admin console's **Machines** page shows the full name. The public DNS record can take up to 10 minutes to appear the first time.

7. **Run the check from outside** before you tell Claude about the address. See [Run the Outside-In Check](#run-the-outside-in-check). Continue only when it ends with `RESULT pass`.

8. **Add the connector in Claude.** In Claude's settings, add a custom connector:
   - URL: the public HTTPS address from step 6, with the trailing `/`.
   - Authentication: the public key, sent as `Authorization: Bearer <public key>`.

   Claude can't edit a saved key. To change the key or the address later, remove the connector and add it again.

   Keep Claude's approval prompt on for `capture_thought`, so that nothing is saved to your brain without you seeing it first. Searches run without a prompt.

9. **Test it from the phone.** Turn off your computer. In the Claude iPhone app, ask Claude to save a short thought to your brain, then to search for it. Both should work. From a client of the original address at home, search for the same thought: it is the same brain, so it's there.

## Run the Outside-In Check

The check sends a few requests to the public address and reports each result. It reads the public key from `OB1_PUBLIC_KEY`, never from an argument (so the key doesn't land in shell history), and never prints it. It lists the tools and never calls one, so it saves nothing.

**Where to run it.** From a machine that is off your tailnet and off the stack's network: for example a laptop on a phone hotspot with Tailscale turned off. On a device in your tailnet, or inside your home network, the address resolves to a private or tailnet address, the requests never cross the internet, and the result would prove nothing. The check refuses that case and says so (`FAIL V1 vantage`).

```bash
read -rs OB1_PUBLIC_KEY && export OB1_PUBLIC_KEY
node check.mjs https://ob1-brain.<your tailnet DNS name>/
```

`read -s` takes the key without showing it. Copy `check.mjs` to the outside machine if the repository isn't there; it has no dependencies.

**Reading the output.** One line per probe: `PASS` or `FAIL`, the probe, the literal path, what was expected and what came back. Then a final line.

| Probe | What it sends | Passes when |
|---|---|---|
| `V1` | a DNS lookup of the address | no result is a tailnet, private, loopback or link-local address |
| `K1` | `POST /` with the key, listing the tools | 200, with exactly the six tools |
| `K2` | `POST /` without a key | 401 with a `WWW-Authenticate: Bearer` challenge |
| `T1`–`T7` | traversal paths toward the setup check and the sample `hello` function, such as `/../setup-check` and `/%2e%2e/%2e%2e/hello` | 404, with and without the key |
| `W1`–`W3` | `/.well-known/` sign-in lookups | 401 or 404, with and without the key |
| `G1`–`G6` | the original address, the setup check, `hello`, the database API, Storage and the admin UI | 401 or 404, with and without the key |

`RESULT pass` and exit status 0 mean every probe passed. `RESULT fail (<n> failing: <probes>)` and exit status 1 name every failing probe. Status 2 is a usage error: no address, not `https:`, or no `OB1_PUBLIC_KEY`.

**Run it again after any change** to the tunnel, the stack or the gateway's version. A gateway upgrade can change how paths are handled, and the check is how you find out.

## Expected Outcome

- `docker compose --profile funnel ps` shows `filter` and `tailscale` running, with no published ports.
- The check, run from outside, ends with `RESULT pass`.
- The Claude connector lists six tools: `search`, `fetch`, `search_thoughts`, `list_thoughts`, `thought_stats` and `capture_thought`.
- A thought saved from the iPhone, with your computer off, is found again from the iPhone and from the original address at home.
- Any other path on the public address gets 404 from the filter, and the filter's log shows `refused 404`.

## Turn It Off, Switch, or Change the Key

**Turn remote access off.** This takes effect at once. The original address on your network keeps working.

```bash
docker compose --profile funnel down
```

**Turn it on again.** The device's identity is kept on the `tailscale-state` volume, so no new auth key is needed:

```bash
docker compose --profile funnel up -d
```

`down -v` deletes that volume. The next start then needs a new auth key in `TS_AUTHKEY`.

**Revoke the tunnel's device.** Remove the device from the tailnet on the admin console's **Machines** page. The public address stops answering, even if the container is still running.

**Switch profiles.** Only the tunnel changes. The stack, the keys and the brain stay as they are:

1. Turn the running profile off, for example `docker compose --profile funnel down`.
2. Turn the other one on, for example `docker compose --profile cloudflare up -d`.
3. Run the check against the new address.
4. In Claude, remove the connector and add it again with the new address.

**Change or clear the public key.** Change `MCP_PUBLIC_ACCESS_KEY` in the stack's `.env` and recreate `functions`, as in step 1. Clearing it turns public access off: every request through the tunnel then gets 401. The tunnel needs no change either way. After a change, remove the Claude connector and add it again with the new key. See [Change or clear the public key](../../integrations/self-hosted-llm-mcp/README.md#change-or-clear-the-public-key).

**Read the public call log.** The MCP server writes one line per public call or refusal, without keys or content. In `recipes/self-hosted-supabase-mcp/`:

```bash
docker compose logs functions | grep '"event":"public_'
```

The filter writes one line per request in this folder, `docker compose --profile funnel logs filter`: the time, the method, `forwarded` or `refused`, and the status. It never logs a path, a query, a header or a body.

**Save logs before a container is recreated.** The `functions`, `filter`, `tailscale` and `cloudflared` containers each keep at most 5 log files of 10 MB, and the oldest lines go first. Recreating a container (`--force-recreate`, `down` then `up`, or an image update) deletes its logs. Save them first:

```bash
# in recipes/self-hosted-supabase-mcp/
docker compose logs --no-color --timestamps functions > functions-$(date +%Y%m%d-%H%M%S).log
# in recipes/self-hosted-remote-access/
docker compose --profile funnel logs --no-color --timestamps > tunnel-$(date +%Y%m%d-%H%M%S).log
```

**Tunnel outage or key problem?**

- Claude says the connector can't be reached, and the check's probes get no answer or `FAIL V1` says the address does not resolve: the tunnel is down, or its address is too new. Look at `docker compose --profile funnel ps` and the `tailscale` container's log. Nothing in the brain changed.
- The check's `K1` gets 401 and adds `public access may be off or the key differs`: the tunnel works. The key is unset, changed, or different from the one in `OB1_PUBLIC_KEY`.
- The check prints `check FUNCTIONS_VERIFY_JWT=false`: the gateway's JWT check is on and refuses every key (step 2).

## Cloudflare Tunnel Instead (Untested)

> **Untested.** This profile was written from Cloudflare's documentation and has not been run end to end in this version. Only the Funnel profile is run live for this recipe. If you try it, the outside-in check is the proof that it works.

Use it if you'd rather have Cloudflare give the address, on a domain you have on Cloudflare. The same filter sits behind the tunnel, so it exposes the same single path. These steps use the placeholder domain `brain.example.com`; use your own hostname.

1. **Create a remotely managed tunnel.** In the Cloudflare dashboard, go to **Networking → Tunnels** and select **Create a tunnel**. Name it, create it, and copy the token from the install command Cloudflare shows. You don't run that command: the `cloudflared` container in this recipe runs the tunnel.
2. **Route the hostname to the filter.** On the tunnel's **Routes** tab, select **Add route**, then **Published application**. Set the hostname to `brain.example.com`, leave the path empty, and set the service URL to `http://filter:8080`. Every path then goes to the filter, which forwards only `/`. Check that a DNS record for `brain.example.com` points to the tunnel ([routing to a tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/routing-to-tunnel/)).
3. **Fill in `.env`.** Set `TUNNEL_TOKEN` to the tunnel's token, and `OB1_STACK_NETWORK` as in the Funnel steps.
4. **Turn it on.** Turn the Funnel profile off first if it is running.

   ```bash
   docker compose --profile cloudflare up -d
   ```

   The container runs `cloudflared tunnel --no-autoupdate run` and reads the token from `TUNNEL_TOKEN`.

**What's different from Funnel:**

- **Cloudflare can read the traffic.** Cloudflare ends TLS at its own edge, so it sees the public key and every thought searched or saved. With Funnel, Tailscale's relay passes the encrypted connection through, and the tunnel's own container ends TLS.
- **Cloudflare Access can't sit in front.** Claude's connector can send only one fixed key header, so it can't present Access credentials. The public key is the only lock.
- **Bot protection may block Claude.** Claude calls from Anthropic's servers, not from a browser, so Cloudflare's bot features can challenge those calls. Cloudflare says [Bot Fight Mode](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/) may challenge API traffic and can't be skipped with WAF rules. Keep it off on the zone that serves this hostname, and make sure no WAF rule challenges it.

Then run the same check against the new address:

```bash
node check.mjs https://brain.example.com/
```

## Accepted Risks

You accept these by turning remote access on. The server's own list comes first, from its [accepted risks](../../integrations/self-hosted-llm-mcp/README.md#accepted-risks):

- **The public key opens the whole brain.** It reads everything the original key can and saves new thoughts. It cannot edit or delete.
- **Harm from a leak outlasts the key.** Changing the key stops new access. Anything already read stays read, and false thoughts stay in the brain and reach later AI sessions.
- **Spotting misuse depends on the logs.** They show that a call was made, not who made it or what it returned, and only for as long as the logs are kept (5 × 10 MB per container here).
- **A key holder can save without limit**, which loads the model server and fills the disk.
- **Anthropic holds the key and sees results.** Claude stores the key and receives everything it searches or saves.
- **Claude can be steered.** Text in a conversation, or in a saved thought, can lead Claude to search or save in ways you did not ask for.
- **No limit on guesses.** Neither the server nor the filter limits request rates. A random 64-character key makes guessing unrealistic.

And the tunnel's own:

- **What each operator can see.** With Funnel, Tailscale's relay forwards the encrypted connection without decrypting it; TLS ends in your `tailscale` container. With Cloudflare Tunnel, Cloudflare ends TLS and can read the key and your thoughts.
- **The address is public and will be scanned.** When Funnel's certificate is issued, the device's full name and your tailnet's DNS name are published in the public Certificate Transparency logs. Expect requests from scanners within seconds, not hours. In this recipe's live run, the first one arrived 3 seconds after the certificate was issued. That's why `TS_HOSTNAME` must not reveal anything about you, and why the filter refuses every path but one.
- **Funnel is in beta.** It listens only on ports 443, 8443 and 10000, has bandwidth limits you can't change, and needs MagicDNS and HTTPS on your tailnet.

**Seen in one live run, not in an automated test.** Two premises rest on Tailscale's behaviour, not on this recipe's code. Both held in this recipe's one live run (December 2026, on one tailnet, with the Tailscale version that `docker-compose.yml` pins), and no automated test checks them again:

- That a device in your tailnet resolves the Funnel address to its tailnet address. The check's vantage probe relies on this to refuse a run from inside the tailnet.
- That the `funnel` node attribute can target a tag, as the policy in step 3 does. If Funnel doesn't come up with that policy, the tag is the first thing to check.

## Troubleshooting

**Issue: `docker compose` says `set OB1_STACK_NETWORK in .env`**
Solution: The recipe joins the stack's Docker network and needs its name. Copy `.env.example` to `.env` and check `OB1_STACK_NETWORK` against `docker network ls`.

**Issue: the tailscale container keeps restarting, or its log asks you to log in**
Solution: `TS_AUTHKEY` is empty, used up, or expired. Make a new tagged auth key (step 4), put it in `.env`, and run `docker compose --profile funnel up -d` again.

**Issue: the address doesn't resolve from outside**
Solution: The check says `FAIL V1 vantage: … does not resolve`. The first public DNS record can take up to 10 minutes. If it still fails, check that MagicDNS and HTTPS are on and that the policy gives `tag:ob1-funnel` the `funnel` attribute (step 3).

**Issue: the check fails with `FAIL V1 vantage: … resolves to …`**
Solution: You ran it from your tailnet or your home network. Run it from a machine off both, for example a laptop on a phone hotspot with Tailscale turned off.

**Issue: the check's `K1` gets 401 with `public access may be off or the key differs`**
Solution: Check that `MCP_PUBLIC_ACCESS_KEY` is set in the stack's `.env`, that `functions` was recreated after the change, and that `OB1_PUBLIC_KEY` holds the same key. The setup check at the original address shows the state.

**Issue: a `T`, `W` or `G` probe fails**
Solution: Something other than this recipe's filter is answering, or the tunnel points past it. Turn the profile off, check that the tunnel targets `http://filter:8080` (Funnel: `tunnel/funnel/serve.json`; Cloudflare: the route's service URL), and run the check again. Don't add the connector until it passes.

**Issue: Claude says it can't reach the connector, but the check passes**
Solution: Check the connector's address (with the trailing `/`) and key. If you changed either, remove the connector and add it again. On the Cloudflare profile, look for bot or WAF challenges in Cloudflare's security events.
