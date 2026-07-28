# Changesets

Run `pnpm changeset` for user-facing package changes. The three public `@stephanbarker/justo-*` packages are versioned and released together.

## First publication bootstrap

npm requires each package to exist before a trusted publisher can be configured. The first 0.1.0 release therefore needs one interactive maintainer publish:

1. Confirm that your npm account owns or can publish public packages under the `@stephanbarker` scope.
2. Confirm that all three package manifests and changelogs remain at 0.1.0. The initial Changeset has already been consumed and must not be recreated for the package rename.
3. From a clean checkout of that exact `main` commit, use Node 22.14.0 or newer and run `npm install --global npm@11.10.1`, `npm login`, `npm whoami`, `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm typecheck:packages`, `pnpm smoke:packages`, and `pnpm release`. Authentication stays in the maintainer's user-level npm configuration; do not create or commit a project token or `.npmrc`.
4. On npmjs.com, configure a GitHub Actions trusted publisher separately for `@stephanbarker/justo-core`, `@stephanbarker/justo-tools`, and `@stephanbarker/justo-pdf`: owner `sbarkerzamora`, repository `justo`, workflow `release.yml`, environment `npm`, allowed action `npm publish`.
5. After one OIDC release succeeds, set each package's publishing access to require 2FA and disallow tokens, then revoke any obsolete publish tokens.

All later releases are created by the release workflow with short-lived OIDC credentials and provenance. The `npm` GitHub environment should require maintainer approval.
