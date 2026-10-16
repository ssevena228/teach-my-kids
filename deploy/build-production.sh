#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$project_root/backend"
npm ci
npm test
mkdir -p uploads/resumes uploads/featured uploads/logos

cd "$project_root/frontend"
npm ci
npm test
npm run lint
npm run build

cd "$project_root/backend"
npm prune --omit=dev

echo "Production build completed. Restart teach-my-kids.service after deploying the files."
