// Shared helpers: JSON shapes, sorting, paging and date math. These mirror
// the C# behavior (Dynamic LINQ PagedResult, camelCase Newtonsoft JSON).

const PAYMENT_METHODS = ['Cash', 'Cheque', 'DealPrice'];

function paymentMethodName(value) {
  const n = Number(value);
  return PAYMENT_METHODS[n] !== undefined ? PAYMENT_METHODS[n] : value;
}

function paymentMethodValue(value) {
  if (value === null || value === undefined) return 0;
  const n = Number(value);
  if (!Number.isNaN(n) && PAYMENT_METHODS[n] !== undefined) return n;
  const idx = PAYMENT_METHODS.findIndex((m) => m.toLowerCase() === String(value).toLowerCase());
  return idx >= 0 ? idx : 0;
}

function toIso(value) {
  if (value === null || value === undefined || value === '') return null;
  const d = value instanceof Date ? value : new Date(String(value).replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// local calendar date YYYY-MM-DD (matches DateTime.Today in C#)
function dateOnly(value) {
  const d = value instanceof Date ? value : new Date(String(value).replace(' ', 'T'));
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function todayOnly() {
  return dateOnly(new Date());
}

function addDays(value, days) {
  const d = value instanceof Date ? value : new Date(String(value).replace(' ', 'T'));
  const copy = new Date(d.getTime());
  copy.setDate(copy.getDate() + days);
  return copy;
}

function num(value) {
  const n = Number(value);
  return Number.isNaN(n) ? 0 : n;
}

// ---- JSON shapes (camelCase like the C# API) ----

function dealerJson(row, balance) {
  if (!row) return null;
  return {
    id: row.Id,
    timestamp: row.Timestamp ?? null,
    name: row.Name ?? null,
    address: row.Address ?? null,
    phoneNumber: row.PhoneNumber ?? null,
    balance: balance === undefined ? null : balance,
  };
}

function materialJson(row) {
  if (!row) return null;
  return {
    id: row.Id,
    timestamp: row.Timestamp ?? null,
    name: row.Name ?? null,
    barcode: row.Barcode ?? null,
  };
}

function paymentJson(row) {
  if (!row) return null;
  return {
    id: row.Id,
    timestamp: row.Timestamp ?? null,
    amount: num(row.Amount),
    payerId: row.PayerId,
    payeeId: row.PayeeId,
    method: paymentMethodName(row.Method),
    payDate: toIso(row.PayDate),
    paid: !!row.Paid,
  };
}

function dealItemJson(row) {
  if (!row) return null;
  return {
    id: row.Id,
    timestamp: row.Timestamp ?? null,
    dealId: row.DealId,
    materialId: row.MaterialId,
    quantity: num(row.Quantity),
    pricePerOne: num(row.PricePerOne),
    material: row.Material === undefined ? undefined : materialJson(row.Material),
  };
}

function dealJson(row, opts = {}) {
  if (!row) return null;
  return {
    id: row.Id,
    timestamp: row.Timestamp ?? null,
    dealTime: toIso(row.DealTime),
    sellerId: row.SellerId,
    seller: opts.seller !== undefined ? dealerJson(opts.seller) : null,
    buyerId: row.BuyerId,
    buyer: opts.buyer !== undefined ? dealerJson(opts.buyer) : null,
    items: opts.items !== undefined ? opts.items : null,
    dealPriceId: row.DealPriceId ?? null,
    dealPrice: opts.dealPrice !== undefined ? paymentJson(opts.dealPrice) : null,
    dealPaymentId: row.DealPaymentId ?? null,
    dealPayment: opts.dealPayment !== undefined ? paymentJson(opts.dealPayment) : null,
  };
}

// ---- paging (shape of System.Linq.Dynamic.Core.PagedResult) ----

function paged(rows, page, perPage, sort) {
  const all = sortRows(rows, sort);
  const rowCount = all.length;
  const pageSize = Number(perPage) > 0 ? Number(perPage) : 10;
  const currentPage = Number(page) > 0 ? Number(page) : 1;
  const pageCount = pageSize > 0 ? Math.ceil(rowCount / pageSize) : 0;
  const queryable = all.slice((currentPage - 1) * pageSize, (currentPage - 1) * pageSize + pageSize);
  return { currentPage, pageCount, pageSize, rowCount, queryable };
}

// Dynamic-LINQ-like sorting: "id desc", "payDate asc", "deal.dealTime desc".
// Field matching is case-insensitive, multiple keys are comma separated.
function sortRows(rows, sort) {
  if (!sort || !String(sort).trim()) return rows;
  const keys = String(sort)
    .split(',')
    .map((part) => {
      const tokens = part.trim().split(/\s+/);
      const path = tokens[0] || '';
      const dir = (tokens[1] || 'asc').toLowerCase() === 'desc' ? -1 : 1;
      return { path, dir };
    })
    .filter((k) => k.path);

  const pick = (obj, path) => {
    let cur = obj;
    for (const seg of path.split('.')) {
      if (cur === null || cur === undefined) return undefined;
      const found = Object.keys(cur).find((k) => k.toLowerCase() === seg.toLowerCase());
      cur = found === undefined ? undefined : cur[found];
    }
    return cur;
  };

  return [...rows].sort((a, b) => {
    for (const k of keys) {
      const va = pick(a, k.path);
      const vb = pick(b, k.path);
      if (va === vb) continue;
      if (va === null || va === undefined) return -1 * k.dir;
      if (vb === null || vb === undefined) return 1 * k.dir;
      if (va < vb) return -1 * k.dir;
      if (va > vb) return 1 * k.dir;
    }
    return 0;
  });
}

function parseDateParam(value, fallback) {
  if (!value) return fallback;
  const d = new Date(String(value).replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? fallback : d;
}

module.exports = {
  PAYMENT_METHODS,
  paymentMethodName,
  paymentMethodValue,
  toIso,
  dateOnly,
  todayOnly,
  addDays,
  num,
  dealerJson,
  materialJson,
  paymentJson,
  dealItemJson,
  dealJson,
  paged,
  sortRows,
  parseDateParam,
};
