/** Truncates the middle of a URL path so both prefix and endpoint leaf remain visible. */
export function middleTruncate(value: string, maxChars = 46): string {
  if (value.length <= maxChars) return value;
  const keep = maxChars - 1;
  const head = Math.ceil(keep * 0.52);
  const tail = Math.floor(keep * 0.48);
  return `${value.slice(0, head)}…${value.slice(value.length - tail)}`;
}

