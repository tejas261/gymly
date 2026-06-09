import { isAllowedEvent, sanitizeProps, ALLOWED_EVENTS } from './analytics';

describe('isAllowedEvent', () => {
  it('accepts an allowlisted event', () => {
    expect(isAllowedEvent('connect_sent')).toBe(true);
  });
  it('rejects an unknown event', () => {
    expect(isAllowedEvent('health_synced')).toBe(false);
  });
  it('has no health/location terms in the allowlist', () => {
    // snake_case-aware: catches a real `steps_synced` event, not the legitimate
    // word "step" inside `onboarding_step_completed`.
    const banned =
      /(^|_)(steps|calories?|kcal|health|lat|lng|lon|location|coords?|dob|birth|email|phone)(_|$)/i;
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
  it('blocks separated sensitive terms but keeps lookalikes', () => {
    const out = sanitizeProps({
      total_steps: 1,
      step_count: 2,
      display_name: 'x',
      platform: 'ios',
      template: 't',
      gym_id: 'g',
    });
    expect(out).toEqual({ platform: 'ios', template: 't', gym_id: 'g' });
  });
  it('blocks health/location terms including camelCase and abbreviations', () => {
    const out = sanitizeProps({
      latitude: 1,
      longitude: 2,
      heart_rate: 70,
      weight: 80,
      bmi: 22,
      userLocation: 'x',
      username: 'bob', // lookalike — kept
      screen: 'home', // safe — kept
    });
    expect(out).toEqual({ username: 'bob', screen: 'home' });
  });
});
