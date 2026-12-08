// api/Material - port of MaterialController (C#).
const express = require('express');
const u = require('../util');

function materialRoutes(db) {
  const router = express.Router();

  // GET: api/Material/Suggest[/{text}]
  router.get(['/Suggest', '/Suggest/:text'], (req, res) => {
    const text = String(req.params.text ?? '').toLowerCase();
    const rows = db.prepare('SELECT * FROM Material').all();
    const results = rows
      .filter((m) => String(m.Name ?? '').toLowerCase().includes(text) || m.Barcode === text)
      .slice(0, 10)
      .map(u.materialJson);
    res.json(results);
  });

  // GET: api/Material/{id}
  router.get('/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM Material WHERE Id = ?').get(Number(req.params.id));
    if (!row) return res.status(404).end();
    res.json(u.materialJson(row));
  });

  // PUT: api/Material/{id}
  router.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    const material = req.body;
    if (!material || id !== Number(material.id)) return res.status(400).end();
    if (!db.prepare('SELECT Id FROM Material WHERE Id = ?').get(id)) return res.status(404).end();
    db.prepare('UPDATE Material SET Name = ?, Barcode = ? WHERE Id = ?').run(
      material.name ?? null,
      material.barcode ?? null,
      id
    );
    res.status(204).end();
  });

  // POST: api/Material
  router.post('/', (req, res) => {
    const material = req.body || {};
    const info = db
      .prepare('INSERT INTO Material (Name, Barcode) VALUES (?, ?)')
      .run(material.name ?? null, material.barcode ?? null);
    const row = db.prepare('SELECT * FROM Material WHERE Id = ?').get(info.lastInsertRowid);
    res.status(201).json(u.materialJson(row));
  });

  // DELETE: api/Material/{id}
  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT * FROM Material WHERE Id = ?').get(id);
    if (!row) return res.status(404).end();
    try {
      db.prepare('DELETE FROM Material WHERE Id = ?').run(id);
    } catch {
      return res.status(400).end();
    }
    res.json(u.materialJson(row));
  });

  return router;
}

module.exports = materialRoutes;
