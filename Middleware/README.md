# Document Q&A Node.js Application Middleware

This project implements the application state and API routing for a Document Q&A Chatbot, cleanly separating concerns from the underlying Python AI service.

## Prerequisites
- Node.js (v18+)
- PostgreSQL database running

## Setup

1. Copy `.env.example` to `.env` and fill in your details:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Initialize the database schema:
   ```bash
   npx prisma migrate dev --name init
   ```
4. Start the server:
   ```bash
   npm run dev
   ```

## Environment Variables

- `PORT`: The port for the server to listen on (e.g. 3000)
- `DATABASE_URL`: Your PostgreSQL connection string.
- `DOCUMENT_STORE_URL`: The URL/Path for the document store (e.g., local disk path).
- `AI_SERVICE_URL`: The URL for the Python AI service.
- `AI_SERVICE_TIMEOUT_MS`: Timeout for the AI Service connection (e.g. 30000).
- `JWT_SECRET`: Secret for signing JWTs.
- `LOG_LEVEL`: Pino log level (`info`, `debug`, etc).
- `CORS_ORIGIN`: CORS origin allowed.
- `RATE_LIMIT_WINDOW_MS`: Rate limiting window.
- `RATE_LIMIT_MAX_REQUESTS`: Rate limiting maximum requests per window.

## Testing

A test script `test-e2e.ts` is provided to demonstrate:
1. End-to-end success flow (Login -> Upload -> Conversate -> Ask Question -> Stream Answer -> Persist).
2. Explicit test asserting that querying a document you don't own returns a 403 Forbidden before AI service is ever contacted.
