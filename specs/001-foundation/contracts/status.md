# Contract: Status address

`GET /api/status`. Open to everyone. Render uses it as the health check (FR-023, SC-007).

## Response

Always JSON, with exactly these two fields:

| Field | Type | Values |
|---|---|---|
| `version` | text | First 7 characters of the deployed commit, or `dev` on a laptop |
| `status` | text | `healthy` or `cant_reach_data` |

| Case | HTTP status | Body |
|---|---|---|
| The app can reach its data | 200 | `{"version":"9084084","status":"healthy"}` |
| The app can't reach its data | 503 | `{"version":"9084084","status":"cant_reach_data"}` |

Headers: `Cache-Control: no-store`.

## Rules

- No other fields, ever: no names, counts, settings, host names or error text.
- The data check is one `select 1` with a 3-second limit. It reads no table.
- The reason for a failure goes to the server log only.
- It needs no sign-in and sets no cookie.
- `version` comes from `RENDER_GIT_COMMIT`, which Render sets on every deploy.

## How the owner uses it

After a deploy, open `/api/status`. When `version` matches the commit you shipped and `status` is
`healthy`, the new version is live.
