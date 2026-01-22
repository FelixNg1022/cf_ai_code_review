#!/bin/bash

# Development startup script for AI Code Review Assistant

echo "🚀 Starting AI Code Review Assistant..."
echo ""

# Check if .env.local exists
if [ ! -f "frontend/.env.local" ]; then
  echo "📝 Creating frontend/.env.local..."
  echo "VITE_API_URL=http://localhost:8787" > frontend/.env.local
  echo "✅ Created frontend/.env.local"
else
  echo "✅ frontend/.env.local already exists"
fi

echo ""
echo "🔧 Starting development servers..."
echo "   - Worker: http://localhost:8787"
echo "   - Frontend: http://localhost:5173"
echo ""
echo "Press Ctrl+C to stop both servers"
echo ""

# Start both servers
npm run dev
