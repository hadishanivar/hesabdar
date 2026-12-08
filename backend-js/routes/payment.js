// api/Payment - port of PaymentController (C#).
const express = require('express');
const u = require('../util');

function paymentRoutes(db) {
  const router = express.Router();

  // PaymentModel: payment + payer/payee dealers + the linked deal, if any
  // (payment of a deal price or of a deal payment).
  function paymentModel(row) {
    const base = u.paymentJson(row);
    const dealWithPrice = db.prepare('SELECT * FROM Deal WHERE DealPriceId = ?').get(row.Id) || null;
    const dealWithPayment = db.prepare('SELECT * FROM Deal WHERE DealPaymentId = ?').get(row.Id) || null;
    const linkedDeal = dealWithPrice || dealWithPayment;
    return {
      ...base,
      payee: u.dealerJson(db.prepare('SELECT * FROM Dealer WHERE Id = ?').get(row.PayeeId)),
      payer: u.dealerJson(db.prepare('SELECT * FROM Dealer WHERE Id = ?').get(row.PayerId)),
      isDealPrice: !!dealWithPrice,
      isDealPayment: !!dealWithPayment,
      deal: linkedDeal ? u.dealJson(linkedDeal) : null,
    };
  }

  function allModels() {
    return db.prepare('SELECT * FROM Payment').all().map(paymentModel);
  }

  // GET: api/Payment  +  /Dealer/{id}  +  /Dealer/{id}/SecondParty/{secondPartyId}  +  /SecondParty/{secondPartyId}
  router.get(
    ['/', '/Dealer/:id', '/Dealer/:id/SecondParty/:secondPartyId', '/SecondParty/:secondPartyId'],
    (req, res) => {
      const id = Number(req.params.id ?? 1);
      const secondPartyId = req.params.secondPartyId !== undefined ? Number(req.params.secondPartyId) : null;
      let rows = allModels().filter((p) => p.payeeId === id || p.payerId === id);
      if (secondPartyId !== null) {
        rows = rows.filter((p) => p.payeeId === secondPartyId || p.payerId === secondPartyId);
      }
      res.json(u.paged(rows, req.query.page ?? 1, req.query.perPage ?? 10, req.query.sort ?? 'payDate asc'));
    }
  );

  // GET: api/Payment/Dealer/Incomes/{id} - fixed ordering by payDate (like C#)
  router.get('/Dealer/Incomes/:id', (req, res) => {
    const id = Number(req.params.id);
    const rows = u.sortRows(allModels().filter((p) => p.payeeId === id), 'payDate asc');
    res.json(u.paged(rows, req.query.page ?? 1, req.query.perPage ?? 10, ''));
  });

  // GET: api/Payment/Dealer/Expenses/{id}
  router.get('/Dealer/Expenses/:id', (req, res) => {
    const id = Number(req.params.id);
    const rows = u.sortRows(allModels().filter((p) => p.payerId === id), 'payDate asc');
    res.json(u.paged(rows, req.query.page ?? 1, req.query.perPage ?? 10, ''));
  });

  // GET: api/Payment/Deal/Price/{id}
  router.get('/Deal/Price/:id', (req, res) => {
    const deal = db.prepare('SELECT * FROM Deal WHERE Id = ?').get(Number(req.params.id));
    const payment = deal && deal.DealPriceId ? db.prepare('SELECT * FROM Payment WHERE Id = ?').get(deal.DealPriceId) : null;
    if (!payment) return res.status(404).end();
    res.json(u.paymentJson(payment));
  });

  // GET: api/Payment/Deal/{id}
  router.get('/Deal/:id', (req, res) => {
    const deal = db.prepare('SELECT * FROM Deal WHERE Id = ?').get(Number(req.params.id));
    const payment =
      deal && deal.DealPaymentId ? db.prepare('SELECT * FROM Payment WHERE Id = ?').get(deal.DealPaymentId) : null;
    if (!payment) return res.status(404).end();
    res.json(u.paymentJson(payment));
  });

  // GET: api/Payment/{id}
  router.get('/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM Payment WHERE Id = ?').get(Number(req.params.id));
    if (!row) return res.status(404).end();
    res.json(paymentModel(row));
  });

  // PUT: api/Payment/{id}
  router.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    const payment = req.body;
    if (!payment || id !== Number(payment.id)) return res.status(400).end();
    if (!db.prepare('SELECT Id FROM Payment WHERE Id = ?').get(id)) return res.status(404).end();
    db.prepare(
      'UPDATE Payment SET Amount = ?, PayerId = ?, PayeeId = ?, Method = ?, PayDate = ?, Paid = ? WHERE Id = ?'
    ).run(
      u.num(payment.amount),
      Number(payment.payerId),
      Number(payment.payeeId),
      u.paymentMethodValue(payment.method),
      payment.payDate ?? new Date().toISOString(),
      payment.paid ? 1 : 0,
      id
    );
    res.status(204).end();
  });

  // POST: api/Payment
  router.post('/', (req, res) => {
    const payment = req.body || {};
    const info = db
      .prepare('INSERT INTO Payment (Amount, PayerId, PayeeId, Method, PayDate, Paid) VALUES (?, ?, ?, ?, ?, ?)')
      .run(
        u.num(payment.amount),
        Number(payment.payerId),
        Number(payment.payeeId),
        u.paymentMethodValue(payment.method),
        payment.payDate ?? new Date().toISOString(),
        payment.paid ? 1 : 0
      );
    const row = db.prepare('SELECT * FROM Payment WHERE Id = ?').get(info.lastInsertRowid);
    res.status(201).json(paymentModel(row));
  });

  // DELETE: api/Payment/{id}
  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT * FROM Payment WHERE Id = ?').get(id);
    if (!row) return res.status(404).end();
    try {
      db.prepare('DELETE FROM Payment WHERE Id = ?').run(id);
    } catch {
      return res.status(400).end();
    }
    res.json(u.paymentJson(row));
  });

  return router;
}

module.exports = paymentRoutes;
