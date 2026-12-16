import { describe, it, expect } from 'vitest';
import { advisoryDetailsOf } from '../../src/collectors/advisoryDetailsOf';

describe('advisoryDetailsOf', () => {
  it('extracts title and the first CVE from a pnpm/yarn classic advisory', () => {
    expect(advisoryDetailsOf({ title: 'Prototype Pollution in lodash', cves: ['CVE-2020-8203', 'CVE-2020-0001'] }))
      .toEqual({ title: 'Prototype Pollution in lodash', cveId: 'CVE-2020-8203' });
  });

  it('returns nulls when the advisory carries neither (npm audit via without title)', () => {
    expect(advisoryDetailsOf({ url: 'https://github.com/advisories/GHSA-abcd-1234-efgh' })).toEqual({ title: null, cveId: null });
  });

  it('treats null, empty and non-string values as unknown', () => {
    expect(advisoryDetailsOf({ title: '  ', cves: [null, '', 42] })).toEqual({ title: null, cveId: null });
    expect(advisoryDetailsOf({ title: 7, cves: null, cve: null })).toEqual({ title: null, cveId: null });
    expect(advisoryDetailsOf(null)).toEqual({ title: null, cveId: null });
  });

  it('skips empty entries to find the first real CVE', () => {
    expect(advisoryDetailsOf({ cves: ['', 'CVE-2024-4068'] }).cveId).toBe('CVE-2024-4068');
  });

  it('accepts a single cve field and prefixes bare CVE numbers', () => {
    expect(advisoryDetailsOf({ cve: '2024-12345' }).cveId).toBe('CVE-2024-12345');
  });

  it('trims the title', () => {
    expect(advisoryDetailsOf({ title: ' ReDoS in braces \n' }).title).toBe('ReDoS in braces');
  });
});
