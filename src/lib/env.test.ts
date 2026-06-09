import { requireEnv } from './env';

describe('requireEnv', () => {
  it('returns the value when present', () => {
    expect(requireEnv('KEY', { KEY: 'abc' })).toBe('abc');
  });
  it('throws a descriptive error when missing', () => {
    expect(() => requireEnv('KEY', {})).toThrow('Missing required env var: KEY');
  });
  it('throws when empty string', () => {
    expect(() => requireEnv('KEY', { KEY: '' })).toThrow('Missing required env var: KEY');
  });
});
