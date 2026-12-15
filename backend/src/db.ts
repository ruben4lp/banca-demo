import Database from "better-sqlite3";
import dotenv from "dotenv";

dotenv.config();

// Ubicación de la base de datos
const db = new Database(process.env.DB_PATH || "datos.db");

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

// Tabla de transferencias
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

// Tabla de sesiones
db.exec(`
  CREATE TABLE IF NOT EXISTS sesiones (
    id TEXT PRIMARY KEY NOT NULL,
    usuario_id INTEGER NOT NULL,
    expira_en INTEGER NOT NULL,
    revocada INTEGER NOT NULL DEFAULT 0
      CHECK (revocada IN (0, 1)),
    creado_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
  );
`);

// Tabla de idempotencia
db.exec(`
  CREATE TABLE IF NOT EXISTS idempotencia (
    usuario_id INTEGER NOT NULL,
    clave TEXT NOT NULL,
    huella TEXT NOT NULL,
    transferencia_id INTEGER NOT NULL,
    respuesta TEXT NOT NULL,
    creado_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (usuario_id, clave),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    FOREIGN KEY (transferencia_id) REFERENCES transferencias(id)
  );
`);

// Una única cuenta por usuario
db.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS idx_cuentas_usuario
  ON cuentas(usuario_id);
`);

// Índices de transferencias
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_transferencias_origen
  ON transferencias(cuenta_origen_id);

  CREATE INDEX IF NOT EXISTS idx_transferencias_destino
  ON transferencias(cuenta_destino_id);
`);

// Índices de sesiones
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_sesiones_usuario
  ON sesiones(usuario_id);

  CREATE INDEX IF NOT EXISTS idx_sesiones_expiracion
  ON sesiones(expira_en);
`);

export default db;