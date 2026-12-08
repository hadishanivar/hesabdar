// api/Deal - port of DealController (C#).
const express = require('express');
const u = require('../util');

function dealRoutes(db) {
  const router = express.Router();

  function loadDeal(row) {
    return u.dealJson(row, {
      seller: row.SellerId ? db.prepare('SELECT * FROM Dealer WHERE Id = ?').get(row.SellerId) : null,
      buyer: row.BuyerId ? db.prepare('SELECT * FROM Dealer WHERE Id = ?').get(row.BuyerId) : null,
      dealPrice: row.DealPriceId ? db.prepare('SELECT * FROM Payment WHERE Id = ?').get(row.DealPriceId) : null,
      dealPayment: row.DealPaymentId ? db.prepare('SELECT * FROM Payment WHERE Id = ?').get(row.DealPaymentId) : null,
    });
  }

  function dealExists(id) {
    return !!db.prepare('SELECT Id FROM Deal WHERE Id = ?').get(id);
  }

  function dealerExists(id) {
    return !!db.prepare('SELECT Id FROM Dealer WHERE Id = ?').get(id);
  }

  // GET: api/Deal
  router.get('/', (req, res) => {
    const rows = db.prepare('SELECT * FROM Deal').all().map(loadDeal);
    res.json(u.paged(rows, req.query.page ?? 1, req.query.perPage ?? 10, req.query.sort ?? 'id desc'));
  });

  // GET: api/Deal/Dealer/Sales[/{id}]
  router.get(['/Dealer/Sales', '/Dealer/Sales/:id'], (req, res) => {
    const id = Number(req.params.id ?? 1);
    if (!dealerExists(id)) return res.status(400).end();
    const rows = db
      .prepare('SELECT * FROM Deal WHERE SellerId = ?')
      .all(id)
      .map(loadDeal);
    res.json(u.paged(rows, req.query.page ?? 1, req.query.perPage ?? 10, req.query.sort ?? 'id desc'));
  });

  // GET: api/Deal/Dealer/Purchases[/{id}]
  router.get(['/Dealer/Purchases', '/Dealer/Purchases/:id'], (req, res) => {
    const id = Number(req.params.id ?? 1);
    if (!dealerExists(id)) return res.status(400).end();
    const rows = db
      .prepare('SELECT * FROM Deal WHERE BuyerId = ?')
      .all(id)
      .map(loadDeal);
    res.json(u.paged(rows, req.query.page ?? 1, req.query.perPage ?? 10, req.query.sort ?? 'id desc'));
  });

  // GET: api/Deal/Dealer/{id}
  router.get('/Dealer/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!dealerExists(id)) return res.status(400).end();
    const rows = db
      .prepare('SELECT * FROM Deal WHERE BuyerId = ? OR SellerId = ?')
      .all(id, id)
      .map(loadDeal);
    res.json(u.paged(rows, req.query.page ?? 1, req.query.perPage ?? 10, req.query.sort ?? 'id desc'));
  });

  // GET: api/Deal/{id}
  router.get('/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM Deal WHERE Id = ?').get(Number(req.params.id));
    if (!row) return res.status(404).end();
    const items = db
      .prepare('SELECT * FROM DealItem WHERE DealId = ?')
      .all(row.Id)
      .map((i) => u.dealItemJson(i, { Material: db.prepare('SELECT * FROM Material WHERE Id = ?').get(i.MaterialId) }));
    const deal = loadDeal(row);
    deal.items = items;
    res.json(deal);
  });

  // Shared insert path (C# private PostDeal).
  function insertDeal(req, res, decorate) {
    const deal = req.body || {};
    if (!deal.dealPrice || !deal.dealPayment) return res.status(400).end();

    decorate(deal);

    if (!deal.dealTime) deal.dealTime = new Date().toISOString();
    if (u.paymentMethodValue(deal.dealPayment.method) === 0 && !deal.dealPayment.paid) {
      deal.dealPayment.amount = 0;
    }
    deal.dealPrice.payDate = deal.dealTime;
    deal.dealPrice.method = 'DealPrice';
    deal.dealPrice.paid = true;
    if (!deal.dealPayment.payDate) deal.dealPayment.payDate = new Date().toISOString();

    const insertPayment = db.prepare(
      'INSERT INTO Payment (Amount, PayerId, PayeeId, Method, PayDate, Paid) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const priceInfo = insertPayment.run(
      u.num(deal.dealPrice.amount),
      Number(deal.dealPrice.payerId),
      Number(deal.dealPrice.payeeId),
      u.paymentMethodValue(deal.dealPrice.method),
      deal.dealPrice.payDate,
      deal.dealPrice.paid ? 1 : 0
    );
    const paymentInfo = insertPayment.run(
      u.num(deal.dealPayment.amount),
      Number(deal.dealPayment.payerId),
      Number(deal.dealPayment.payeeId),
      u.paymentMethodValue(deal.dealPayment.method),
      deal.dealPayment.payDate,
      deal.dealPayment.paid ? 1 : 0
    );

    const dealInfo = db
      .prepare('INSERT INTO Deal (DealTime, SellerId, BuyerId, DealPriceId, DealPaymentId) VALUES (?, ?, ?, ?, ?)')
      .run(
        deal.dealTime,
        Number(deal.sellerId),
        Number(deal.buyerId),
        priceInfo.lastInsertRowid,
        paymentInfo.lastInsertRowid
      );
    const dealId = dealInfo.lastInsertRowid;

    const insertItem = db.prepare(
      'INSERT INTO DealItem (DealId, MaterialId, Quantity, PricePerOne) VALUES (?, ?, ?, ?)'
    );
    for (const item of deal.items || []) {
      insertItem.run(dealId, Number(item.materialId), u.num(item.quantity), u.num(item.pricePerOne));
    }

    const row = db.prepare('SELECT * FROM Deal WHERE Id = ?').get(dealId);
    const result = loadDeal(row);
    result.items = (deal.items || []).map((i) => ({
      id: null,
      timestamp: null,
      dealId,
      materialId: Number(i.materialId),
      quantity: u.num(i.quantity),
      pricePerOne: u.num(i.pricePerOne),
    }));
    res.status(201).json(result);
  }

  // POST: api/Deal/Sale
  router.post('/Sale', (req, res) =>
    insertDeal(req, res, (deal) => {
      deal.sellerId = 1;
      deal.dealPrice.payeeId = deal.buyerId;
      deal.dealPrice.payerId = 1;
      deal.dealPayment.payeeId = 1;
      deal.dealPayment.payerId = deal.buyerId;
    })
  );

  // POST: api/Deal/Purchase
  router.post('/Purchase', (req, res) =>
    insertDeal(req, res, (deal) => {
      deal.buyerId = 1;
      deal.dealPrice.payeeId = 1;
      deal.dealPrice.payerId = deal.sellerId;
      deal.dealPayment.payeeId = deal.sellerId;
      deal.dealPayment.payerId = 1;
    })
  );

  // PUT: api/Deal/{id}
  router.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    const deal = req.body;
    if (!deal || id !== Number(deal.id)) return res.status(400).end();
    if (!dealExists(id)) return res.status(404).end();
    if (!deal.dealPrice || !deal.dealPayment) return res.status(400).end();

    db.prepare('UPDATE Deal SET DealTime = ?, SellerId = ?, BuyerId = ? WHERE Id = ?').run(
      deal.dealTime ?? new Date().toISOString(),
      Number(deal.sellerId),
      Number(deal.buyerId),
      id
    );

    if (u.paymentMethodValue(deal.dealPayment.method) === 0 && !deal.dealPayment.paid) {
      deal.dealPayment.amount = 0;
    }
    deal.dealPayment.payerId = deal.buyerId;
    deal.dealPayment.payeeId = deal.sellerId;
    deal.dealPrice.payerId = deal.sellerId;
    deal.dealPrice.payeeId = deal.buyerId;
    deal.dealPrice.payDate = deal.dealTime;

    const updatePayment = db.prepare(
      'UPDATE Payment SET Amount = ?, PayerId = ?, PayeeId = ?, Method = ?, PayDate = ?, Paid = ? WHERE Id = ?'
    );
    updatePayment.run(
      u.num(deal.dealPayment.amount),
      Number(deal.dealPayment.payerId),
      Number(deal.dealPayment.payeeId),
      u.paymentMethodValue(deal.dealPayment.method),
      deal.dealPayment.payDate ?? new Date().toISOString(),
      deal.dealPayment.paid ? 1 : 0,
      Number(deal.dealPayment.id)
    );
    updatePayment.run(
      u.num(deal.dealPrice.amount),
      Number(deal.dealPrice.payerId),
      Number(deal.dealPrice.payeeId),
      u.paymentMethodValue(deal.dealPrice.method),
      deal.dealPrice.payDate,
      deal.dealPrice.paid ? 1 : 0,
      Number(deal.dealPrice.id)
    );

    // sync items: delete removed, update kept, insert new (id 0 / missing id)
    const newItems = deal.items || [];
    const keepIds = newItems.map((i) => Number(i.id)).filter((x) => x > 0);
    for (const row of db.prepare('SELECT * FROM DealItem WHERE DealId = ?').all(id)) {
      if (!keepIds.includes(row.Id)) db.prepare('DELETE FROM DealItem WHERE Id = ?').run(row.Id);
    }
    for (const item of newItems) {
      const itemId = Number(item.id);
      if (itemId > 0) {
        db.prepare('UPDATE DealItem SET MaterialId = ?, Quantity = ?, PricePerOne = ? WHERE Id = ?').run(
          Number(item.materialId),
          u.num(item.quantity),
          u.num(item.pricePerOne),
          itemId
        );
      } else {
        db.prepare('INSERT INTO DealItem (DealId, MaterialId, Quantity, PricePerOne) VALUES (?, ?, ?, ?)').run(
          id,
          Number(item.materialId),
          u.num(item.quantity),
          u.num(item.pricePerOne)
        );
      }
    }

    res.status(204).end();
  });

  // DELETE: api/Deal/{id}
  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT * FROM Deal WHERE Id = ?').get(id);
    if (!row) return res.status(404).end();
    try {
      // deal items reference the deal (Restrict FK, like the C# backend)
      db.prepare('DELETE FROM Deal WHERE Id = ?').run(id);
    } catch {
      return res.status(500).end();
    }
    res.json(u.dealJson(row));
  });

  return router;
}

module.exports = dealRoutes;
