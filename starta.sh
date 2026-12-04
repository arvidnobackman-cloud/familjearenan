#!/bin/bash
# Startar Familjearenan på datorn: http://localhost:8094
cd "$(dirname "$0")"
xdg-open http://localhost:8094 >/dev/null 2>&1 &
python3 -m http.server 8094
