#!/usr/bin/env bash
# The repo's checks. Exit 0 only when the branch is fit to review.
#
# The gate runs this script from the main checkout with the job's worktree as
# the working directory. Keep it fast, deterministic and non-interactive: no
# watch modes, no prompts, nothing that rewrites files.
#
# Not included on purpose:
#   - full `npm run lint` and `tsc`: the base branch already has errors, so they
#     could never pass. Lint runs on changed files only instead.
#   - Playwright (`npm test`): needs a dev server and live Supabase credentials.
set -euo pipefail

# A fresh worktree has no node_modules.
[ -d node_modules ] || npm ci --prefer-offline --no-audit --no-fund

# Lint the TS/TSX files this branch changed.
base=origin/main
files=$(git diff --name-only --diff-filter=d "$base"...HEAD -- '*.ts' '*.tsx' || true)
if [ -n "$files" ]; then
  echo "$files" | xargs npx eslint --no-warn-ignored --max-warnings=-1
fi

npm run build
