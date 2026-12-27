import { describe, expect, it } from 'vitest';
import { CalculationError } from './decimal.js';
import {
  calculateAdjustedCost,
  calculateCostSimulation,
  calculateCurrentMargin,
  calculateMarkup,
  calculatePriceDifference,
  calculateProductMetrics,
  calculateProfit,
  calculateSuggestedPrice,
} from './product-metrics.js';

describe('calculateProfit', () => {
  it('calculates gross profit from sale price and cost', () => {
    expect(calculateProfit('3990.00', '2850.00')).toBe('1140.00');
  });

  it('keeps decimal precision for money values', () => {
    expect(calculateProfit('10.10', '3.33')).toBe('6.77');
  });

  it('allows negative profit when selling below cost', () => {
    expect(calculateProfit('80.00', '100.00')).toBe('-20.00');
  });

  it('rejects negative cost or price', () => {
    expect(() => calculateProfit('10.00', '-1.00')).toThrow(CalculationError);
    expect(() => calculateProfit('-10.00', '1.00')).toThrow(CalculationError);
  });

  it('rejects NaN and Infinity', () => {
    expect(() => calculateProfit(Number.NaN, '10.00')).toThrow(CalculationError);
    expect(() => calculateProfit('10.00', Number.POSITIVE_INFINITY)).toThrow(
      CalculationError,
    );
  });
});

describe('calculateCurrentMargin', () => {
  it('calculates margin over sale price', () => {
    expect(calculateCurrentMargin('150.00', '100.00')).toBe('33.33');
  });

  it('returns a negative margin when selling below cost', () => {
    expect(calculateCurrentMargin('80.00', '100.00')).toBe('-25.00');
  });

  it('returns null when sale price is zero', () => {
    expect(calculateCurrentMargin('0.00', '10.00')).toBeNull();
  });
});

describe('calculateSuggestedPrice', () => {
  it('calculates suggested price from cost and target margin', () => {
    expect(calculateSuggestedPrice('100.00', '30.00')).toBe('142.86');
  });

  it('returns the same cost when target margin is 0%', () => {
    expect(calculateSuggestedPrice('2850.00', '0.00')).toBe('2850.00');
  });

  it('supports a target margin close to 100%', () => {
    expect(calculateSuggestedPrice('10.00', '99.99')).toBe('100000.00');
  });

  it('rejects a target margin of 100%', () => {
    expect(() => calculateSuggestedPrice('10.00', '100.00')).toThrow(
      CalculationError,
    );
  });

  it('rounds suggested price up so it does not fall below the target margin', () => {
    expect(calculateSuggestedPrice('1.00', '33.00')).toBe('1.50');
    expect(calculateCurrentMargin('1.50', '1.00')).toBe('33.33');
  });
});

describe('calculateMarkup', () => {
  it('calculates markup over cost and differs from margin', () => {
    expect(calculateMarkup('150.00', '100.00')).toBe('50.00');
    expect(calculateCurrentMargin('150.00', '100.00')).toBe('33.33');
  });

  it('returns null when cost is zero', () => {
    expect(calculateMarkup('10.00', '0.00')).toBeNull();
  });
});

describe('calculateAdjustedCost', () => {
  it('keeps the cost when the increase is 0%', () => {
    expect(calculateAdjustedCost('2850.00', '0.00')).toBe('2850.00');
  });

  it('applies a 10% cost increase', () => {
    expect(calculateAdjustedCost('2850.00', '10.00')).toBe('3135.00');
  });

  it('rounds adjusted cost to two decimals', () => {
    expect(calculateAdjustedCost('10.10', '10.00')).toBe('11.11');
  });
});

describe('calculatePriceDifference', () => {
  it('returns suggested price minus current price', () => {
    expect(calculatePriceDifference('142.86', '150.00')).toBe('-7.14');
  });

  it('returns null when suggested price is undefined', () => {
    expect(calculatePriceDifference(null, '150.00')).toBeNull();
  });
});

describe('calculateProductMetrics', () => {
  it('centralizes product indicators', () => {
    expect(
      calculateProductMetrics({
        cost: '2850.00',
        salePrice: '3990.00',
        targetMargin: '28.00',
      }),
    ).toEqual({
      profit: '1140.00',
      current_margin: '28.57',
      suggested_price: '3958.34',
      markup: '40.00',
      price_difference: '-31.66',
    });
  });
});

describe('calculateCostSimulation', () => {
  it('simulates a 10% cost increase without changing the current sale price', () => {
    expect(
      calculateCostSimulation({
        cost: '100.00',
        salePrice: '150.00',
        targetMargin: '30.00',
        inflationPercentage: '10.00',
      }),
    ).toEqual({
      original_cost: '100.00',
      adjusted_cost: '110.00',
      current_sale_price: '150.00',
      suggested_price: '157.15',
      target_margin: '30.00',
      price_difference: '7.15',
      resulting_margin: '26.67',
    });
  });
});
