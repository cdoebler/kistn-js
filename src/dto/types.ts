export interface Package {
  name: string;
  version: string;
  ecosystem: string;
  isDirect: boolean;
  isDev: boolean;
  depth: number | null;
  availableVersion?: string | null;
}

/** A package as sent in the inventory push; computeHash hashes this same shape, as the server does. */
export interface PackagePayload {
  name: string;
  version: string;
  is_direct: boolean;
  is_dev: boolean;
  depth: number | null;
  available_version: string | null;
}

export function toPackagePayload(p: Package): PackagePayload {
  return {
    name: p.name,
    version: p.version,
    is_direct: p.isDirect,
    is_dev: p.isDev,
    depth: p.depth,
    available_version: p.availableVersion ?? null,
  };
}

export interface Finding {
  packageName: string;
  packageVersion: string;
  advisoryId: string;
  severity: string;
  /** Optional so Finding literals built by library consumers keep compiling; null = unknown. */
  title?: string | null;
  cveId?: string | null;
}

export interface InventoryPayload {
  packages: Package[];
  findings: Finding[];
  privatePackages: string[];
}

export function createInventoryPayload(
  packages: Package[],
  findings: Finding[] = [],
  privatePackages: string[] = [],
): InventoryPayload {
  return { packages, findings, privatePackages };
}
