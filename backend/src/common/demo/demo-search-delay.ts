export const DEMO_SEARCH_DELAYS_MS = {
  yerba: 2500,
  aceite: 1500,
  azucar: 300,
  azúcar: 300,
} as const;

export type DemoSearchDelayTerm = keyof typeof DEMO_SEARCH_DELAYS_MS;

export function isDemoSearchDelaysEnabled(
  nodeEnv: string | undefined = process.env.NODE_ENV,
  flag: string | undefined = process.env.ENABLE_DEMO_SEARCH_DELAYS,
): boolean {
  if (nodeEnv === 'production') {
    return false;
  }

  return flag === 'true';
}

export function readDemoSearchTerm(value: unknown): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== 'string') {
    return undefined;
  }

  const normalized = raw.trim().toLocaleLowerCase('es-AR');
  return normalized.length > 0 ? normalized : undefined;
}

export function getDemoSearchDelayMs(
  search: unknown,
  nodeEnv: string | undefined = process.env.NODE_ENV,
  flag: string | undefined = process.env.ENABLE_DEMO_SEARCH_DELAYS,
): number | null {
  if (!isDemoSearchDelaysEnabled(nodeEnv, flag)) {
    return null;
  }

  const term = readDemoSearchTerm(search);
  if (!term || !(term in DEMO_SEARCH_DELAYS_MS)) {
    return null;
  }

  return DEMO_SEARCH_DELAYS_MS[term as DemoSearchDelayTerm];
}
