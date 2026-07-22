const express = require('express');
const axios = require('axios');
const path = require('path');

const app = express();
app.use(express.static('.'));

// Serve index.html on root path /
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// SSE stream — one event per domain check, renders live on the frontend
app.get('/api/check', async (req, res) => {
  let domains;
  try { domains = JSON.parse(req.query.domains); } catch { return res.status(400).end(); }
  if (!Array.isArray(domains)) return res.status(400).end();

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();

  let clientConnected = true;
  req.on('close', () => { clientConnected = false; });

  let done = 0;
  await Promise.allSettled(
    domains.map(async (domain, idx) => {
      const start = Date.now();
      try {
        const resp = await axios.get(`https://${domain}/`, {
          timeout: 10_000,
          validateStatus: () => true,
          headers: { 'User-Agent': 'hyperzod-status/1.0' },
        });
        if (clientConnected) {
          res.write(`data: ${JSON.stringify({
            idx,
            ok: resp.status < 500,
            status: resp.status,
            statusText: resp.statusText || 'OK',
            latency: Date.now() - start,
          })}\n\n`);
        }
      } catch (err) {
        let reason = 'UNKNOWN';
        if (err.code) reason = err.code;
        else if (err.response) reason = `HTTP_${err.response.status}`;
        else if (err.message?.includes('timeout')) reason = 'TIMEOUT';
        
        if (clientConnected) {
          res.write(`data: ${JSON.stringify({
            idx,
            ok: false,
            status: null,
            statusText: reason,
            latency: Date.now() - start,
          })}\n\n`);
        }
      }
      done++;
      if (clientConnected) {
        res.write(`data: ${JSON.stringify({ t: 'p', pct: Math.round((done / domains.length) * 100) })}\n\n`);
      }
    })
  );

  if (clientConnected) {
    res.write(`data: ${JSON.stringify({ t: 'done' })}\n\n`);
    res.end();
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`status backend on http://localhost:${PORT}`));
