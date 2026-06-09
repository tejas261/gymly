import { isAllowedEvent, sanitizeProps, ALLOWED_EVENTS } from './analytics';

describe('isAllowedEvent', () => {
  it('accepts an allowlisted event', () => {
    expect(isAllowedEvent('connect_sent')).toBe(true);
  });
  it('rejects an unknown event', () => {
    expect(isAllowedEvent('health_synced')).toBe(false);
  });
  it('has no health/location names in the allowlist', () => {
    const banned = /step|calorie|kcal|health|lat|lng|location|coord|dob|birth/i;
    expect(ALLOWED_EVENTS.some((e) => banned.test(e))).toBe(false);
  });
});

describe('sanitizeProps', () => {
  it('strips health/location/PII keys', () => {
    const out = sanitizeProps({
      gym_id: 'g1',
      steps: 5000,
      lat: 1.2,
      email: 'a@b.c',
      screen: 'home',
    });
    expect(out).toEqual({ gym_id: 'g1', screen: 'home' });
  });
  it('returns empty object for undefined input', () => {
    expect(sanitizeProps(undefined)).toEqual({});
  });
});
