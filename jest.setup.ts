// Global test setup. Add module mocks here as features need them.
// @sentry/react-native starts interval timers at import time, which keep Jest
// from exiting cleanly. Use FACTORY mocks (not bare jest.mock, which still loads
// the real module to auto-shape it and thus still starts the timers).
jest.mock('@sentry/react-native', () => ({ init: jest.fn() }));
jest.mock('posthog-react-native', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({ capture: jest.fn() })),
}));

export {};
