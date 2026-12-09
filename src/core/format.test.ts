import { describe, expect, it } from 'vitest';
import { D } from './decimal';
import { formatDecimal, formatDuration, formatHz, formatMass, formatNumber, formatPercent, formatSmall } from './format';

describe('formatNumber', () => {
  it('uses the pt-BR decimal comma and computing prefixes', () => {
    expect(formatNumber(96_400)).toBe('96,4 k');
    expect(formatNumber(1_250_000)).toBe('1,25 M');
    expect(formatNumber(512_000_000)).toBe('512 M');
    expect(formatNumber(3.2e9)).toBe('3,20 G');
  });

  it('formats small numbers without a prefix', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(0.2)).toBe('0,2');
    expect(formatNumber(9.99)).toBe('9,9');
    expect(formatNumber(5)).toBe('5');
    expect(formatNumber(5.04)).toBe('5');
    expect(formatNumber(5.2)).toBe('5,2');
    expect(formatNumber(42)).toBe('42');
    expect(formatNumber(999)).toBe('999');
    expect(formatNumber(1000)).toBe('1,00 k');
  });

  it('truncates balances instead of rounding them up', () => {
    expect(formatNumber(999_999)).toBe('999 k');
    expect(formatNumber(1_259_999)).toBe('1,25 M');
    expect(formatNumber(0.1999998)).toBe('0,1');
  });

  it('rounds rates when asked, crossing digit and prefix boundaries cleanly', () => {
    expect(formatNumber(0.1999998, { round: true })).toBe('0,2');
    expect(formatNumber(9.996e3, { round: true })).toBe('10,0 k');
    expect(formatNumber(99.96e3, { round: true })).toBe('100 k');
    expect(formatNumber(999.6e3, { round: true })).toBe('1,00 M');
    expect(formatNumber(9.96, { round: true })).toBe('10');
  });

  it('survives float noise (1.15 × 100 = 114.999…)', () => {
    expect(formatNumber(1.15e3)).toBe('1,15 k');
    expect(formatNumber(0.3)).toBe('0,3');
  });

  it('covers every prefix up to Q, then switches to scientific notation', () => {
    const expected = ['k', 'M', 'G', 'T', 'P', 'E', 'Z', 'Y', 'R', 'Q'];
    expected.forEach((prefix, i) => expect(formatNumber(D(`1e${3 * (i + 1)}`))).toBe(`1,00 ${prefix}`));
    expect(formatNumber(D('1.234e33'))).toBe('1,23e33');
    expect(formatNumber(D('5e600'))).toBe('5,00e600');
  });

  it('handles negative values', () => {
    expect(formatNumber(-1500)).toBe('−1,50 k');
  });
});

describe('other formats', () => {
  it('formats frequencies', () => {
    expect(formatHz(1)).toBe('1 Hz');
    expect(formatHz(2.56)).toBe('2,6 Hz');
    expect(formatHz(1.25e6)).toBe('1,25 MHz');
    expect(formatHz(3.4e9)).toBe('3,40 GHz');
  });

  it('formats plain decimals for the datasheet', () => {
    expect(formatDecimal(0.45)).toBe('0,45');
    expect(formatDecimal(0.8)).toBe('0,8');
    expect(formatDecimal(3.328, 2)).toBe('3,33');
    expect(formatDecimal(16)).toBe('16');
  });

  it('keeps tiny values visible', () => {
    expect(formatSmall(0)).toBe('0');
    expect(formatSmall(0.00472)).toBe('0,0047');
    expect(formatSmall(0.5)).toBe('0,5');
    expect(formatSmall(5.44)).toBe('5,4');
  });

  it('formats mass from grams to kilotonnes', () => {
    expect(formatMass(0)).toBe('0 g');
    expect(formatMass(0.35)).toBe('0,3 g');
    expect(formatMass(850)).toBe('850 g');
    expect(formatMass(3400)).toBe('3,4 kg');
    expect(formatMass(250_000)).toBe('250 kg');
    expect(formatMass(12e6)).toBe('12 t');
    expect(formatMass(1.25e9)).toBe('1,25 kt');
    expect(formatMass(3e12)).toBe('3,00 Mt');
    expect(formatMass(0.349, { round: true })).toBe('0,3 g');
  });

  it('formats percentages', () => {
    expect(formatPercent(0.594)).toBe('59%');
    expect(formatPercent(0.999999)).toBe('100%');
  });

  it('formats durations for the offline report', () => {
    expect(formatDuration(45)).toBe('45 s');
    expect(formatDuration(200)).toBe('3 min 20 s');
    expect(formatDuration(3900)).toBe('1 h 05 min');
    expect(formatDuration(-5)).toBe('0 s');
  });
});
