#!/bin/sh
set -eu
cd "$(dirname "$0")"
if curl -sf -o /dev/null --max-time 2 http://127.0.0.1:8080/; then
  exit 0
fi
# The standard development entry opens the full campaign. Hold the lock through
# cold starts, when the server may still be compiling during a second probe.
setsid nohup flock -n /tmp/starstep-preview-8080.lock npm run dev </dev/null >>/tmp/app-startup.log 2>&1 &
