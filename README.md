# Electerm Remote status

[Live dashboard](https://remote-status.electerm.org) · [Public JSON API](https://remote-status.electerm.org/api/status)

A static dashboard on Cloudflare Workers checks the official [Electerm Remote broker](https://github.com/electerm/electerm-remote-server) every 30 seconds while the page is visible. The Worker requests a fixed, read-only endpoint on the broker. No call credentials are needed. The page stays accessible when the broker goes offline.

## API

GET or HEAD `/api/status`. Browser clients can read the JSON cross-origin. Successful snapshots may be cached at the edge for 10 seconds. The API returns HTTP 200 for a valid report, including when capacity is exhausted. Inspect `status` for availability. A timeout, malformed response or report older than a minute produces HTTP 503 with `status: "unavailable"` and an attempt timestamp. Unknown metrics stay blank.

| Field | Meaning |
| --- | --- |
| status | operational, sessions_full, invitations_full, quota_exhausted, meter_unavailable, degraded, checking or unavailable |
| checkedAt | UTC timestamp of the snapshot or failed check |
| relayTls | Certificate and listener check on the relay host. This does not exercise a complete WebRTC call. |
| sessions | Occupied slots including setup, capacity and maximum duration in seconds |
| invitations | Waiting hosts, queue capacity and maximum wait in seconds |
| traffic | Daily egress allowance, bytes used rounded down to whole MB and UTC reset. Usage is null if the meter fails. |

Direct WebRTC media bypasses the server. Relayed traffic and signaling share the daily budget. For more capacity, [run your own broker](https://github.com/electerm/electerm-remote-server).

## Site structure

The dashboard follows the [Remote homepage](https://github.com/electerm/electerm-remote-site) layout. Both sites use the [electerm.org logo](https://electerm.org/apple-touch-icon.png) for their header and favicon.

- `src/views/index.pug` assembles the Pug components in `src/views/parts/`.
- `src/css/home.styl` imports the styles under `src/css/parts/`.
- `src/js/pages/home.js` refreshes the dashboard. Individual renderers live in `src/js/parts/`.
- `src/data/en.json` holds the status messages and component descriptions.
- `src/static/` contains the illustration and response headers.
- `src/worker.js` serves the API and passes static requests to Cloudflare Assets.

Wrangler runs `node build.js` before development and deployment. Edit the source files in `src/`. The generated `public/` directory is ignored by Git.

## Development and deployment

Use Node.js 24. Run `npm ci`, `npm test`, then `npm run dev`. The local Worker reads the live public status feed. Run `npm run build` for a deployment dry run.

GitHub Actions tests pull requests without deployment credentials. Pushes to main and manual runs on main deploy via the organization's CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID secrets. The custom domain is managed in wrangler.toml.
