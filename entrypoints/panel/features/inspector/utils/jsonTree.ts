export type JsonValueType = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

export function getJsonType(value: unknown): JsonValueType {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  const t = typeof value;
  if (t === 'object') return 'object';
  if (t === 'string') return 'string';
  if (t === 'number') return 'number';
  if (t === 'boolean') return 'boolean';
  return 'string';
}

export function tryParseJson(raw: string | null): { ok: true; data: unknown } | { ok: false } {
  if (!raw) return { ok: false };
  try {
    return { ok: true, data: JSON.parse(raw) };
  } catch {
    return { ok: false };
  }
}

/** Formats any JSON value with 2 spaces per indent for per-node clipboard copy. */
export function formatJsonNode(value: unknown): string {
  if (typeof value === 'string') return value;
  return JSON.stringify(value, null, 2);
}

/** Returns true if a node key or any descendant primitive matches the search needle. */
export function jsonSubtreeMatches(keyLabel: string | null, value: unknown, needle: string): boolean {
  if (!needle) return true;
  if (keyLabel && keyLabel.toLowerCase().includes(needle)) return true;

  if (value === null) return 'null'.includes(needle);
  if (typeof value !== 'object') {
    return String(value).toLowerCase().includes(needle);
  }
  if (Array.isArray(value)) {
    return value.some((item, idx) => jsonSubtreeMatches(String(idx), item, needle));
  }
  return Object.entries(value).some(([k, v]) => jsonSubtreeMatches(k, v, needle));
}

