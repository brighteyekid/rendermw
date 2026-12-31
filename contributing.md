# Contributing to rendermw

Thanks for helping. For anything larger than a small fix, please open an issue first so we can agree on the approach.

## Set up

You need Node.js 22 or later and [pnpm](https://pnpm.io/installation).

```bash
git clone https://github.com/brighteyekid/rendermw
cd rendermw
pnpm install
pnpm build
```

## Repository layout

| Path                | Contents                                |
| ------------------- | --------------------------------------- |
| `packages/rendermw` | The npm package                         |
| `apps/website`      | rendermw.vercel.app, built with Next.js |
| `docs`              | Documentation, published on the website |
| `examples`          | Example apps you can copy               |
| `bench`             | Benchmarks                              |

## Commands

| Command             | What it does                                 |
| ------------------- | -------------------------------------------- |
| `pnpm dev`          | Run the website locally                      |
| `pnpm test`         | Run the tests                                |
| `pnpm test:package` | Check the built package with Express 4 and 5 |
| `pnpm typecheck`    | Check types                                  |
| `pnpm lint`         | Check code style                             |
| `pnpm format`       | Fix code style                               |
| `pnpm bench`        | Run the benchmarks                           |

## Pull requests

- Add a test that fails without your change.
- Update `docs/` if behavior changes, and add an entry to `packages/rendermw/CHANGELOG.md`.
- The package has no runtime dependencies. Please keep it that way.

CI must pass before a pull request is merged. Vercel adds a preview of the website to each one.

## Releasing

For maintainers:

1. Update the version in `packages/rendermw/package.json` and the heading in its `CHANGELOG.md`.
2. Merge to `main`.
3. Push a matching tag: `git tag v0.2.0 && git push origin v0.2.0`.

The Release workflow runs CI, publishes to npm and creates the GitHub release. It uses npm [trusted publishing](https://docs.npmjs.com/trusted-publishers), so the repository holds no npm token.
