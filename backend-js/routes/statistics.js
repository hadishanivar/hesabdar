// api/Statistics - port of StatisticsController (C#).
const express = require('express');
const u = require('../util');

function statisticsRoutes(db) {
  const router = express.Router();

  function dealerExists(id) {
    return !!db.prepare('SELECT Id FROM Dealer WHERE Id = ?').get(Number(id));
  }

  function paymentsBy(pred) {
    return db
      .prepare('SELECT * FROM Payment WHERE Method = 2')
      .all()
      .map((p) => ({
        amount: u.num(p.Amount),
        payerId: p.PayerId,
        payeeId: p.PayeeId,
        date: u.dateOnly(p.PayDate),
      }))
      .filter(pred);
  }

  function sumByDate(rows) {
    const map = new Map();
    for (const r of rows) map.set(r.date, (map.get(r.date) || 0) + r.amount);
    return map;
  }

  function dateRange(startDate, endDate, inclusiveStart) {
    // C#: Enumerable.Range(0, (int)(end - start).TotalDays [+ 1]).Select(x => start + x [+ 1])
    const days = Math.trunc((endDate - startDate) / 86400000);
    const out = [];
    const first = inclusiveStart ? 0 : 1;
    const count = inclusiveStart ? days + 1 : days;
    for (let x = 0; x < count; x++) {
      out.push(u.dateOnly(u.addDays(startDate, x + first)));
    }
    return out;
  }

  // GET: api/Statistics/General[/Dealer/{id}]
  router.get(['/General', '/General/Dealer/:id'], (req, res) => {
    const id = Number(req.params.id ?? 1);
    if (!dealerExists(id)) return res.status(400).end();
    const today = u.todayOnly();
    const deals = db.prepare('SELECT * FROM Deal').all();
    const todaySaleInvoicesCount = deals.filter((d) => u.dateOnly(d.DealTime) === today && d.SellerId === id).length;
    const todayPurchaseInvoicesCount = deals.filter((d) => u.dateOnly(d.DealTime) === today && d.BuyerId === id).length;
    const todaySalesPrice = paymentsBy((p) => p.date === today && p.payerId === id).reduce((s, p) => s + p.amount, 0);
    const todayPurchasePrice = paymentsBy((p) => p.date === today && p.payeeId === id).reduce((s, p) => s + p.amount, 0);
    res.json({ todaySaleInvoicesCount, todayPurchaseInvoicesCount, todaySalesPrice, todayPurchasePrice });
  });

  function twoWeeksSeries(req, res, side) {
    const id = Number(req.params.id ?? 1);
    const startDate = u.addDays(new Date(), -14);
    const endDate = new Date();
    const today = u.todayOnly();
    const map = sumByDate(
      paymentsBy((p) => p.date > u.dateOnly(startDate) && p.date <= today && (side === 'payer' ? p.payerId === id : p.payeeId === id))
    );
    const result = dateRange(startDate, endDate, false).map((date) => ({
      date: u.toIso(date),
      amount: map.get(date) || 0,
    }));
    res.json(result);
  }

  // GET: api/Statistics/Sales/Price/TwoWeeks[/Dealer/{id}]
  router.get(['/Sales/Price/TwoWeeks', '/Sales/Price/TwoWeeks/Dealer/:id'], (req, res) =>
    twoWeeksSeries(req, res, 'payer')
  );

  // GET: api/Statistics/Purchases/Price/TwoWeeks[/Dealer/{id}]
  router.get(['/Purchases/Price/TwoWeeks', '/Purchases/Price/TwoWeeks/Dealer/:id'], (req, res) =>
    twoWeeksSeries(req, res, 'payee')
  );

  function weeklyOrMonthly(req, res, daysBack) {
    const id = Number(req.params.id ?? 1);
    const startDate = u.addDays(new Date(), -daysBack);
    const endDate = new Date();
    const today = u.todayOnly();
    const purchases = sumByDate(
      paymentsBy((p) => p.date > u.dateOnly(startDate) && p.date <= today && p.payeeId === id)
    );
    const sales = sumByDate(
      paymentsBy((p) => p.date > u.dateOnly(startDate) && p.date <= today && p.payerId === id)
    );
    const result = dateRange(startDate, endDate, false).map((date) => ({
      date: u.toIso(date),
      purchasesAmount: purchases.get(date) || 0,
      salesAmount: sales.get(date) || 0,
    }));
    res.json(result);
  }

  // GET: api/Statistics/PurchaseAndSale/Price/Weekly[/Dealer/{id}]
  router.get(
    ['/PurchaseAndSale/Price/Weekly', '/PurchaseAndSale/Price/Weekly/Dealer/:id'],
    (req, res) => weeklyOrMonthly(req, res, 7)
  );

  // GET: api/Statistics/PurchaseAndSale/Price/Monthly[/Dealer/{id}]
  router.get(
    ['/PurchaseAndSale/Price/Monthly', '/PurchaseAndSale/Price/Monthly/Dealer/:id'],
    (req, res) => weeklyOrMonthly(req, res, 30)
  );

  // GET: api/Statistics/PurchaseAndSale/Price/OverDate[/Dealer/{id}]
  router.get(
    ['/PurchaseAndSale/Price/OverDate', '/PurchaseAndSale/Price/OverDate/Dealer/:id'],
    (req, res) => {
      const id = Number(req.params.id ?? 1);
      const startDate = u.parseDateParam(req.query.start, u.dateOnly(new Date()));
      const endDate = u.parseDateParam(req.query.end, u.dateOnly(new Date()));
      const purchases = sumByDate(
        paymentsBy((p) => p.date >= u.dateOnly(startDate) && p.date <= u.dateOnly(endDate) && p.payeeId === id)
      );
      const sales = sumByDate(
        paymentsBy((p) => p.date >= u.dateOnly(startDate) && p.date <= u.dateOnly(endDate) && p.payerId === id)
      );
      const result = dateRange(startDate, endDate, true).map((date) => ({
        date: u.toIso(date),
        purchasesAmount: purchases.get(date) || 0,
        salesAmount: sales.get(date) || 0,
      }));
      res.json(result);
    }
  );

  // GET: api/Statistics/Material/OverTime/{materialId}[/{dealerId}]
  router.get(['/Material/OverTime/:materialId', '/Material/OverTime/:materialId/:dealerId'], (req, res) => {
    const materialId = Number(req.params.materialId);
    const dealerId = Number(req.params.dealerId ?? 1);
    const startDate = u.parseDateParam(req.query.start, u.dateOnly(new Date()));
    const endDate = u.parseDateParam(req.query.end, u.dateOnly(new Date()));

    const rows = db
      .prepare(
        `SELECT di.Quantity, d.SellerId, d.DealTime
         FROM DealItem di JOIN Deal d ON di.DealId = d.Id
         WHERE di.MaterialId = ? AND (d.SellerId = ? OR d.BuyerId = ?)`
      )
      .all(materialId, dealerId, dealerId)
      .map((r) => ({
        quantity: u.num(r.Quantity),
        sign: r.SellerId === dealerId ? -1 : 1,
        date: u.dateOnly(r.DealTime),
      }));

    // running total of the signed quantities, one point per day
    let beforeAmount = rows
      .filter((r) => r.date < u.dateOnly(startDate))
      .reduce((s, r) => s + r.quantity * r.sign, 0);

    const perDay = new Map();
    for (const r of rows) {
      if (r.date >= u.dateOnly(startDate) && r.date <= u.dateOnly(endDate)) {
        perDay.set(r.date, (perDay.get(r.date) || 0) + r.quantity * r.sign);
      }
    }

    let running = beforeAmount;
    const amounts = dateRange(startDate, endDate, true).map((date) => {
      running += perDay.get(date) || 0;
      return { date: u.toIso(date), amount: running };
    });
    res.json(amounts);
  });

  return router;
}

module.exports = statisticsRoutes;
