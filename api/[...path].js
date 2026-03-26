// Vercel Serverless Function — CORS Proxy for DNSE REST API
// Region: sin1 (Singapore) — set in vercel.json

const DNSE_BASE = 'https://openapi.dnse.com.vn';
const ALLOWED_ORIGINS = [
  'https://nhathuynh121293.github.io',
  'http://localhost',
  'http://127.0.0.1',
];
const ALLOWED_PATHS = ['/price/', '/instruments'];

function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.some(o => origin && origin.startsWith(o));
  return {
    'Access-Control-Allow-Origin': allowed ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Date, X-Date, X-Signature, x-api-key',
    'Access-Control-Max-Age': '86400',
  };
}

export default async function handler(req, res) {
  const origin = req.headers['origin'] || '';
  const cors = corsHeaders(origin);

  // Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, cors);
    return res.end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Extract path: /api/price/secdef/HPG → /price/secdef/HPG
  let path = req.url;
  if (path.startsWith('/api')) path = path.slice(4);

  // Root: health check
  if (!path || path === '/') {
    Object.entries(cors).forEach(([k, v]) => res.setHeader(k, v));
    return res.status(200).json({ status: 'ok', region: 'sin1', test: 'GET /api/test/HPG' });
  }

  // Debug endpoint
  if (path.startsWith('/test/')) {
    const sym = path.replace('/test/', '').split('?')[0];
    const testUrl = `${DNSE_BASE}/price/secdef/${sym}`;
    Object.entries(cors).forEach(([k, v]) => res.setHeader(k, v));
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const r = await fetch(testUrl, {
        headers: { 'x-api-key': 'test' },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      const t = await r.text();
      return res.status(200).json({
        debug: true, url: testUrl, status: r.status,
        size: t.length, preview: t.slice(0, 300),
      });
    } catch (e) {
      return res.status(200).json({ debug: true, url: testUrl, error: e.message });
    }
  }

  // Only allow safe paths
  if (!ALLOWED_PATHS.some(p => path.startsWith(p))) {
    Object.entries(cors).forEach(([k, v]) => res.setHeader(k, v));
    return res.status(403).json({ error: 'Path not allowed', path });
  }

  // Build target URL
  const targetUrl = DNSE_BASE + path;

  // Forward auth headers (X-Date from browser → Date for DNSE)
  const fwdHeaders = {};
  const xDate = req.headers['x-date'];
  const date = req.headers['date'];
  if (xDate) fwdHeaders['Date'] = xDate;
  else if (date) fwdHeaders['Date'] = date;

  const xSig = req.headers['x-signature'];
  if (xSig) fwdHeaders['X-Signature'] = xSig;

  const apiKey = req.headers['x-api-key'];
  if (apiKey) fwdHeaders['x-api-key'] = apiKey;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    const r = await fetch(targetUrl, {
      method: 'GET',
      headers: fwdHeaders,
      signal: ctrl.signal,
    });
    clearTimeout(timer);

    const body = await r.text();

    // Set CORS + content type
    Object.entries(cors).forEach(([k, v]) => res.setHeader(k, v));
    res.setHeader('Content-Type', r.headers.get('Content-Type') || 'application/json');

    return res.status(r.status).send(body);
  } catch (e) {
    Object.entries(cors).forEach(([k, v]) => res.setHeader(k, v));
    return res.status(502).json({
      error: e.message, targetUrl,
      hint: 'DNSE timeout or unreachable from Singapore',
    });
  }
}
