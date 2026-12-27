import {
  isDemoFailuresEnabled,
  shouldTriggerDemoFailure,
} from './demo-failure.js';

describe('demo failure gate', () => {
  it('enables the mechanism only outside production', () => {
    expect(isDemoFailuresEnabled('development', 'true')).toBe(true);
    expect(isDemoFailuresEnabled('test', 'true')).toBe(true);
    expect(isDemoFailuresEnabled('production', 'true')).toBe(false);
  });

  it('keeps the mechanism disabled by default', () => {
    expect(isDemoFailuresEnabled('development', undefined)).toBe(false);
    expect(isDemoFailuresEnabled('test', 'false')).toBe(false);
  });

  it('requires both the environment flag and the demo header', () => {
    expect(shouldTriggerDemoFailure('1', 'test', 'true')).toBe(true);
    expect(shouldTriggerDemoFailure('true', 'development', 'true')).toBe(true);
    expect(shouldTriggerDemoFailure(undefined, 'test', 'true')).toBe(false);
    expect(shouldTriggerDemoFailure('1', 'test', 'false')).toBe(false);
    expect(shouldTriggerDemoFailure('1', 'production', 'true')).toBe(false);
  });
});
