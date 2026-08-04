#!/bin/bash
echo "Starting local development server for ChainHope..."

# Try to kill any existing process running on port 8000
if lsof -t -i:8000 >/dev/null; then
  echo "Port 8000 is occupied. Stopping previous server..."
  kill -9 $(lsof -t -i:8000) 2>/dev/null
fi

# Start server in background
python3 -m http.server 8000 &
SERVER_PID=$!

# Wait 1 second for the server to spin up
sleep 1

# Open the site in the default browser based on OS
if [[ "$OSTYPE" == "darwin"* ]]; then
  open http://localhost:8000
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
  xdg-open http://localhost:8000
else
  start http://localhost:8000
fi

echo "------------------------------------------------"
echo "Server is successfully running at http://localhost:8000"
echo "Press [Ctrl + C] to stop the server."
echo "------------------------------------------------"

# Keep script running and wait for server
wait $SERVER_PID
