const axios = require('axios');

module.exports = async function handler(req, res) {
  let domains;
  try {
    domains = typeof req.query.domains === 'string' ? JSON.parse(req.query.domains) : req.query.domains;
  } catch {
    return res.status(400).json({ error: 'Invalid domains parameter' });
  }
  if (!Array.isArray(domains)) return res.status(400).json({ error: 'Domains must be an array' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  let done = 0;
  await Promise.allSettled(
    domains.map(async (domain, idx) => {
      const start = Date.now();
      try {
        const resp = await axios.get(`https://${domain}/`, {
          timeout: 8_000,
          validateStatus: () => true,
          headers: { 'User-Agent': 'hyperzod-status/1.0' },
        });
        res.write(`data: ${JSON.stringify({
          idx,
          ok: resp.status < 500,
          status: resp.status,
          statusText: resp.statusText || 'OK',
          latency: Date.now() - start,
        })}\n\n`);
      } catch (err) {
        let reason = 'UNKNOWN';
        if (err.code) reason = err.code;
        else if (err.response) reason = `HTTP_${err.response.status}`;
        else if (err.message?.includes('timeout')) reason = 'TIMEOUT';

        res.write(`data: ${JSON.stringify({
          idx,
          ok: false,
          status: null,
          statusText: reason,
          latency: Date.now() - start,
        })}\n\n`);
      }
      done++;
      res.write(`data: ${JSON.stringify({ t: 'p', pct: Math.round((done / domains.length) * 100) })}\n\n`);
    })
  );

  res.write(`data: ${JSON.stringify({ t: 'done' })}\n\n`);
  res.end();
};
