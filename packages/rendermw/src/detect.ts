/**
 * Lowercase substrings that identify search, social, SEO and auditing bots.
 * `googlebot` also covers Googlebot-Image and Googlebot-Video.
 */
const BUILT_IN_BOTS: readonly string[] = [
  'googlebot',
  'bingbot',
  'slurp',
  'duckduckbot',
  'baiduspider',
  'yandexbot',
  'sogou',
  'exabot',
  'facebot',
  'facebookexternalhit',
  'twitterbot',
  'linkedinbot',
  'whatsapp',
  'telegrambot',
  'discordbot',
  'slackbot',
  'applebot',
  'pinterestbot',
  'semrushbot',
  'ahrefsbot',
  'mj12bot',
  'dotbot',
  'screaming frog',
  'gtmetrix',
  'lighthouse',
  'google-inspectiontool',
  'mediapartners-google',
  'adsbot-google',
  'apis-google',
  'google favicon',
];

/** One alternation of plain literals: about 3x faster than a loop, and with no quantifiers to backtrack. */
const BUILT_IN_PATTERN = new RegExp(BUILT_IN_BOTS.join('|'), 'i');

/** Only this much of the header is scanned, so its length cannot drive CPU cost. */
const MAX_UA_LENGTH = 1024;

/**
 * Determines whether a given user-agent string belongs to a bot or crawler.
 *
 * Performs a case-insensitive substring match against a built-in list of known
 * bots plus any user-supplied extra patterns.
 *
 * @param userAgent  - The HTTP User-Agent header value to test.
 * @param extraBots  - Optional additional bot substrings provided by the user.
 * @returns `true` if the user-agent matches any known bot pattern, `false` otherwise.
 *
 * @example
 * isBot('Mozilla/5.0 (compatible; Googlebot/2.1)'); // true
 * isBot('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'); // false
 * isBot('my-internal-scanner', ['my-internal-scanner']); // true
 */
export function isBot(userAgent: string, extraBots?: string[]): boolean {
  if (!userAgent || typeof userAgent !== 'string') return false;

  const ua = userAgent.slice(0, MAX_UA_LENGTH);
  if (BUILT_IN_PATTERN.test(ua)) return true;
  if (!extraBots?.length) return false;

  // An empty pattern would match every user, so it is ignored.
  const lowerUa = ua.toLowerCase();
  return extraBots.some((bot) => bot && lowerUa.includes(bot.toLowerCase()));
}
