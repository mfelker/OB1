# Data Model: Public access key for the self-hosted MCP server

No database change. These are the values the server works with per request.

## Settings

| Setting | Required | Rule |
|---------|----------|------|
| `MCP_ACCESS_KEY` | Yes | Unchanged. Unset or blank: the original address refuses everyone. Under 32 characters: a warning in the setup check. |
| `MCP_PUBLIC_ACCESS_KEY` | No | Unset or blank: public access is off. |

## Public access state

| State | When | Public address | Setup check |
|-------|------|----------------|-------------|
| `off` | the setting is unset or blank | 401 for everyone | reported, not a failure |
| `on` | the key is valid | the key works | reported |
| `misconfigured` | the key equals `MCP_ACCESS_KEY`, is under 32 characters, or holds a space or a character outside printable ASCII | 401 for everyone | a failure, with the reason and no key |

The state is worked out from the settings on every request, so no state is kept.

## Address kinds

Split the path on `/`, then decode each segment until it stops changing.

| Kind | When | Rules |
|------|------|-------|
| Public | exactly `/<function>/public`, with at most one trailing slash | public |
| Look-alike | not public, but some decoded segment equals `public` in any letter case | 401 without the public key, 404 with it |
| Original | everything else, including `/setup-check` | original |

## Order of checks

At the public address and its look-alikes, for every method:

1. The key: no `key` in the URL, no `x-brain-key`, and the right Bearer key. Otherwise 401.
2. Look-alike: 404.
3. Method other than POST: 405.
4. Body above 256 KiB: 413.
5. Serve the request.

At the original address: `OPTIONS` as today, then the key (401), the setup check, the body limit (413), and the tools.

## Log entries

See [contracts/log-lines.md](contracts/log-lines.md).
