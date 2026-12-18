const semver = require('semver')

// latest tag, last release tag, bump type (major|minor|patch).
// The bump is applied to the last release, not to an in-progress dev tag.
// 7.0.1-dev.2 + major, with release v7.0.1, starts 8.0.0-dev.0.
// 8.0.0-dev.0 + major stays on that line and becomes 8.0.0-dev.1.
const latestTag = semver.parse(process.argv[2])
const releaseTag = semver.parse(process.argv[3])
const bumpType = process.argv[4]

if (!latestTag || !releaseTag) {
  console.error('Invalid version string')
  process.exit(1)
}

if (releaseTag.prerelease.length !== 0) {
  console.error('Release tag must not be a prerelease: ' + process.argv[3])
  process.exit(1)
}

if (bumpType !== 'major' && bumpType !== 'minor' && bumpType !== 'patch') {
  console.error('Bump type must be major, minor, or patch')
  process.exit(1)
}

const target = semver.parse(releaseTag.version)
target.inc('pre' + bumpType)

const continuing = latestTag.prerelease.length > 0 &&
  latestTag.major === target.major &&
  latestTag.minor === target.minor &&
  latestTag.patch === target.patch

const next = continuing ? semver.parse(latestTag.version) : semver.parse(target.version)
next.inc('prerelease', 'dev')
console.log(next.format())
