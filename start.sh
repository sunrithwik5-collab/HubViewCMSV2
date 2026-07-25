#!/usr/bin/env bash
# HubView Quick Start
# Opens 3 terminals automatically (macOS / Linux with gnome-terminal)

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "Starting HubView..."
echo ""
echo "Backend:  http://localhost:3000"
echo "Admin:    http://localhost:5173"
echo "Display:  http://localhost:5174"
echo ""

# Try to detect terminal and open 3 panes
if command -v gnome-terminal &>/dev/null; then
  gnome-terminal -- bash -c "cd '$ROOT/server' && npm install && npm start; exec bash"
  gnome-terminal -- bash -c "cd '$ROOT/admin' && npm install && npm run dev; exec bash"
  gnome-terminal -- bash -c "cd '$ROOT/display' && npm install && npm run dev; exec bash"
elif command -v osascript &>/dev/null; then
  # macOS
  osascript <<EOF
tell application "Terminal"
  do script "cd '$ROOT/server' && npm install && npm start"
  do script "cd '$ROOT/admin' && npm install && npm run dev"
  do script "cd '$ROOT/display' && npm install && npm run dev"
end tell
EOF
else
  echo "Please open 3 terminals and run:"
  echo "  Terminal 1:  cd server && npm install && npm start"
  echo "  Terminal 2:  cd admin  && npm install && npm run dev"
  echo "  Terminal 3:  cd display && npm install && npm run dev"
fi
