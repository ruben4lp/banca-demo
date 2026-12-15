import Database from "better-sqlite3";

const db = new Database("datos.db");

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Tabla de usuarios
db.exec(`
  CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    creado_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

// Tabla de cuentas bancarias
db.exec(`
  CREATE TABLE IF NOT EXISTS cuentas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    iban TEXT NOT NULL UNIQUE,
    saldo INTEGER NOT NULL DEFAULT 0 CHECK (saldo >= 0),
    moneda TEXT NOT NULL DEFAULT 'EUR',
    creado_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
  );
`);

// Tabla de transferencias bancarias
db.exec(`
  CREATE TABLE IF NOT EXISTS transferencias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cuenta_origen_id INTEGER NOT NULL,
    cuenta_destino_id INTEGER NOT NULL,
    importe INTEGER NOT NULL CHECK (importe > 0),
    concepto TEXT,
    creado_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (cuenta_origen_id != cuenta_destino_id),
    FOREIGN KEY (cuenta_origen_id) REFERENCES cuentas(id),
    FOREIGN KEY (cuenta_destino_id) REFERENCES cuentas(id)
  );
`);

export default db;