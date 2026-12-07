export type HeaderMap = Record<string, string>;

export type ReportFormat = 'slack' | 'markdown';

export interface CapturedCall {
  /** Stable id so backfilled and live entries never duplicate. */
  id: string;
  method: string;
  url: string;
  host: string;
  pathname: string;
  status: number;
  statusText: string;
  /** HAR resource type from Chrome: 'xhr' | 'fetch' | 'document' | ... */
  resourceType: string;
  requestHeaders: HeaderMap;
  responseHeaders: HeaderMap;
  requestBody: string | null;
  responseBody: string | null;
  responseMimeType: string;
  /** ISO timestamp */
  startedAt: string;
  /** Total request duration in milliseconds, if reported by DevTools HAR. */
  durationMs: number | null;
  /** Response payload size in bytes, if known. */
  sizeBytes: number | null;
}

export interface Settings {
  /** Include request headers in the copied output. */
  includeHeaders: boolean;
  /** Mask tokens, passwords, cookies, etc. in everything you copy or preview. */
  redact: boolean;
  /** Only list XHR/fetch calls (hides images, scripts, CSS...). */
  apiOnly: boolean;
  /** Default report format for the primary Copy report button. */
  reportFormat: ReportFormat;
}

export const DEFAULT_SETTINGS: Settings = {
  includeHeaders: false,
  redact: true,
  apiOnly: true,
  reportFormat: 'slack',
};
