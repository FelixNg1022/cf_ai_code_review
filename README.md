# AI Code Review Assistant

An AI-powered code review application built on Cloudflare Workers, featuring real-time code analysis, detailed feedback, and conversation history.

## 📖 Table of Contents

- [Features](#-features)
- [Requirements](#-requirements)
- [Setup Instructions](#️-setup-instructions)
- [Project Structure](#-project-structure)
- [Usage](#-usage)
- [Components](#-components)
- [Testing](#-testing)
- [API Endpoints](#-api-endpoints)
- [Troubleshooting](#-troubleshooting)
- [Architecture & Improvements](#️-architecture--improvements)
- [Technologies Used](#-technologies-used)
- [Documentation](#-documentation)

## 🚀 Features

- **AI-Powered Code Review**: Uses Llama 3.3 70B (via Cloudflare Workers AI) to analyze code across multiple dimensions
- **Comprehensive Feedback**: Reviews security, performance, code quality, best practices, and potential bugs
- **Multi-Language Support**: Supports 12 programming languages (JavaScript, TypeScript, Python, Java, Go, Rust, C++, C, PHP, Ruby, Swift, Kotlin)
- **Conversation Memory**: Maintains review history and allows follow-up questions using Durable Objects
- **Export Functionality**: Export reviews as Markdown or JSON
- **Search & Filter**: Search review history by code, language, summary, or score
- **Caching**: In-memory caching for instant repeated reviews
- **Modern UI**: Built with React, Tailwind CSS, and shadcn/ui components with React Bits-inspired animations
- **Real-time Analysis**: Fast, responsive code review with detailed categorization
- **Enhanced Animations**: Scroll-triggered reveals, floating effects, skeleton loaders, and smooth micro-interactions

## 📋 Requirements

- Node.js 18+ and npm
- Cloudflare account with Workers AI enabled
- Wrangler CLI installed globally or locally

## 🛠️ Setup Instructions

### 1. Install Dependencies

From the project root:

```bash
npm install
cd frontend && npm install
```

### 2. Cloudflare Configuration

1. **Login to Cloudflare**:
   ```bash
   npx wrangler login
   ```

2. **Update `wrangler.toml`**:
   - Ensure your Cloudflare account ID is set (optional, can be auto-detected)
   - The Durable Objects binding is already configured

3. **Deploy Durable Objects** (first time only):
   ```bash
   npx wrangler deploy
   ```

### 3. Environment Variables

Create a `.dev.vars` file in the root directory (for local development):

```env
# Optional: Add any environment variables here
ENVIRONMENT=development
```

### 4. Run Locally

#### Option A: Run Frontend and Worker Separately

**Terminal 1 - Frontend:**
```bash
cd frontend
npm run dev
```
Frontend will run on `http://localhost:5173`

**Terminal 2 - Worker:**
```bash
npx wrangler dev
```
Worker will run on `http://localhost:8787`

**Update Frontend API URL:**
Create `frontend/.env.local`:
```env
VITE_API_URL=http://localhost:8787
```

#### Option B: Run Both Together (from root)

```bash
npm run dev
```

This uses `concurrently` to run both frontend and worker.

### 5. Build for Production

```bash
# Build frontend
cd frontend && npm run build

# Deploy worker
npx wrangler deploy
```

### 6. Deploy to Cloudflare Pages

1. **Build the frontend**:
   ```bash
   cd frontend && npm run build
   ```

2. **Deploy via Wrangler** (or use Cloudflare Pages dashboard):
   ```bash
   npx wrangler pages deploy frontend/dist
   ```

3. **Update API URL**: Set `VITE_API_URL` in Cloudflare Pages environment variables to your worker URL.

## 📁 Project Structure

```
cf_ai_code_review/
├── frontend/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/      # React components
│   │   │   ├── ui/          # shadcn/ui components
│   │   │   ├── CodeInput.tsx
│   │   │   ├── ReviewDisplay.tsx
│   │   │   ├── ConversationHistory.tsx
│   │   │   ├── FollowUpInput.tsx
│   │   │   ├── ScoreCounter.tsx
│   │   │   ├── SkeletonLoader.tsx
│   │   │   ├── BackgroundGrid.tsx
│   │   │   └── TextReveal.tsx
│   │   ├── hooks/           # Custom React hooks
│   │   │   └── useScrollReveal.ts
│   │   ├── lib/             # Utilities
│   │   │   ├── api.ts       # API client
│   │   │   ├── cache.ts     # Review caching
│   │   │   └── export.ts    # Export functionality
│   │   ├── types/           # TypeScript types
│   │   ├── App.tsx          # Main app component
│   │   └── main.tsx         # Entry point
│   └── package.json
├── src/
│   └── worker/              # Cloudflare Worker
│       ├── index.ts         # Main entry point
│       ├── routes.ts         # API route handlers
│       ├── llm.ts           # LLM integration
│       ├── durable-object.ts # Durable Object class
│       ├── config.ts        # Configuration management
│       ├── errors.ts        # Custom error classes
│       ├── validation.ts    # Input validation
│       ├── cors.ts          # CORS handling
│       └── types.ts         # TypeScript types
├── wrangler.toml            # Cloudflare configuration
├── package.json
├── README.md                # This file
└── PROMPTS.md               # AI prompts documentation
```

## 🎯 Usage

### Quick Start

1. **Start the application**:
   ```bash
   npm run dev
   ```

2. **Open the frontend** in your browser: `http://localhost:5173`

3. **Try out the components**:

   **LLM (Workers AI)**:
   - Submit code for review to see Llama 3.3 70B analyze your code
   - Try the test code below to see security vulnerability detection

   **User Input (Pages/Frontend)**:
   - Paste code in the text area
   - Select programming language
   - Click "Review Code" to submit

   **Memory/State (Durable Objects)**:
   - All reviews are automatically saved
   - View review history in the sidebar
   - Click any review to view it again
   - Follow-up questions maintain conversation context

   **Workflow/Coordination (Workers + Durable Objects)**:
   - Worker coordinates between AI, storage, and frontend
   - Durable Objects manage session state and review history
   - Request timeouts and error handling ensure reliability

### Example: Submit Code for Review

1. **Paste this test code**:
   ```javascript
   function login(username, password) {
     const query = `SELECT * FROM users WHERE username='${username}' AND password='${password}'`;
     return db.query(query);
   }
   ```

2. **Select "Javascript"** from the language dropdown

3. **Click "Review Code"**

4. **View results**:
   - Review score (1-10)
   - Categorized feedback (Security, Performance, Quality, Best Practices, Bugs)
   - Detailed suggestions with code examples

5. **Try follow-up questions**:
   - Scroll to "Ask a Follow-up Question"
   - Ask: "Can you explain the SQL injection vulnerability?"
   - Get detailed explanations

6. **Explore features**:
   - Export reviews (MD or JSON buttons)
   - Search review history
   - Submit same code twice to see caching in action

## 🔧 Components

### Frontend Components

- **CodeInput**: Code input area with language selection
- **ReviewDisplay**: Displays review results in categorized tabs
- **ConversationHistory**: Sidebar showing all past reviews
- **FollowUpInput**: Input for asking follow-up questions

### Backend Components

- **Worker (index.ts)**: Main API gateway
- **Routes**: Handles `/api/review`, `/api/session/:id`, `/api/session/:id/followup`
- **LLM Integration**: Interfaces with Llama 3.3 via Workers AI
- **Durable Objects**: Manages session state and review history

## 🧪 Testing

### Quick Test

Try this sample JavaScript code:

```javascript
function login(username, password) {
  const query = `SELECT * FROM users WHERE username='${username}' AND password='${password}'`;
  return db.query(query);
}
```

The AI should identify:
- SQL injection vulnerability (Security)
- Missing input validation (Best Practices)
- Plain text password storage (Security)

### Comprehensive Testing

Test the following features:
- Export functionality (Markdown and JSON)
- Follow-up questions
- Search/filter in review history
- Caching (submit same code twice)
- Multiple programming languages

## 📝 API Endpoints

### POST `/api/review`
Submit code for review.

**Request:**
```json
{
  "code": "function test() { return true; }",
  "language": "javascript",
  "sessionId": "optional-session-id"
}
```

**Response:**
```json
{
  "review": {
    "score": 8,
    "summary": "...",
    "categories": { ... }
  },
  "sessionId": "uuid"
}
```

### GET `/api/session/:sessionId`
Get review history for a session.

**Response:**
```json
{
  "reviews": [...]
}
```

### POST `/api/session/:sessionId/followup`
Ask a follow-up question.

**Request:**
```json
{
  "question": "Can you explain the security issue?",
  "reviewId": "review-uuid"
}
```

**Response:**
```json
{
  "answer": "..."
}
```

## 🚨 Troubleshooting

### Worker not starting
- Ensure you're logged in: `npx wrangler login`
- Check `wrangler.toml` configuration
- Verify Workers AI is enabled in your Cloudflare account

### Frontend can't connect to API
- Check `VITE_API_URL` in `frontend/.env.local`
- Ensure worker is running on the correct port
- Check CORS headers in worker responses

### LLM errors
- Verify Workers AI is enabled in your Cloudflare account
- Check API rate limits
- Review worker logs: `npx wrangler tail`

### Durable Objects errors
- Ensure Durable Objects are deployed: `npx wrangler deploy`
- Check binding name matches in `wrangler.toml`

## 🏗️ Architecture & Improvements

### Key Improvements Implemented

- **Security**: Configurable CORS, input validation, request timeouts
- **Type Safety**: Full TypeScript with proper interfaces (no `any` types)
- **Error Handling**: Custom error classes with user-friendly messages
- **Performance**: In-memory caching, optimized data storage, request timeouts
- **User Experience**: Export functionality, search/filter, better error messages
- **Configuration**: Environment-aware configuration management

### Architecture

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **UI Enhancements**: React Bits-inspired animations (scroll reveals, skeleton loaders, background effects)
- **Backend**: Cloudflare Workers + Durable Objects
- **AI**: Llama 3.3 70B via Cloudflare Workers AI (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`)
- **Storage**: Durable Objects for session persistence (30-day TTL, max 50 reviews per session)
- **Caching**: In-memory cache (1-hour TTL, max 50 entries)

## 📚 Documentation

- **README.md** - Complete project documentation with setup and running instructions
- **PROMPTS.md** - All AI prompts used in the application (required for assessment submission)

## ✅ Assessment Requirements Checklist

This project meets all Cloudflare AI assignment requirements:

- ✅ **LLM**: Uses Llama 3.3 70B via Cloudflare Workers AI
- ✅ **Workflow/Coordination**: Cloudflare Workers + Durable Objects for state management
- ✅ **User Input**: React frontend (Cloudflare Pages compatible) with code input interface
- ✅ **Memory/State**: Durable Objects for session persistence and review history
- ✅ **Repository Name**: Prefixed with `cf_ai_` (`cf_ai_code_review`)
- ✅ **README.md**: Includes project documentation and clear running instructions
- ✅ **PROMPTS.md**: Documents all AI prompts used in the application

## 📚 Additional Resources

- [Cloudflare Workers Documentation](https://developers.cloudflare.com/workers/)
- [Workers AI Documentation](https://developers.cloudflare.com/workers-ai/)
- [Durable Objects Documentation](https://developers.cloudflare.com/durable-objects/)
- [shadcn/ui Documentation](https://ui.shadcn.com/)

## 📄 License

MIT License

## 🙏 Acknowledgments

- Built with [Cloudflare Workers](https://workers.cloudflare.com/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- AI powered by [Llama 3.3](https://ai.meta.com/llama/) via Cloudflare Workers AI
