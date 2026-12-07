import type { HeaderMap } from './types';

export const MASK = '[REDACTED]';

const SENSITIVE_HEADER =
  /^(authorization|proxy-authorization|cookie|set-cookie|x-api-key|x-auth-token|x-csrf-token|x-xsrf-token)$/i;

/** Key names (JSON keys, query params, form fields) whose values get masked. */
const SENSITIVE_KEY_SOURCE =
  'pass(?:word|wd)?|secret|token|api[-_]?key|authorization|cookie|session|ssn|card(?:number)?|cvv|otp';
const SENSITIVE_KEY = new RegExp(SENSITIVE_KEY_SOURCE, 'i');

// ?token=abc&x=1  ->  ?token=[REDACTED]&x=1
const QUERY_PAIR = new RegExp(`([?&][^=&#]*(?:${SENSITIVE_KEY_SOURCE})[^=&#]*=)[^&#]*`, 'gi');
// token=abc&x=1 (form-encoded body)  ->  token=[REDACTED]&x=1
const FORM_PAIR = new RegExp(`(^|&)([^=&]*(?:${SENSITIVE_KEY_SOURCE})[^=&]*)=[^&]*`, 'gi');

export function redactHeaders(headers: HeaderMap): HeaderMap {
  return Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [
      name,
      SENSITIVE_HEADER.test(name) ? MASK : value,
    ]),
  );
}

/** Masks sensitive query params, leaving the rest of the URL untouched. */
export function redactUrl(raw: string): string {
  return raw.replace(QUERY_PAIR, `$1${MASK}`);
}

export function redactJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactJsonValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, v]) => [
        key,
        SENSITIVE_KEY.test(key) ? MASK : redactJsonValue(v),
      ]),
    );
  }
  return value;
}

/** Redacts JSON bodies by key name (2-space indented) and form-encoded bodies by field name. */
export function redactBody(raw: string | null, indent = 2): string | null {
  if (!raw) return raw;
  try {
    return JSON.stringify(redactJsonValue(JSON.parse(raw)), null, indent);
  } catch {
    return raw.replace(FORM_PAIR, `$1$2=${MASK}`);
  }
}
