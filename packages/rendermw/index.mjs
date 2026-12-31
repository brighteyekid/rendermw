import rendermw from './dist/index.js';

export default rendermw;
export const {
  isBot,
  RenderCache,
  buildJsonLd,
  buildBreadcrumbSchema,
  buildShell,
  escapeHtml,
  matchPath,
} = rendermw;
