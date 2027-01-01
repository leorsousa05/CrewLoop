# Publishing

One package is published: `@archznn/crewloop-skills`.

1. Bump `version` in `package.json`.
2. Merge into `main`. The `release-tag` workflow creates the `v<version>` tag.
3. The `publish-npm` workflow builds and publishes it. The repository needs an `NPM_TOKEN` secret.
