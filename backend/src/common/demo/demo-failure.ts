export const DEMO_FAILURE_HEADER = 'x-demo-failure';
export const DEMO_FAILURE_DELAY_MS = 1500;
export const DEMO_FAILURE_MESSAGE =
  'Fallo de demostración controlado. El producto no fue modificado.';

export function isDemoFailuresEnabled(
  nodeEnv: string | undefined = process.env.NODE_ENV,
  flag: string | undefined = process.env.ENABLE_DEMO_FAILURES,
): boolean {
  if (nodeEnv === 'production') {
    return false;
  }

  return flag === 'true';
}

export function isDemoFailureHeaderEnabled(
  headerValue: string | string[] | undefined,
): boolean {
  const value = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  return value === '1' || value === 'true';
}

export function shouldTriggerDemoFailure(
  headerValue: string | string[] | undefined,
  nodeEnv: string | undefined = process.env.NODE_ENV,
  flag: string | undefined = process.env.ENABLE_DEMO_FAILURES,
): boolean {
  return (
    isDemoFailuresEnabled(nodeEnv, flag) &&
    isDemoFailureHeaderEnabled(headerValue)
  );
}
