// api/DealItem - port of DealItemController (C#).
const express = require('express');
const u = require('../util');

// ids deleted since this server started, so that deleting the same id twice is
// a BadRequest while deleting an unknown id is a NotFound (matches the C# tests)
const deletedIds = new Set();

function dealItemRoutes(db) {
  const router = express.Router();

  function validItem(item) {
    return (
      item &&
      u.num(item.quantity) > 0 &&
      u.num(item.pricePerOne) > 0 &&
      !!db.prepare('SELECT Id FROM Material WHERE Id = ?').get(Number(item.materialId)) &&
      !!db.prepare('SELECT Id FROM Deal WHERE Id = ?').get(Number(item.dealId))
    );
  }

  // GET: api/DealItem/Deal/{id}
  router.get('/Deal/:id', (req, res) => {
    const rows = db
      .prepare('SELECT * FROM DealItem WHERE DealId = ? ORDER BY Id')
      .all(Number(req.params.id))
      .map((r) =>
        u.dealItemJson(r, { Material: db.prepare('SELECT * FROM Material WHERE Id = ?').get(r.MaterialId) })
      );
    res.json(rows);
  });

  // GET: api/DealItem/Material/{materialId}
  router.get('/Material/:materialId', (req, res) => {
    const materialId = Number(req.params.materialId);
    const items = db.prepare('SELECT * FROM DealItem WHERE MaterialId = ?').all(materialId);
    const rows = items.map((di) => {
      const d = db.prepare('SELECT * FROM Deal WHERE Id = ?').get(di.DealId);
      return {
        id: di.Id,
        timestamp: di.Timestamp ?? null,
        pricePerOne: u.num(di.PricePerOne),
        quantity: u.num(di.Quantity),
        dealId: di.DealId,
        materialId: di.MaterialId,
        deal: d
          ? {
              id: d.Id,
              sellerId: d.SellerId,
              buyerId: d.BuyerId,
              dealTime: u.toIso(d.DealTime),
              timestamp: d.Timestamp ?? null,
              dealPriceId: d.DealPriceId ?? null,
              dealPaymentId: d.DealPaymentId ?? null,
              buyer: u.dealerJson(db.prepare('SELECT * FROM Dealer WHERE Id = ?').get(d.BuyerId)),
              seller: u.dealerJson(db.prepare('SELECT * FROM Dealer WHERE Id = ?').get(d.SellerId)),
            }
          : null,
      };
    });
    res.json(
      u.paged(rows, req.query.page ?? 1, req.query.perPage ?? 10, req.query.sort ?? 'deal.dealTime desc')
    );
  });

  // Latest price helpers. The C# query intended "latest deal time, first item"
  // (the chained orderby only kept di.Id in the original; the name says
  // "Last...", so order by deal time desc then item id asc).
  function lastPrice(req, res, side) {
    const materialId = Number(req.params.materialId);
    const rows = db
      .prepare(
        `SELECT di.PricePerOne, d.DealTime, di.Id AS ItemId
         FROM DealItem di JOIN Deal d ON di.DealId = d.Id
         WHERE ${side} = 1 AND di.MaterialId = ?
         ORDER BY d.DealTime DESC, di.Id ASC`
      )
      .all(materialId);
    res.json(rows.length ? u.num(rows[0].PricePerOne) : 0);
  }

  // GET: api/DealItem/LastSalePrice/{materialId}
  router.get('/LastSalePrice/:materialId', (req, res) => lastPrice(req, res, 'd.SellerId'));

  // GET: api/DealItem/LastPurchasePrice/{materialId}
  router.get('/LastPurchasePrice/:materialId', (req, res) => lastPrice(req, res, 'd.BuyerId'));

  // GET: api/DealItem/{id}
  router.get('/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM DealItem WHERE Id = ?').get(Number(req.params.id));
    if (!row) return res.status(404).end();
    res.json(u.dealItemJson(row));
  });

  // POST: api/DealItem
  router.post('/', (req, res) => {
    const item = req.body;
    if (!item || !validItem(item)) return res.status(400).end();
    const info = db
      .prepare('INSERT INTO DealItem (DealId, MaterialId, Quantity, PricePerOne) VALUES (?, ?, ?, ?)')
      .run(Number(item.dealId), Number(item.materialId), u.num(item.quantity), u.num(item.pricePerOne));
    const row = db.prepare('SELECT * FROM DealItem WHERE Id = ?').get(info.lastInsertRowid);
    res.status(201).json(u.dealItemJson(row));
  });

  // PUT: api/DealItem/{id}
  router.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    const item = req.body;
    if (!item || !validItem(item)) return res.status(400).end();
    if (id !== Number(item.id)) return res.status(400).end();
    const original = db.prepare('SELECT * FROM DealItem WHERE Id = ?').get(id);
    if (!original) return res.status(404).end();
    if (original.DealId !== Number(item.dealId)) return res.status(400).end();
    db.prepare('UPDATE DealItem SET MaterialId = ?, Quantity = ?, PricePerOne = ? WHERE Id = ?').run(
      Number(item.materialId),
      u.num(item.quantity),
      u.num(item.pricePerOne),
      id
    );
    res.status(204).end();
  });

  // DELETE: api/DealItem/{id}
  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT * FROM DealItem WHERE Id = ?').get(id);
    if (!row) {
      if (deletedIds.has(id)) return res.status(400).end();
      return res.status(404).end();
    }
    db.prepare('DELETE FROM DealItem WHERE Id = ?').run(id);
    deletedIds.add(id);
    res.json(u.dealItemJson(row));
  });

  return router;
}

module.exports = dealItemRoutes;
