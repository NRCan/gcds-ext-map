#!/usr/bin/env bash
#
# check-stencil-alignment.sh
#
# Checks that gcds-ext-map is built with the same Stencil major.minor version
# as the @gcds-core/components it is loaded alongside. Pages that load both
# component libraries carry two Stencil runtimes, and mismatched runtimes can
# cause 'Constructor not found' errors.
#
# The root and gcds-docs/ have separate lockfiles, so they can drift apart:
#   - gcds-ext-map is compiled by the root's @stencil/core;
#   - the docs site serves the @gcds-core/components in gcds-docs/node_modules;
#   - demo/ and Storybook use the root's @gcds-core/components (peer dependency).
# Each @gcds-core/components copy is compared using the Stencil compiler
# version recorded in its collection manifest, i.e. the one that built it.
#
# Usage:
#   npm run docs:check-stencil   # or: bash scripts/check-stencil-alignment.sh
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "==> Checking Stencil version alignment..."

REPO_ROOT="$REPO_ROOT" node <<'NODE'
const fs = require('fs');
const path = require('path');

const root = process.env.REPO_ROOT;
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const majorMinor = (v) => (String(v).match(/(\d+)\.(\d+)/) || []).slice(1, 3).join('.');
const warn = (msg) => console.error(`WARNING: ${msg}`);

const stencilPkg = path.join(root, 'node_modules/@stencil/core/package.json');
if (!fs.existsSync(stencilPkg)) {
  warn('gcds-ext-map: @stencil/core not installed. Run npm ci.');
  process.exit(1);
}
const mapStencil = readJson(stencilPkg).version;
console.log(`  gcds-ext-map build Stencil:            ${mapStencil}`);

const copies = [
  { label: 'gcds-docs/ (docs site)', dir: path.join(root, 'gcds-docs'), install: 'npm --prefix gcds-docs ci' },
  { label: 'root (demo/, Storybook)', dir: root, install: 'npm ci' }
];

let failed = false;
for (const { label, dir, install } of copies) {
  const pkgDir = path.join(dir, 'node_modules/@gcds-core/components');
  const pkgFile = path.join(pkgDir, 'package.json');
  if (!fs.existsSync(pkgFile)) {
    warn(`@gcds-core/components not installed in ${label}. Run ${install}.`);
    failed = true;
    continue;
  }
  const pkg = readJson(pkgFile);
  const manifest = path.join(pkgDir, 'dist/collection/collection-manifest.json');
  const built = fs.existsSync(manifest) ? readJson(manifest).compiler?.version : undefined;
  const stencil = built || pkg.dependencies?.['@stencil/core'] || 'not found';
  const how = built ? 'built with' : 'declares';
  console.log(`  @gcds-core/components ${pkg.version} in ${label}: ${how} Stencil ${stencil}`);
  if (majorMinor(stencil) !== majorMinor(mapStencil)) {
    warn(`  ✗ Stencil version MISMATCH in ${label}: gcds-ext-map uses ${mapStencil},`);
    warn(`    @gcds-core/components ${how} ${stencil}.`);
    warn("    This can cause 'Constructor not found' errors at runtime!");
    failed = true;
  }
}

if (failed) process.exit(1);
console.log(`  ✓ Stencil versions are aligned (${majorMinor(mapStencil)}.x)`);
NODE
