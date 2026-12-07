import { redactBody, redactHeaders, redactUrl } from './redact';
import type { CapturedCall, ReportFormat, Settings } from './types';

export type FormatOptions = Pick<Settings, 'includeHeaders' | 'redact'>;

const EMPTY = '_(empty)_';

/** Pretty-prints JSON with 2 spaces per indent; anything else is returned as-is. */
export function prettyJson(raw: string | null): string | null {
  if (!raw) return null;
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

function langFor(content: string): string {
  try {
    JSON.parse(content);
    return 'json';
  } catch {
    return '';
  }
}

/** Uses a fence longer than any backtick run inside the content, so it never breaks out. */
function fence(content: string, lang = ''): string {
  const longestRun = Math.max(0, ...(content.match(/`+/g) ?? []).map((m) => m.length));
  const ticks = '`'.repeat(Math.max(3, longestRun + 1));
  return `${ticks}${lang}\n${content}\n${ticks}`;
}

export function formatStatusCode(status: number): string {
  return status === 0 ? 'ERR' : String(status);
}

export const urlOf = (call: CapturedCall, { redact }: Pick<FormatOptions, 'redact'>) =>
  redact ? redactUrl(call.url) : call.url;

export const bodyOf = (raw: string | null, { redact }: Pick<FormatOptions, 'redact'>) =>
  prettyJson(redact ? redactBody(raw, 2) : raw);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const formatUrl = (call: CapturedCall, opts: Pick<FormatOptions, 'redact'>) =>
  `**Request URL:**\n${call.method} ${urlOf(call, opts)} ${formatStatusCode(call.status)}`;

export function formatUrlHtml(call: CapturedCall, opts: Pick<FormatOptions, 'redact'>): string {
  const fullUrl = urlOf(call, opts);
  const displayUrl = fullUrl.replace(/^https?:\/\//i, '');
  const statusCode = formatStatusCode(call.status);
  return `<div><strong>Request URL:</strong><br>${escapeHtml(call.method)} <a href="${escapeHtml(fullUrl)}" data-stringify-link="${escapeHtml(fullUrl)}">${escapeHtml(displayUrl)}</a> ${escapeHtml(statusCode)}</div>`;
}

function formatBodySection(
  heading: string,
  raw: string | null,
  opts: FormatOptions,
  withLang = false,
): string | null {
  const body = bodyOf(raw, opts);
  if (!body) return null;
  const lang = withLang ? langFor(body) : '';
  return `**${heading}:**\n${fence(body, lang)}`;
}

function formatBodySectionHtml(
  heading: string,
  raw: string | null,
  opts: FormatOptions,
): string | null {
  const body = bodyOf(raw, opts);
  if (!body) return null;
  return `<div style="margin:0"><strong>${escapeHtml(heading)}:</strong></div><pre style="margin:0">${escapeHtml(body)}</pre>`;
}

export function formatRequest(call: CapturedCall, opts: FormatOptions): string {
  return formatBodySection('Request', call.requestBody, opts) ?? '';
}

export function formatResponse(call: CapturedCall, opts: FormatOptions): string {
  return formatBodySection('Response', call.responseBody, opts) ?? '';
}

export function formatRequestHtml(call: CapturedCall, opts: FormatOptions): string {
  return formatBodySectionHtml('Request', call.requestBody, opts) ?? '';
}

export function formatResponseHtml(call: CapturedCall, opts: FormatOptions): string {
  return formatBodySectionHtml('Response', call.responseBody, opts) ?? '';
}

/**
 * Formats a call for Slack paste:
 * - Bold headings with colon (`**Request URL:**`, `**Request:**`, `**Response:**`)
 * - No blank line between heading and content/code block
 * - Plain triple-backtick code blocks with no language tag and 2-space indented JSON
 */
export function formatSlackReport(call: CapturedCall, opts: FormatOptions): string {
  const parts: string[] = [formatUrl(call, opts)];

  if (opts.includeHeaders) {
    const headers = opts.redact ? redactHeaders(call.requestHeaders) : call.requestHeaders;
    parts.push(`**Request headers:**\n${fence(JSON.stringify(headers, null, 2), '')}`);
  }

  parts.push(
    formatRequest(call, opts) || `**Request:**\n${EMPTY}`,
    formatResponse(call, opts) || `**Response:**\n${EMPTY}`,
  );

  return parts.join('\n\n');
}

export function formatSlackReportHtml(call: CapturedCall, opts: FormatOptions): string {
  const parts: string[] = [formatUrlHtml(call, opts)];

  if (opts.includeHeaders) {
    const headers = opts.redact ? redactHeaders(call.requestHeaders) : call.requestHeaders;
    parts.push(
      `<div style="margin:0"><strong>Request headers:</strong></div><pre style="margin:0">${escapeHtml(JSON.stringify(headers, null, 2))}</pre>`,
    );
  }

  parts.push(
    formatRequestHtml(call, opts) ||
      '<div style="margin:0"><strong>Request:</strong><br><em>(empty)</em></div>',
    formatResponseHtml(call, opts) ||
      '<div style="margin:0"><strong>Response:</strong><br><em>(empty)</em></div>',
  );

  return parts.join('<div style="margin:0"><br></div>');
}

/** Formats a call as standard GitHub-flavored Markdown with 2-space indented JSON. */
export function formatMarkdownReport(call: CapturedCall, opts: FormatOptions): string {
  const parts: string[] = [formatUrl(call, opts)];

  if (opts.includeHeaders) {
    const headers = opts.redact ? redactHeaders(call.requestHeaders) : call.requestHeaders;
    parts.push(`**Request headers:**\n${fence(JSON.stringify(headers, null, 2), 'json')}`);
  }

  parts.push(
    formatBodySection('Request', call.requestBody, opts, true) || `**Request:**\n${EMPTY}`,
    formatBodySection('Response', call.responseBody, opts, true) || `**Response:**\n${EMPTY}`,
  );

  return parts.join('\n\n');
}

export function formatReport(
  call: CapturedCall,
  opts: FormatOptions,
  format: ReportFormat = 'slack',
): string {
  return format === 'markdown' ? formatMarkdownReport(call, opts) : formatSlackReport(call, opts);
}

const shellQuote = (value: string) => `'${value.replace(/'/g, `'\\''`)}'`;

/** cURL command. Always includes headers (a cURL without them rarely reproduces the call). */
export function formatCurl(call: CapturedCall, opts: FormatOptions): string {
  const headers = opts.redact ? redactHeaders(call.requestHeaders) : call.requestHeaders;
  const lines = [`curl -X ${call.method} ${shellQuote(urlOf(call, opts))}`];

  for (const [name, value] of Object.entries(headers)) {
    if (name.startsWith(':')) continue; // HTTP/2 pseudo-headers
    lines.push(`  -H ${shellQuote(`${name}: ${value}`)}`);
  }

  const body = opts.redact ? redactBody(call.requestBody, 2) : call.requestBody;
  if (body) lines.push(`  --data-raw ${shellQuote(body)}`);

  return lines.join(' \\\n');
}
