# @kistn/js-client

Framework-agnostic Node client for the Kistn API. Supports npm, pnpm, yarn (classic + berry), and bun.

## Installation

```bash
npm install @kistn/js-client
```

### Upgrading from 0.1

`npm update` keeps a `^0.1.0` range on 0.1.x. Move to 0.2 explicitly:

```bash
npm install @kistn/js-client@^0.2
```

## Setup

Copy `kistn.config.js.example` to `kistn.config.js` (or `.json`) in your project root:

```js
module.exports = {
  base_url: 'https://your-server.example',
  project_id: 'your-project-uuid-here',
  token: 'your-api-token-here',
  transmit_files: 'never', // 'never' (default) | 'always' | 'on_demand'
};
```

Or set `KISTN_BASE_URL`, `KISTN_PROJECT_ID`, `KISTN_TOKEN` env vars (override file values).

### Lockfile upload (`transmit_files`)

Every push sends the package inventory (names, versions, dependency flags) and your local audit findings
(advisory ID, severity, and, where the audit reports them, the advisory title and CVE ID).
Your lockfile and `package.json` are **not** uploaded unless you opt in:

| Value | Behaviour |
|---|---|
| `never` (default, also used for missing/invalid values) | No files are uploaded. |
| `always` | Upload lockfile + `package.json` whenever the package list changed. |
| `on_demand` | Upload only when the package manager CLI is unavailable locally, so the server can run the audit instead. |

Uploaded files let the Kistn server run its own audit and cross-check your local findings. They contain
your full dependency tree, so enable this only if you are fine sharing that data with the server.

> **Security:** `kistn.config.js` is executed as code when loaded (so it can read env vars, etc.).
> Anyone who can write it into your project root gets code execution wherever the CLI runs,
> including CI. Keep it under the same trust as your build scripts, or use `kistn.config.json`
> (parsed, never executed) and pass the token via `KISTN_TOKEN` in CI.

## Usage

```bash
npx kistn-push
```

Detects your package manager from the lockfile present (`bun.lock` → `pnpm-lock.yaml` → `yarn.lock` → `package-lock.json`), parses the package tree, runs that PM's audit/outdated commands for findings and available versions (best-effort — skipped gracefully if the PM CLI is unavailable), and pushes to the API. A push happens when the package list changed on the server side, or when the findings differ from the last push (tracked in `.inventory.hash`), so newly published advisories are reported even with an unchanged lockfile.

### Push Flow

1. GET all ecosystem hashes — one call (`GET /hashes`), always runs.
2. Check local lockfile hash against local cache (`.inventory.hash`) — skip collection if unchanged.
3. Collect packages by parsing the lockfile directly.
4. Compute content hash — skip ecosystem if it matches the server's.
5. POST bundled payload (all changed ecosystems in one call).
6. Upload lockfile + `package.json` for ecosystems with package-level changes — only if `transmit_files` is enabled (off by default).
7. Store lockfile hash in local cache.

## Known Limitations (v1)

- pnpm: single-project lockfileVersion 5/6 only — workspaces (`importers:`) and the v9 `snapshots:` format are rejected with a clear error.
- yarn: no monorepo support; `is_dev` is only known for direct dependencies.
- bun: legacy binary `bun.lockb` is not supported — upgrade to Bun ≥1.1 (text `bun.lock`).

## Architecture

```
InventoryPusher
├── InventoryClient        (HTTP: GET hashes, POST inventory, upload files)
├── CollectorInterface[]   (Npm/Pnpm/Yarn/BunCollector — one per project)
└── LocalHashCache         (file-based lockfile-hash cache)

CollectorInterface
├── NpmCollector   → package-lock.json + npm audit/outdated
├── PnpmCollector  → pnpm-lock.yaml + pnpm audit/outdated
├── YarnCollector  → yarn.lock (classic or berry, auto-detected) + yarn audit/outdated
└── BunCollector   → bun.lock + bun audit/outdated
```

## Testing

```bash
npm run test
npm run ci:check   # typecheck + test + build
```
