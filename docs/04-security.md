---
title: Security
description: What rendermw protects against, and what stays your responsibility.
---

## What is handled for you

- **Text is escaped.** This covers `title`, `description`, `canonical`, `ogImage`, `ogType` and `lang`. Pass plain text: a value you escaped yourself is escaped twice.
- **`html` is escaped too**, unless you set `trustedHtml: true`.
- **JSON-LD cannot close its script tag.** The characters `<`, `>`, `&`, U+2028 and U+2029 are written as Unicode escapes.
- **Unsafe URLs are left out.** `canonical`, `ogImage` and breadcrumb URLs must be `http(s)://` or a `/path`. Schemes such as `javascript:` and `data:`, URLs that start with `//`, and control characters are rejected.
- **The cache has a limit**, so random query strings cannot fill your memory.
- **Bad requests do not crash the server.** Broken URL encoding does not match any route, and errors in `render()` are caught.
- **Only the first 1024 characters of the User-Agent are read.**

## What you need to do

### Escape values inside trusted HTML

With `trustedHtml: true`, `html` is sent exactly as you wrote it. Run every value from a user or a database through `escapeHtml()`:

```js
return {
  title: review.title,
  description: review.summary,
  canonical: `https://example.com/reviews/${review.id}`,
  html: `<h1>${escapeHtml(review.title)}</h1><p>${escapeHtml(review.body)}</p>`,
  trustedHtml: true,
};
```

`escapeHtml()` is for text and quoted attributes. It does not make a link safe, so check the scheme of any URL you put in `href` or `src`. If you store rich text as HTML, clean it with a sanitizer first.

### Check URLs in your own schema

URLs inside `schema` are not checked, because rendermw cannot tell which fields are links.

### Never rely on the User-Agent for access control

Anyone can claim to be Googlebot. Only return public content from `render()`.

## Report a vulnerability

Please report it privately, as described in the [security policy](https://github.com/brighteyekid/rendermw/blob/main/SECURITY.md).
