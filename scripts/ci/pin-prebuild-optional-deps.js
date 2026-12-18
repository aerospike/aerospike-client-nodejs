#!/usr/bin/env node
'use strict'

/**
 * Set every @aerospike/prebuild-* optionalDependency to package.json version.
 * The dev bump calls this after `npm version`, which does not move those pins.
 */
const fs = require('fs')
const path = require('path')

const pkgPath = path.join(__dirname, '..', '..', 'package.json')
const original = fs.readFileSync(pkgPath, 'utf8')
const pkg = JSON.parse(original)
const version = pkg.version
const optional = pkg.optionalDependencies || {}

let text = original
let count = 0
for (const name of Object.keys(optional)) {
  if (!name.startsWith('@aerospike/prebuild-')) continue
  const current = optional[name]
  if (current === version) {
    count++
    continue
  }
  const key = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const from = current.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`("${key}"\\s*:\\s*")${from}(")`)
  const next = text.replace(pattern, `$1${version}$2`)
  if (next === text) {
    console.error(`pin-prebuild-optional-deps: could not update ${name}`)
    process.exit(1)
  }
  text = next
  count++
}

if (count === 0) {
  console.error('pin-prebuild-optional-deps: no @aerospike/prebuild-* optionalDependencies')
  process.exit(1)
}

if (text !== original) {
  fs.writeFileSync(pkgPath, text)
}
console.log(`pin-prebuild-optional-deps: ${count} pin(s) at ${version}`)
