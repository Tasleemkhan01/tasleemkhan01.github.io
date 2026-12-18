#!/usr/bin/env bash
# Download the open airline route dataset used by build_dataset.py
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p data/raw
curl -L -o data/raw/airline_routes.json \
  https://raw.githubusercontent.com/Jonty/airline-route-data/main/airline_routes.json
echo "Saved data/raw/airline_routes.json"
