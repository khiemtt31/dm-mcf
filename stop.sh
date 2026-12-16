#!/usr/bin/env bash

if [ ! -f .pids ]; then
  echo "No running apps found."
  exit 0
fi

TARGET="$1"
REMAINING=""

while IFS=: read -r app pid; do
  if [ -z "$TARGET" ] || [ "$app" = "$TARGET" ]; then
    if kill "$pid" 2>/dev/null; then
      echo "🛑 Stopped $app (PID $pid)"
    else
      echo "ℹ️  $app (PID $pid) was already stopped"
    fi
  else
    REMAINING+="$app:$pid"$'\n'
  fi
done < .pids

if [ -z "$TARGET" ]; then
  rm -f .pids
else
  printf "%s" "$REMAINING" > .pids
fi