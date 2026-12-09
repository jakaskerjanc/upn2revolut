import { describe, expect, it } from 'vitest';
import { DEFAULT_REVOLUT_LINK, resolveRevolutLink } from './revolut';

describe('resolveRevolutLink', () => {
  it('falls back to the default link', () => {
    expect(resolveRevolutLink(undefined)).toBe(DEFAULT_REVOLUT_LINK);
    expect(resolveRevolutLink('  ')).toBe(DEFAULT_REVOLUT_LINK);
    expect(DEFAULT_REVOLUT_LINK).toBe('revolut://app/payments-qr-scan');
  });

  it('uses the build-time link', () => {
    expect(resolveRevolutLink('revolut://app/scan')).toBe('revolut://app/scan');
    expect(resolveRevolutLink('https://revolut.me')).toBe('https://revolut.me');
  });

  it('ignores a link that is not a revolut: or https: url', () => {
    expect(resolveRevolutLink('javascript:alert(1)')).toBe(DEFAULT_REVOLUT_LINK);
    expect(resolveRevolutLink('not a url')).toBe(DEFAULT_REVOLUT_LINK);
  });
});
