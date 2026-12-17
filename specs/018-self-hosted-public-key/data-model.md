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
| `misconfigured` | the key equals `MCP_ACCESS_KEY`, is under 32 characters, or holds a space or a character outside printable ASCII; or `MCP_ACCESS_KEY` is under 32 characters (spec Q8) | 401 for everyone | a failure, with the reason and no key |

The state is worked out from the settings on every request, so no state is kept.

## Address kinds

Split the path on `/`, then decode each segment until it stops changing, at most 5 rounds (spec Q7).

| Kind | When | Rules |
|------|------|-------|
| Public | exactly `/<function>/public`, with at most one trailing slash | public |
| Look-alike | not public, and after the first segment some decoded segment starts with `public` in any letter case, or holds a decoded `/` or `\` followed by such a part, or is still changing after 5 rounds | 401 without the public key, 404 with it |
| Original | everything else, including `/setup-check` | original |

## Order of checks

At the public address and its look-alikes, for every method:

1. The key: no `key` in the URL, no `x-brain-key`, and the right Bearer key. Otherwise 401.
2. Look-alike: 404.
3. Method other than POST: 405.
4. Body above 256 KiB: 413.
5. Body that is a JSON array (a batch): 400.
6. Serve the request: the saved thought's ID is logged when it is stored, and the tool call when its reply is complete.

At the original address: `OPTIONS` as today, then the key (401), the setup check, the body limit (413), and the tools.

## Log entries

See [contracts/log-lines.md](contracts/log-lines.md).
