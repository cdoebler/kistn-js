import { LocalHashCache } from './cache/LocalHashCache';
import { CollectorInterface } from './collectors/CollectorInterface';
import { InventoryPayload } from './dto/types';
import { computeFindingsHash, computeHash } from './HashComputer';
import { TransmitMode } from './TransmitMode';

export interface InventoryClientLike {
  getHashes(): Promise<Record<string, string | null>>;
  push(payloads: Record<string, InventoryPayload>): Promise<void>;
  uploadFiles(filePaths: Record<string, string>): Promise<void>;
}

export class InventoryPusher {
  constructor(
    private readonly client: InventoryClientLike,
    private readonly collectors: CollectorInterface[],
    private readonly cache: LocalHashCache,
    private readonly transmitFiles: TransmitMode = TransmitMode.Never,
  ) {}

  async pushAll(): Promise<void> {
    const serverHashes = await this.client.getHashes();

    const payloads: Record<string, InventoryPayload> = {};
    const uploadFiles: Record<string, string> = {};
    const pushedLockHashes: Record<string, string> = {};
    const pushedFindingsHashes: Record<string, string> = {};

    for (const collector of this.collectors) {
      const ecosystem = collector.ecosystem();
      const serverHash = serverHashes[ecosystem] ?? null;

      const cachedLockHash = this.cache.get(ecosystem);
      const localLockHash = collector.lockFileHash();

      // With the audit tool available, findings can change while the lockfile doesn't (new advisories).
      if (cachedLockHash !== null && localLockHash !== null && cachedLockHash === localLockHash && !collector.isToolAvailable()) {
        continue;
      }

      const payload = collector.collect();
      if (payload === null) {
        continue;
      }

      const findingsKey = `${ecosystem}.findings`;
      const findingsHash = computeFindingsHash(payload);
      const packagesChanged = computeHash(payload) !== serverHash;

      if (!packagesChanged && findingsHash === this.cache.get(findingsKey)) {
        if (localLockHash !== null) {
          this.cache.set(ecosystem, localLockHash);
        }
        continue;
      }

      payloads[ecosystem] = payload;
      pushedFindingsHashes[findingsKey] = findingsHash;

      if (localLockHash !== null) {
        pushedLockHashes[ecosystem] = localLockHash;
      }

      const lockFiles = collector.lockFiles();
      if (packagesChanged && this.shouldUploadFiles(collector) && Object.keys(lockFiles).length > 0) {
        Object.assign(uploadFiles, lockFiles);
      }
    }

    if (Object.keys(payloads).length === 0) {
      return;
    }

    await this.client.push(payloads);

    if (Object.keys(uploadFiles).length > 0) {
      await this.client.uploadFiles(uploadFiles);
    }

    for (const [key, hash] of Object.entries({ ...pushedLockHashes, ...pushedFindingsHashes })) {
      this.cache.set(key, hash);
    }
  }

  private shouldUploadFiles(collector: CollectorInterface): boolean {
    switch (this.transmitFiles) {
      case TransmitMode.Always:
        return true;
      case TransmitMode.Never:
        return false;
      case TransmitMode.OnDemand:
        return !collector.isToolAvailable();
    }
  }
}
