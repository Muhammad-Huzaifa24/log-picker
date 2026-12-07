import { browser } from '#imports';
import type { CapturedCall, HeaderMap } from './types';

/**
 * Minimal structural type for the HAR entries DevTools hands us.
 * We define it ourselves because Chrome adds fields (`_resourceType`,
 * `getContent`) that the generated typings don't cover.
 */
interface HarHeader {
  name: string;
  value: string;
}

interface HarEntryLike {
  startedDateTime: string;
  time?: number;
  _resourceType?: string;
  request: {
    method: string;
    url: string;
    headers: HarHeader[];
    postData?: { mimeType?: string; text?: string };
  };
  response: {
    status: number;
    statusText?: string;
    headers?: HarHeader[];
    bodySize?: number;
    content: { mimeType?: string; size?: number; text?: string };
  };
  getContent?: (cb: (content: string | null, encoding: string) => void) => void;
}

const toHeaderMap = (headers: HarHeader[] = []): HeaderMap =>
  Object.fromEntries(headers.map((h) => [h.name, h.value]));

function parseUrlParts(raw: string): { host: string; pathname: string } {
  try {
    const parsed = new URL(raw);
    return {
      host: parsed.host,
      pathname: `${parsed.pathname}${parsed.search}`,
    };
  } catch {
    return { host: '', pathname: raw };
  }
}

/** Response bodies are fetched lazily by DevTools. Falls back to inline HAR text. */
function readBody(entry: HarEntryLike): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof entry.getContent !== 'function') {
      resolve(entry.response.content.text ?? null);
      return;
    }
    entry.getContent((content, encoding) => {
      // base64 means binary (image, pdf...): not useful in a bug report.
      resolve(encoding === 'base64' ? null : (content ?? null));
    });
  });
}

function computeSizeBytes(entry: HarEntryLike, responseBody: string | null): number | null {
  const contentSize = entry.response.content.size;
  if (typeof contentSize === 'number' && contentSize >= 0) return contentSize;
  if (typeof entry.response.bodySize === 'number' && entry.response.bodySize >= 0) {
    return entry.response.bodySize;
  }
  if (responseBody !== null) {
    return new TextEncoder().encode(responseBody).byteLength;
  }
  return null;
}

async function toCapturedCall(entry: HarEntryLike): Promise<CapturedCall> {
  const { request, response } = entry;
  const responseBody = await readBody(entry);
  const { host, pathname } = parseUrlParts(request.url);
  const durationMs =
    typeof entry.time === 'number' && Number.isFinite(entry.time) && entry.time >= 0
      ? Math.round(entry.time)
      : null;

  return {
    id: `${entry.startedDateTime}|${request.method}|${request.url}`,
    method: request.method,
    url: request.url,
    host,
    pathname,
    status: response.status,
    statusText: response.statusText ?? '',
    resourceType: entry._resourceType ?? 'other',
    requestHeaders: toHeaderMap(request.headers),
    responseHeaders: toHeaderMap(response.headers),
    requestBody: request.postData?.text ?? null,
    responseBody,
    responseMimeType: response.content.mimeType ?? '',
    startedAt: entry.startedDateTime,
    durationMs,
    sizeBytes: computeSizeBytes(entry, responseBody),
  };
}

/** Subscribe to requests as they finish. Returns an unsubscribe function. */
export function startCapture(onCall: (call: CapturedCall) => void): () => void {
  const handler = async (raw: unknown) => {
    try {
      onCall(await toCapturedCall(raw as HarEntryLike));
    } catch (error) {
      console.error('[API Copy] Failed to capture request', error);
    }
  };

  browser.devtools.network.onRequestFinished.addListener(handler);
  return () => browser.devtools.network.onRequestFinished.removeListener(handler);
}

/** Requests DevTools already recorded before this panel was first opened. */
export function loadExistingCalls(): Promise<CapturedCall[]> {
  return new Promise((resolve) => {
    browser.devtools.network.getHAR(async (harLog) => {
      const entries = ((harLog as { entries?: unknown[] } | undefined)?.entries ??
        []) as HarEntryLike[];
      const settled = await Promise.allSettled(entries.map(toCapturedCall));
      resolve(settled.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])));
    });
  });
}

/** Resolves the inspected page's host so "This site only" can filter accurately. */
export function getInspectedHost(): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      browser.devtools.inspectedWindow.eval('window.location.host', (result, exceptionInfo) => {
        if (exceptionInfo || typeof result !== 'string' || !result) {
          resolve(null);
          return;
        }
        resolve(result);
      });
    } catch {
      resolve(null);
    }
  });
}
