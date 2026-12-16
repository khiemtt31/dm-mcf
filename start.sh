#!/usr/bin/env bash
set -e

mkdir -p logs
: > .pids

for app in mfe-catalog mfe-cart host-shell; do
  echo "Building and starting $app..."
  (
    cd "$app"
    npm run build > "../logs/$app-build.log" 2>&1
    ./node_modules/.bin/vite preview > "../logs/$app.log" 2>&1 &
    echo "$app:$!" >> "../.pids"
  )
done

echo "✅ All apps running:"
echo "   Host Shell : http://localhost:3000"
echo "   Catalog MFE: http://localhost:3001"
echo "   Cart MFE   : http://localhost:3002"