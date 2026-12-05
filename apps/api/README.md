# @bharat-notice/api

Database (`db/`, Phase 1, accepted) and the **admin API** (`src/admin/`, Phase 2, in progress; scope in `docs/FOUNDER_DECISIONS.md` §4.2). Runs on this computer only, against the local Bharat Notice database (localhost:5433), connected as the restricted `api` role.

## Run it locally

```
node apps/api/src/server.ts
```

with `BN_DEV_AUTH=1` to allow the development sign-in stand-in. Listens on `127.0.0.1:8787` and answers only the host `localhost:8787`. Evidence files are kept in `C:\Projects\bharat-notice-local-db\evidence-files\` (outside the repository). The database password is read from the secrets folder and never logged.

**Sign-in (development only):** the header `X-Dev-Admin-Email` names an active admin. Production uses Cloudflare Access (decision D33), not built yet; without `BN_DEV_AUTH=1` every request is refused. The first Owner is created by `migrator` by hand.

## Endpoints (`/v1/admin`, JSON; errors in RFC 9457 `application/problem+json`)

| Area | Endpoints | Who |
|---|---|---|
| Identity, reference | `GET /me`, `GET /reference` | any admin |
| Documents | `POST /documents` (PDF upload), `POST /documents/reference` (reference-only record), `GET /documents/:id`, `GET /documents/:id/file` | Editor+ to add; any to read |
| Notices and drafts | `GET /notices`, `POST /notices`, `GET /notices/:id`, `PATCH /versions/:id`, `PUT /versions/:id/fields/:field`, `PUT /versions/:id/translations/:lang`, `POST /versions/:id/items`, `PATCH /items/:id`, `POST /versions/:id/documents` | Editor+ (field determinations: Verifier+) |
| Verification and publishing | `POST /versions/:id/readings`, `POST /versions/:id/languages/:lang/verify`, `POST /versions/:id/publish` | Verifier+ |
| Lifecycle and corrections | `POST /notices/:id/transitions` (Owner), `POST /notices/:id/corrections` (Editor+), `POST /versions/:id/abandon` (Owner) | as shown |
| Administration | `POST /official-domains`, `GET/POST /users`, `PATCH /users/:id` (Owner); `GET /audit` (any admin) | as shown |

## Security rules (MVP spec §9.1)

| Rule | How |
|---|---|
| S7 admin only on the admin host | Every request with another `Host` gets 404 |
| S8 official links | `source_url`, `apply_url` and document addresses must be https on the official-domain list (or a subdomain); an Owner override needs a reason and is written to the audit log |
| S9 uploads | PDF only (type and `%PDF-` signature), size limit, SHA-256 computed by the server, stored by fingerprint; served only as a download with `nosniff` and a sandbox policy, and checked against its fingerprint |
| S10 logs | One line per request: method, path without query string, status, time. No headers, bodies or e-mail addresses |
| S11 personal data | JSON facts are refused if any key is a forbidden name (Aadhaar, bank, password, OTP) |
| S12 idempotency | Every change needs an `Idempotency-Key`; the key and the response are stored in the same transaction (`app.idempotency_key`, migration 0009), so a retry changes nothing and returns the same answer |

The database stays the authority: roles, guards and functions (Phase 1) decide; the API checks roles and input first (layer 5) and turns refusals into clear answers.

## Tests

`node --test "apps/api/test/*.test.mts"` against the local server: `publishing-core.test.mts` (database) and `admin-api.test.mts` (the API in-process, including gs-schemes-01 published end to end). Each file uses its own throw-away database.
