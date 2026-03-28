#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

cleanup() {
    echo ""
    echo "Shutting down services..."
    kill 0 2>/dev/null
    wait 2>/dev/null
}
trap cleanup EXIT INT TERM

echo "Starting BaanResumeGen development servers..."
echo ""

# Start backend
echo "[backend] Starting FastAPI on http://localhost:8000"
(
    cd "$ROOT_DIR/backend"
    source .venv/bin/activate
    uvicorn app.main:app --reload --port 8000
) &

# Start frontend
echo "[frontend] Starting Vite on http://localhost:5173"
(
    cd "$ROOT_DIR/frontend"
    npm run dev
) &

echo ""
echo "Both services starting. Press Ctrl+C to stop."
wait
