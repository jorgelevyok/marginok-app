export type QueryParamValue = string | number | undefined;

export function buildQueryParams(
  params: Record<string, QueryParamValue>,
): Record<string, string> {
  const query: Record<string, string> = {};

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) {
      continue;
    }

    const serialized = String(value).trim();
    if (serialized.length === 0) {
      continue;
    }

    query[key] = serialized;
  }

  return query;
}
