const express = require('express');
const axios = require('axios');
const path = require('path');

const app = express();

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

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

  let alive = true;
  req.on('close', () => { alive = false; });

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
        if (alive) res.write(`data: ${JSON.stringify({ idx, ok: resp.status < 500, status: resp.status, statusText: resp.statusText || 'OK', latency: Date.now() - start })}\n\n`);
      } catch (err) {
        const reason = err.code || (err.message?.includes('timeout') ? 'TIMEOUT' : 'UNKNOWN');
        if (alive) res.write(`data: ${JSON.stringify({ idx, ok: false, status: null, statusText: reason, latency: Date.now() - start })}\n\n`);
      }
      done++;
      if (alive) res.write(`data: ${JSON.stringify({ t: 'p', pct: Math.round(done / domains.length * 100) })}\n\n`);
    })
  );

  if (alive) { res.write(`data: ${JSON.stringify({ t: 'done' })}\n\n`); res.end(); }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`status on http://localhost:${PORT}`));
