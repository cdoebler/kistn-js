export interface AdvisoryDetails {
  title: string | null;
  cveId: string | null;
}

function nonEmpty(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Human-readable title and first CVE of an audit advisory; null where the source has none.
 * npm audit `via` objects carry no CVE, pnpm/yarn classic advisories list them in `cves`.
 * Length and format are the server's job: it truncates titles and normalizes/drops bad CVEs.
 */
export function advisoryDetailsOf(advisory: any): AdvisoryDetails {
  const cves: unknown[] = Array.isArray(advisory?.cves) ? advisory.cves : [advisory?.cve];
  const cve = cves.map(nonEmpty).find((c) => c !== null) ?? null;

  return {
    title: nonEmpty(advisory?.title),
    cveId: cve !== null && /^\d{4}-\d+$/.test(cve) ? `CVE-${cve}` : cve,
  };
}
