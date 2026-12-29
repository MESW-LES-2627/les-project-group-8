#!/usr/bin/env bash
# Deploy the backend as a Cloudflare Python Worker.
#
# Wrangler attaches every file under the entry point's directory to the bundle, so
# deploying from backend/ would upload local virtualenvs and tests. Stage only the
# Worker's Python code and dependencies in a temporary directory, then deploy from there.
#
#   ./deploy-worker.sh --env staging
#   ./deploy-worker.sh --dry-run --outdir /tmp/worker-bundle
set -euo pipefail
cd "$(dirname "$0")"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
stage="$work/app"
mkdir -p "$stage"

cp pyproject.toml wrangler.jsonc ./*.py "$stage/"
# Copy every top-level Python package (a directory with __init__.py), so a new module is
# included without editing this list; tests and migrations are not part of the Worker.
for package in */; do
  package=${package%/}
  if [ "$package" = "tests" ] || [ "$package" = "migrations" ]; then
    continue
  fi
  if [ -f "$package/__init__.py" ]; then
    cp -R "$package" "$stage/"
  fi
done
find "$stage" -name '__pycache__' -type d -prune -exec rm -rf {} +

cd "$stage"
UV_PROJECT_ENVIRONMENT="$work/venv" uv run pywrangler sync
rm -rf .venv-workers
npx --yes wrangler deploy "$@"
