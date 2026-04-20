# Architecture notes

## Why Expo (React Native) for all platforms?

The user requirement is a consumer app on iOS, Android, web, and desktop.
Expo lets a single TypeScript codebase target:

- iOS & Android via React Native
- Web via `react-native-web` and the Metro bundler
- Desktop by wrapping the web export in Electron/Tauri (see `DESKTOP.md`)

This keeps business logic, API calls, and UI components in one place.
Platform-specific code is isolated behind `Platform.select` / `.ios.tsx` /
`.android.tsx` / `.web.tsx` suffixes when truly needed (e.g. secure storage).

## Why MySQL?

Requirement from the brief. The schema uses standard InnoDB tables and
parameterised SQL — the API code would migrate cleanly to PostgreSQL with
minor dialect tweaks (`DATE_SUB`, `ENUM`) if ever needed.

## Authentication

- Stateless JWT signed with HS256. The payload carries `sub`, `email`,
  `role`, and a per-token `jti`.
- Logout records the `jti` in `revoked_tokens` with its expiry. The auth
  middleware rejects any token whose `jti` appears there.
- Passwords are hashed with bcrypt (cost 10). Password reset flows are
  intentionally not yet included — see Roadmap.

## Encryption

`api/src/lib/crypto.js` implements AES-256-GCM envelope encryption:

```json
{ "v": 1, "iv": "<b64>", "tag": "<b64>", "ct": "<b64>" }
```

- The `v` field enables key rotation: re-encrypt rows with a new key and
  bump the version without breaking older rows.
- Used for `events.customer_email_enc` (PII) and
  `integrations.credentials_enc` (3rd-party API keys).
- The plaintext never leaves the server — the API returns a masked form
  (`a****@domain.com`) to the client.

## Analytics queries

All aggregates are simple `GROUP BY` queries scoped to the authenticated
user. For larger volumes the same queries would move to pre-aggregated
materialised tables or a columnar store (ClickHouse, BigQuery, DuckDB) with
the API schema unchanged.

## Third-party integrations

The `/integrations` routes are intentionally a stub:

- `POST /integrations` accepts `{ provider, apiKey }`, encrypts the key,
  and records `status = 'connected'`.
- Real connectors would be implemented as background workers (BullMQ or
  similar) that decrypt the key on demand, call the provider's API, and
  upsert events into the `events` table.

## Testing strategy

- API: `node --test` unit tests (crypto round-trip, auth middleware). A
  future `test/integration/*.js` tier would spin up a test MySQL via
  docker-compose and exercise the full HTTP surface.
- App: `tsc --noEmit` in CI today. Detox (native) and Playwright (web)
  are the recommended E2E layers.
