#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$project_root/backend"
npm ci --omit=dev
mkdir -p uploads/resumes uploads/featured uploads/logos

cd "$project_root/frontend"
npm ci
npm run lint
npm run build

echo "Production build completed. Restart growing.service after deploying the files."
