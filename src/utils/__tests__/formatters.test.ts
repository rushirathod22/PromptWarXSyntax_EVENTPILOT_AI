import { describe, it, expect } from 'vitest';
import { formatINR, formatNumberIN, formatDisplayDate, addDaysISO } from '../formatters';

describe('Formatter Utilities', () => {
  it('formats Indian Rupees using lakh/crore grouping', () => {
    expect(formatINR(100000)).toBe('₹1,00,000');
    expect(formatINR(50000)).toBe('₹50,000');
    expect(formatINR(Number.NaN)).toBe('₹0');
  });

  it('formats Indian numbers and dates accurately', () => {
    expect(formatNumberIN(125000)).toBe('1,25,000');
    expect(addDaysISO('2027-01-10', 5)).toBe('2027-01-15');
    expect(formatDisplayDate('2027-01-20')).toContain('2027');
  });
});
