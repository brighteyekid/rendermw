const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
};

/**
 * Escapes a value for use in an HTML text node or a quoted attribute.
 * `null` and `undefined` become an empty string.
 *
 * @example
 * escapeHtml('<b>"Tom" & Jerry</b>'); // &lt;b&gt;&quot;Tom&quot; &amp; Jerry&lt;/b&gt;
 */
export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"'`]/g, (char) => HTML_ENTITIES[char]);
}

/**
 * Returns `url` if it is an http(s) URL or a root-relative path, otherwise `null`.
 *
 * Rejects other schemes, protocol-relative URLs (including the `/\host` form that
 * browsers treat as `//host`), and any URL containing control characters.
 * The result still has to be HTML-escaped before it is placed in markup.
 */
export function sanitizeUrl(url: unknown): string | null {
  if (typeof url !== 'string' || /[\u0000-\u001f\u007f-\u009f]/.test(url)) return null;
  return /^(?:https?:\/\/[^/\\]|\/(?![/\\]))/i.test(url) ? url : null;
}
