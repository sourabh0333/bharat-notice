# @bharat-notice/admin

The admin dashboard (Phase 2; scope in `docs/FOUNDER_DECISIONS.md` §4.2): React + Vite + React Router + TanStack Query. Desktop only, local only. It talks only to the local admin API (`apps/api`), through the Vite development server's `/v1/admin` proxy.

## Run it locally

1. Start the local database server.
2. Start the API: `node apps/api/src/server.ts` with `BN_DEV_AUTH=1` (see `apps/api/README.md`).
3. Start the dashboard: in `apps/admin`, `npx vite`; open http://127.0.0.1:5174/.
4. Sign in with the e-mail of an active admin (development stand-in; Cloudflare Access later).

## Pages

| Page | What it does |
|---|---|
| Notices | List with stage and "under correction" flag; create a draft in a launch category |
| Notice editor | The intake steps in order: 1 official source and evidence (open the official file beside the dashboard); 2 facts, entered once; 3 field determinations against the category rules (blocking fields shaded); 4 lists in three languages; 5 Bengali, Hindi and English texts with per-language verification; 6 field-group readings and the next-day re-check; 7 stage changes, publishing, starting and abandoning corrections. Any version can be viewed; only a live draft can be edited |
| Documents | Upload a stored PDF copy or record a reference-only document; open stored copies |
| Audit log | Every recorded action, filterable by version |
| Settings (Owner) | Official domains (added after reading each site's terms) and admin users |

Buttons appear only for the roles allowed to use them; the API and the database check again.

## Known limits (Phase 2, first build)

- No side-by-side viewer inside the dashboard yet: the official file opens in its own window, placed beside the dashboard.
- Facts stored as JSON (age, fees, benefits, later dates, where it applies) are edited as JSON text for now.
- List items can be added and changed through the API; the dashboard adds them but does not yet edit them in place.
