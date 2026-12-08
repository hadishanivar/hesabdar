// api/Dealer - port of DealerController (C#).
const express = require('express');
const u = require('../util');

function dealerRoutes(db) {
  const router = express.Router();

  // Balance = (paid, dealer->me) - (paid, me->dealer); SQLite cannot aggregate
  // decimals in SQL, so the C# backend also aggregates in memory.
  function applyBalances(dealers) {
    const payments = db
      .prepare('SELECT PayerId, PayeeId, Amount FROM Payment WHERE Paid = 1 AND (PayeeId = 1 OR PayerId = 1)')
      .all();
    return dealers.map((row) => {
      let received = 0;
      let paid = 0;
      for (const p of payments) {
        if (p.PayeeId === 1 && p.PayerId === row.Id) received += u.num(p.Amount);
        if (p.PayerId === 1 && p.PayeeId === row.Id) paid += u.num(p.Amount);
      }
      return u.dealerJson(row, received - paid);
    });
  }

  // GET: api/Dealer
  router.get('/', (req, res) => {
    const rows = db.prepare('SELECT * FROM Dealer WHERE Id != 1').all();
    const dealers = applyBalances(rows);
    res.json(u.paged(dealers, req.query.page ?? 1, req.query.perPage ?? 10, req.query.sort ?? 'id desc'));
  });

  // GET: api/Dealer/Suggest[/{text}]
  router.get(['/Suggest', '/Suggest/:text'], (req, res) => {
    const text = String(req.params.text ?? '').toLowerCase();
    const results = [];
    for (const row of db.prepare('SELECT * FROM Dealer').all()) {
      if (row.Id !== 1 && String(row.Name ?? '').toLowerCase().includes(text)) {
        results.push(u.dealerJson(row));
        if (results.length >= 10) break;
      }
    }
    res.json(results);
  });

  // GET: api/Dealer/Main
  router.get('/Main', (req, res) => {
    req.params.id = '1';
    return getDealer(req, res);
  });

  // GET: api/Dealer/{id}
  router.get('/:id', (req, res) => getDealer(req, res));

  function getDealer(req, res) {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT * FROM Dealer WHERE Id = ?').get(id);
    if (!row) return res.status(404).end();
    res.json(applyBalances([row])[0]);
  }

  // PUT: api/Dealer/Main
  router.put('/Main', (req, res) => {
    req.params.id = '1';
    return putDealer(req, res);
  });

  // PUT: api/Dealer/{id}
  router.put('/:id', (req, res) => putDealer(req, res));

  function putDealer(req, res) {
    const id = Number(req.params.id);
    const dealer = req.body;
    if (!dealer || id !== Number(dealer.id)) return res.status(400).end();
    const existing = db.prepare('SELECT Id FROM Dealer WHERE Id = ?').get(id);
    if (!existing) return res.status(404).end();
    db.prepare('UPDATE Dealer SET Name = ?, Address = ?, PhoneNumber = ? WHERE Id = ?').run(
      dealer.name ?? null,
      dealer.address ?? null,
      dealer.phoneNumber ?? null,
      id
    );
    return res.status(204).end();
  }

  // POST: api/Dealer
  router.post('/', (req, res) => {
    const dealer = req.body || {};
    const info = db
      .prepare('INSERT INTO Dealer (Name, Address, PhoneNumber) VALUES (?, ?, ?)')
      .run(dealer.name ?? null, dealer.address ?? null, dealer.phoneNumber ?? null);
    const row = db.prepare('SELECT * FROM Dealer WHERE Id = ?').get(info.lastInsertRowid);
    res.status(201).json(u.dealerJson(row, 0));
  });

  // DELETE: api/Dealer/{id} - the self/system dealer (id 1) is not deletable
  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (id === 1) return res.status(404).end();
    const row = db.prepare('SELECT * FROM Dealer WHERE Id = ?').get(id);
    if (!row) return res.status(404).end();
    try {
      db.prepare('DELETE FROM Dealer WHERE Id = ?').run(id);
    } catch {
      // referenced by payments/deals (Restrict FK, like the C# backend)
      return res.status(400).end();
    }
    res.json(u.dealerJson(row));
  });

  return router;
}

module.exports = dealerRoutes;
