# Hyperzod Status Monitor (`hyp-uptime`)

Vercel-ready infrastructure status monitor streaming live domain checks via Server-Sent Events (SSE).

- **Frontend (`index.html`)**: Features Hyperzod logo, dark monospace UI, collapsible environment groups, and real-time SSE stream updates.
- **Backend (`api/check.js`)**: Vercel Serverless Function supporting response streaming (`supportsResponseStreaming: true`).
- **Local Server (`server.js`)**: Express server for local development (`node server.js` / `npm start`).

## Files
- `index.html`
- `api/check.js`
- `vercel.json`
- `server.js`
- `package.json`

## Vercel Deployment
```bash
npx vercel
```
Or import the project folder directly into the Vercel Dashboard.

## Local Run
```bash
npm start
# http://localhost:3000
```
