# Security policy

## Supported versions

Only the latest release receives security fixes.

| Version | Supported |
| ------- | --------- |
| 0.2.x   | Yes       |
| < 0.2   | No        |

## Report a vulnerability

Please do not open a public issue. Report it through [GitHub security advisories](https://github.com/brighteyekid/rendermw/security/advisories/new) instead.

Include the affected version, the impact, and steps or code to reproduce the problem. You can expect a first reply within 72 hours. Once a fix is released, you will be credited unless you prefer not to be.

## Scope

In scope:

- HTML, attribute or JSON-LD injection through escaped fields
- Cache poisoning through crafted requests
- Crashes or denial of service through crafted requests
- Unsafe URLs that pass the URL check

Out of scope:

- Unescaped values you put in `html` with `trustedHtml: true`
- Pretending to be a bot. The User-Agent is not a security boundary
- Vulnerabilities in Express or in your own `render()` functions

The [security documentation](https://rendermw.vercel.app/docs/security) describes the protections in detail.
