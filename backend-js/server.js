// Hesabdar REST API - Node.js port of the C# backend.
// Serves the API on /api/* and the built frontend (frontend/dist) from the
// same address. Database: SQLite file Hesabdar.db next to this script
// (created + seeded automatically on first run).
const express = require('express');
const path = require('path');
const fs = require('fs');
const dbModule = require('./db');

function createApp(dbFile) {
  const db = dbModule.init(dbFile || path.join(__dirname, 'Hesabdar.db'));
  const app = express();

  app.use(express.json({ limit: '20mb' }));
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');
    if (req.method === 'OPTIONS') return res.sendStatus(200);
    next();
  });

  app.use('/api/Dealer', require('./routes/dealer')(db));
  app.use('/api/DealItem', require('./routes/dealItem')(db));
  app.use('/api/Deal', require('./routes/deal')(db));
  app.use('/api/Material', require('./routes/material')(db));
  app.use('/api/Payment', require('./routes/payment')(db));
  app.use('/api/Statistics', require('./routes/statistics')(db));

  // Serve the built frontend (frontend/dist) when it exists, so the whole app
  // is available from one address.
  const distCandidates = [
    path.join(__dirname, '..', 'frontend', 'dist'),
    path.join(__dirname, 'dist'),
    path.join(process.cwd(), 'frontend', 'dist'),
  ];
  const dist = distCandidates.map((p) => path.resolve(p)).find((p) => fs.existsSync(p));
  if (dist) {
    // SPA fallback: GETs without a file extension (outside /api) get index.html
    app.use((req, res, next) => {
      if (
        req.method === 'GET' &&
        !req.path.startsWith('/api') &&
        !path.extname(req.path)
      ) {
        req.url = '/index.html';
      }
      next();
    });
    app.use(express.static(dist));
    console.log(`hesabdar: serving frontend from ${dist}`);
  } else {
    console.log('hesabdar: frontend/dist not found - run "npm run build" in frontend/ to serve the UI');
  }

  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 5000);
  const host = process.env.HOST || '0.0.0.0';
  createApp(process.env.HESABDAR_DB).listen(port, host, () => {
    console.log(`hesabdar: listening on http://${host}:${port}`);
  });
}

module.exports = { createApp };
