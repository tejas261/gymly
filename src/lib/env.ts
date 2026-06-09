type Source = Record<string, string | undefined>;

export function requireEnv(name: string, source: Source = process.env): string {
  const value = source[name];
  if (value === undefined || value === '') {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}
