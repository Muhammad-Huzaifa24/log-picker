/**
 * Copies text (and optional rich HTML) to the clipboard. The async Clipboard API
 * can be rejected inside DevTools panels (focus/permissions), so we fall back
 * to execCommand('copy') with a temporary copy-event handler for HTML.
 */
export async function copyText(text: string, html?: string): Promise<boolean> {
  if (html && typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/plain': new Blob([text], { type: 'text/plain' }),
          'text/html': new Blob([html], { type: 'text/html' }),
        }),
      ]);
      return true;
    } catch {
      // Fall through to execCommand fallback below.
    }
  } else if (!html && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback below.
    }
  }

  const onCopy = html
    ? (e: ClipboardEvent) => {
        if (!e.clipboardData) return;
        e.preventDefault();
        e.clipboardData.setData('text/plain', text);
        e.clipboardData.setData('text/html', html);
      }
    : null;

  if (onCopy) document.addEventListener('copy', onCopy);

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.append(textarea);
  textarea.select();
  try {
    return document.execCommand('copy');
  } finally {
    if (onCopy) document.removeEventListener('copy', onCopy);
    textarea.remove();
  }
}
