import {
  getDemoSearchDelayMs,
  isDemoSearchDelaysEnabled,
} from './demo-search-delay.js';

describe('demo search delay gate', () => {
  it('enables the mechanism only outside production', () => {
    expect(isDemoSearchDelaysEnabled('development', 'true')).toBe(true);
    expect(isDemoSearchDelaysEnabled('test', 'true')).toBe(true);
    expect(isDemoSearchDelaysEnabled('production', 'true')).toBe(false);
  });

  it('keeps the mechanism disabled by default', () => {
    expect(isDemoSearchDelaysEnabled('development', undefined)).toBe(false);
    expect(getDemoSearchDelayMs('yerba', 'test', 'false')).toBeNull();
  });

  it('returns fixed delays only for the documented search terms', () => {
    expect(getDemoSearchDelayMs('yerba', 'test', 'true')).toBe(2500);
    expect(getDemoSearchDelayMs('ACEITE', 'test', 'true')).toBe(1500);
    expect(getDemoSearchDelayMs('azúcar', 'development', 'true')).toBe(300);
    expect(getDemoSearchDelayMs('leche', 'test', 'true')).toBeNull();
    expect(getDemoSearchDelayMs('yerba', 'production', 'true')).toBeNull();
  });
});
