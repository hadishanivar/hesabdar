// SQLite access layer for the Node.js backend.
// Uses better-sqlite3 when installed (optional dependency), otherwise the
// built-in node:sqlite driver (Node.js >= 22.5).
// The schema mirrors the EF Core schema of the C# backend so an existing
// Hesabdar.db file keeps working.
const path = require('path');

let driverName;
let Database;
try {
  Database = require('better-sqlite3');
  driverName = 'better-sqlite3';
} catch {
  ({ DatabaseSync: Database } = require('node:sqlite'));
  driverName = 'node:sqlite';
}

function open(file) {
  const db = new Database(file);
  db.exec('PRAGMA foreign_keys = ON;');
  return db;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS Dealer (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      Name TEXT NULL,
      Address TEXT NULL,
      PhoneNumber TEXT NULL,
      Timestamp BLOB NULL
    );
    CREATE TABLE IF NOT EXISTS Material (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      Name TEXT NULL,
      Barcode TEXT NULL,
      Timestamp BLOB NULL
    );
    CREATE TABLE IF NOT EXISTS Payment (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      Amount TEXT NULL,
      PayerId INTEGER NOT NULL,
      PayeeId INTEGER NOT NULL,
      Method INTEGER NOT NULL,
      PayDate TEXT NOT NULL,
      Paid INTEGER NOT NULL,
      Timestamp BLOB NULL
    );
    CREATE TABLE IF NOT EXISTS Deal (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      DealTime TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      SellerId INTEGER NOT NULL,
      BuyerId INTEGER NOT NULL,
      DealPriceId INTEGER NULL,
      DealPaymentId INTEGER NULL,
      Timestamp BLOB NULL
    );
    CREATE TABLE IF NOT EXISTS DealItem (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      DealId INTEGER NOT NULL,
      MaterialId INTEGER NOT NULL,
      Quantity TEXT NULL,
      PricePerOne TEXT NULL,
      Timestamp BLOB NULL
    );
    CREATE TABLE IF NOT EXISTS Activity (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      UserName TEXT NULL,
      Timestamp BLOB NULL
    );
  `);
}

// Dealer id 1 is the shop's own account ("me"): payments reference it and the
// statistics endpoints default to it. Seed it on fresh installs (same as the
// C# backend startup).
function seedSelfDealer(db) {
  const row = db.prepare('SELECT Id FROM Dealer WHERE Id = 1').get();
  if (!row) {
    db.prepare('INSERT INTO Dealer (Id, Name) VALUES (1, ?)').run('خودم');
    console.log('hesabdar: self dealer (id 1) created');
  }
}

function init(file) {
  const db = open(file);
  initSchema(db);
  seedSelfDealer(db);
  console.log(`hesabdar: database ready (${file}, driver: ${driverName})`);
  return db;
}

module.exports = { init, open, driverName };
