export function loadVersioned<T>(key: string, version: number, parse: (data: unknown) => T | null): T | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? 'null') as { version?: number; data?: unknown } | null;
    if (!stored || stored.version !== version) return null;
    return parse(stored.data);
  } catch {
    return null;
  }
}

export function saveVersioned(key: string, version: number, data: unknown): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(key, JSON.stringify({ version, data }));
}
