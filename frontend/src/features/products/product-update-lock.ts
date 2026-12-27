const pendingProductUpdates = new Set<string>();

export function tryLockProductUpdate(uuid: string): boolean {
  if (pendingProductUpdates.has(uuid)) {
    return false;
  }

  pendingProductUpdates.add(uuid);
  return true;
}

export function unlockProductUpdate(uuid: string): void {
  pendingProductUpdates.delete(uuid);
}

export function isProductUpdatePending(uuid: string): boolean {
  return pendingProductUpdates.has(uuid);
}

export function resetProductUpdateLocks(): void {
  pendingProductUpdates.clear();
}
