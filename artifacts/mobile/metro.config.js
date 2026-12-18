const http = require('http');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const API_HOST = '127.0.0.1';
const API_PORT = Number(process.env.API_SERVER_PORT || 8080);

const existingEnhance = config.server?.enhanceMiddleware;

config.server = {
  ...config.server,
  enhanceMiddleware: (metroMiddleware, metroServer) => {
    const baseMiddleware = existingEnhance
      ? existingEnhance(metroMiddleware, metroServer)
      : metroMiddleware;

    return (req, res, next) => {
      if (req.url && req.url.startsWith('/api/')) {
        const proxyReq = http.request(
          {
            hostname: API_HOST,
            port: API_PORT,
            path: req.url,
            method: req.method,
            headers: {
              ...req.headers,
              host: `${API_HOST}:${API_PORT}`,
            },
          },
          (proxyRes) => {
            res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
            proxyRes.pipe(res, { end: true });
          },
        );

        proxyReq.on('error', (err) => {
          if (!res.headersSent) {
            res.writeHead(502, { 'Content-Type': 'application/json' });
          }
          res.end(JSON.stringify({ error: `API proxy error: ${err.message}` }));
        });

        req.pipe(proxyReq, { end: true });
        return;
      }

      return baseMiddleware(req, res, next);
    };
  },
};

module.exports = config;
