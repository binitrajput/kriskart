#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
rm -f kriskart-api.zip
zip -q kriskart-api.zip handler.py store.py matching.py catalog.py bundles.py
echo "Built backend/kriskart-api.zip ($(du -h kriskart-api.zip | cut -f1))"
