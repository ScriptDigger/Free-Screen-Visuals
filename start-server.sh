#!/usr/bin/env sh
# Free-Screen-Visuals - local web server (fixes YouTube "Error 153")
cd "$(dirname "$0")"
PORT=8000
URL="http://localhost:$PORT/"
( sleep 1; command -v open >/dev/null && open "$URL" || command -v xdg-open >/dev/null && xdg-open "$URL" ) >/dev/null 2>&1 &
echo "Serving on $URL  (Ctrl+C to stop)"
if command -v python3 >/dev/null; then python3 -m http.server $PORT; else python -m http.server $PORT; fi
