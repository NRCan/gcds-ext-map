#!/usr/bin/env bash
#
# check-stencil-alignment.sh
#
# Checks that gcds-ext-map is built with the Stencil version that the
# @gcds-core/components installed in gcds-docs/ declares. The docs site loads
# both component libraries on one page, and mismatched Stencil runtimes can
# cause 'Constructor not found' errors.
#
# Usage:
#   npm run docs:check-stencil   # or: bash scripts/check-stencil-alignment.sh
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
GCDS_DOCS_DIR="$REPO_ROOT/gcds-docs"

info()  { echo "==> $*"; }
warn()  { echo "WARNING: $*" >&2; }

info "Checking Stencil version alignment..."

map_pkg="$REPO_ROOT/node_modules/@stencil/core/package.json"
docs_core_pkg="$GCDS_DOCS_DIR/node_modules/@gcds-core/components/package.json"

if [ ! -f "$map_pkg" ]; then
  warn "gcds-ext-map: @stencil/core not installed. Run npm install."
  exit 1
fi
if [ ! -f "$docs_core_pkg" ]; then
  warn "@gcds-core/components not installed in gcds-docs/. Run npm --prefix gcds-docs ci."
  exit 1
fi

map_stencil=$(node -p "require('$map_pkg').version")
docs_stencil=$(node -p "require('$docs_core_pkg').dependencies?.['@stencil/core'] || 'not found'")
docs_core_ver=$(node -p "require('$docs_core_pkg').version")
echo "  gcds-ext-map build Stencil:  $map_stencil"
echo "  @gcds-core/components:       $docs_core_ver (wants Stencil $docs_stencil)"

map_major_minor=$(echo "$map_stencil" | grep -oP '^\d+\.\d+')
if echo "$docs_stencil" | grep -qP "$map_major_minor"; then
  echo "  ✓ Stencil versions are aligned ($map_major_minor.x)"
else
  warn "  ✗ Stencil version MISMATCH — gcds-ext-map uses $map_stencil"
  warn "    @gcds-core/components declares $docs_stencil"
  warn "    This can cause 'Constructor not found' errors at runtime!"
  exit 1
fi
