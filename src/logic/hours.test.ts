import { describe, expect, it } from '@jest/globals';
import { formatHour, formatHours } from './hours';

describe('opening hours', () => {
  it('formats 24h times for people', () => {
    expect(formatHour('11:00')).toBe('11 am');
    expect(formatHour('23:30')).toBe('11:30 pm');
    expect(formatHour('00:00')).toBe('12 am');
    expect(formatHour('12:00')).toBe('noon');
    expect(formatHour('23:59')).toBe('midnight');
    expect(formatHour('7:05')).toBe('7:05 am');
  });
  it('leaves bad input alone', () => {
    expect(formatHour('late')).toBe('late');
    expect(formatHour('25:00')).toBe('25:00');
  });
  it('joins a range', () => {
    expect(formatHours('11:00', '23:00')).toBe('11 am – 11 pm');
  });
});
