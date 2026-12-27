import { env } from "../../config/env";

export const DEMO_FAILURE_HEADER = "X-Demo-Failure";

let nextUpdateShouldFail = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function isDemoFailuresUiEnabled(): boolean {
  return env.enableDemoFailures;
}

export function subscribeDemoFailure(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getDemoFailureSnapshot(): boolean {
  return nextUpdateShouldFail;
}

export function setSimulateNextUpdateFailure(enabled: boolean): void {
  if (!isDemoFailuresUiEnabled()) {
    nextUpdateShouldFail = false;
    emit();
    return;
  }

  nextUpdateShouldFail = enabled;
  emit();
}

export function consumeDemoFailureHeader(): Record<string, string> | undefined {
  if (!isDemoFailuresUiEnabled() || !nextUpdateShouldFail) {
    return undefined;
  }

  nextUpdateShouldFail = false;
  emit();
  return { [DEMO_FAILURE_HEADER]: "1" };
}

export function resetDemoFailureState(): void {
  nextUpdateShouldFail = false;
  emit();
}
