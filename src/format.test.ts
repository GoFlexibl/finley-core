import { describe, expect, it } from 'vitest';
import { formatCell, formatCompact, formatKpiValue } from './format';

describe('formatCell', () => {
  it('shows a missing value as a plain hyphen', () => {
    expect(formatCell(null)).toBe('-');
    expect(formatCell(undefined, 'gpv')).toBe('-');
  });

  it('keeps an ASCII minus on negative numbers, numeric strings and percentages', () => {
    expect(formatCell(-12.5)).toBe('-12.5');
    expect(formatCell('-0.75', 'margin')).toBe('-0.75%');
    expect(formatCell(-3, 'year')).toBe('-3');
  });
});

describe('formatKpiValue / formatCompact', () => {
  it('keeps an ASCII minus on compact negatives', () => {
    expect(formatCompact(-2_400_000)).toBe('-2.40M');
    expect(formatCompact(-18_200)).toBe('-18.2K');
    expect(formatKpiValue('-5530000.000000')).toBe('-5.53M');
  });
});

// 2026-12-08: "when is the last month of my transaction data?" showed a card "Last Year"
// reading "2.0K". The backend sent the label title-cased, which the column rules did not read.
describe('formatKpiValue reads a card label in either shape', () => {
  it('shows a year or month as a plain integer', () => {
    expect(formatKpiValue(2026, 'last_year')).toBe('2026');
    expect(formatKpiValue(2026, 'Last Year')).toBe('2026');
    expect(formatKpiValue('10', 'Last Month')).toBe('10');
  });

  it('shows a rate or margin with a percent sign, never shortened', () => {
    expect(formatKpiValue('2.41', 'effective_rate_pct')).toBe('2.41%');
    expect(formatKpiValue(-47500, 'Payment Margin Pct')).toBe('-47,500%');
  });

  it('shows an identifier exactly as it arrives', () => {
    expect(formatKpiValue('936200017349218', 'merchant_id')).toBe('936200017349218');
    expect(formatKpiValue(936200017349218, 'Merchant Id')).toBe('936200017349218');
  });

  it('still shortens an amount', () => {
    expect(formatKpiValue(202612, 'Gpv')).toBe('202.6K');
  });
});

describe('formatCell reads a title-cased column too', () => {
  it('keeps the year, percent and identifier rules', () => {
    expect(formatCell(2026, 'Last Year')).toBe('2026');
    expect(formatCell(1.5, 'Refund Rate')).toBe('1.5%');
    expect(formatCell(1234567, 'Merchant Id')).toBe('1234567');
  });
});

describe('a figure per account or terminal is a figure, not an identifier', () => {
  it('shortens it on a card and groups it in a cell', () => {
    expect(formatKpiValue('123456.789123', 'avg_gpv_per_account')).toBe('123.5K');
    expect(formatKpiValue(42000, 'Gpv Per Terminal')).toBe('42.0K');
    expect(formatCell(1234.5, 'gpv_per_account')).toBe('1,234.5');
  });
});

describe('a figure per month is a figure, not a month', () => {
  it('shortens it on a card', () => {
    expect(formatKpiValue(202612, 'avg_gpv_per_month')).toBe('202.6K');
    expect(formatCell(1234.5, 'Gpv Per Month')).toBe('1,234.5');
  });
});
