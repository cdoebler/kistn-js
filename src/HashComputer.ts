import { createHash } from 'node:crypto';
import { InventoryPayload, toPackagePayload } from './dto/types';

/**
 * Re-creates PHP's default `json_encode` escaping so the resulting byte
 * stream — and therefore the sha256 hash — matches the hash the server
 * stores for the pushed packages. PHP escapes `/` as `\/` and any non-ASCII
 * code point as `\uXXXX` unless the caller passes JSON_UNESCAPED_SLASHES /
 * JSON_UNESCAPED_UNICODE, which the server does not.
 */
function phpStyleJsonEncode(value: unknown): string {
  return JSON.stringify(value)
    .replace(/\//g, '\\/')
    .replace(/[\u0080-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}

export function computeHash(payload: InventoryPayload): string {
  const reduced = payload.packages.map(toPackagePayload);

  reduced.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

  return createHash('sha256').update(phpStyleJsonEncode(reduced)).digest('hex');
}

/**
 * Local-only hash (cached as `<ecosystem>.findings`) that triggers a push when findings
 * change while packages don't. title/cve_id are included so upgrading the client
 * re-pushes once and fills in titles for findings the server already has.
 */
export function computeFindingsHash(payload: InventoryPayload): string {
  const reduced = payload.findings.map((f) => ({
    advisory_id: f.advisoryId,
    package_name: f.packageName,
    package_version: f.packageVersion,
    severity: f.severity,
    title: f.title ?? null,
    cve_id: f.cveId ?? null,
  }));

  reduced.sort((a, b) => (a.advisory_id < b.advisory_id ? -1 : a.advisory_id > b.advisory_id ? 1 : 0));

  return createHash('sha256').update(phpStyleJsonEncode(reduced)).digest('hex');
}
