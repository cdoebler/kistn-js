# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [0.2.0] - 2026-12-16

### Added
- Findings carry the advisory `title` and `cve_id` (both nullable), taken from the npm/yarn/bun/pnpm audit output (`title`; `cves[0]` where reported, npm audit reports no CVE). Kistn server 0.2.2+ shows them; older servers ignore them.
- Findings-only pushes: when the audit tool is available, the client collects on every run and pushes when the findings differ from the last push (hash cached as `<ecosystem>.findings` in `.inventory.hash`), even if the lockfile is unchanged.

### Changed
- `title` and `cve_id` are part of the findings hash: every installation pushes once after upgrading, which fills in titles for findings already on the server.
- The lockfile cache now skips collection only when the package manager CLI is unavailable.

### Fixed
- An unchanged inventory is no longer pushed (and its files no longer uploaded) on every run: the content hash now covers the same package fields the server hashes, including `available_version`.

## [0.1.0]

- Initial release.
