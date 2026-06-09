import { scrubEvent } from './sentry';

describe('scrubEvent', () => {
  it('removes request bodies and cookies', () => {
    const out = scrubEvent({ request: { data: { steps: 5000 }, cookies: 'x' }, message: 'boom' });
    expect(out.request?.data).toBeUndefined();
    expect(out.request?.cookies).toBeUndefined();
    expect(out.message).toBe('boom');
  });
  it('drops user email/ip, keeps id', () => {
    const out = scrubEvent({ user: { id: 'u1', email: 'a@b.c', ip_address: '1.2.3.4' } });
    expect(out.user).toEqual({ id: 'u1' });
  });
  it('passes through when nothing sensitive', () => {
    const out = scrubEvent({ message: 'ok' });
    expect(out).toEqual({ message: 'ok' });
  });
});
