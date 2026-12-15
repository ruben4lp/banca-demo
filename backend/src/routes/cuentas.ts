import { Router } from "express";
import { randomUUID } from "crypto";
import { requireAuth, AuthRequest } from "../middleware/auth";
import db from "../db";

const router = Router();

// Saldo inicial ficticio en céntimos
const SALDO_INICIAL = 100000;

// Generar identificador bancario ficticio
function generarIban(): string {
  return "DEMO-" + randomUUID().toUpperCase();
}

// Transacción para crear una única cuenta por usuario
const crearCuenta = db.transaction((usuarioId: number) => {
  const cuentaExistente = db.prepare(`
    SELECT id FROM cuentas WHERE usuario_id = ?
  `).get(usuarioId);

  if (cuentaExistente) {
    return null;
  }

  const iban = generarIban();

  const cuenta = db.prepare(`
    INSERT INTO cuentas (usuario_id, iban, saldo, moneda)
    VALUES (?, ?, ?, ?)
  `).run(usuarioId, iban, SALDO_INICIAL, "EUR");

  return {
    id: Number(cuenta.lastInsertRowid),
    iban,
    saldo: SALDO_INICIAL,
    moneda: "EUR"
  };
});

// Ruta para crear una cuenta bancaria
router.post("/", requireAuth, (req: AuthRequest, res) => {
  try {
    const cuenta = crearCuenta.immediate(req.usuarioId!);

    if (!cuenta) {
      return res.status(409).json({
        error: "Ya tienes una cuenta bancaria"
      });
    }

    return res.status(201).json({
      mensaje: "Cuenta bancaria creada correctamente",
      cuenta
    });

  } catch (error) {
    console.error("Error al crear la cuenta:", error);

    return res.status(500).json({
      error: "Error interno del servidor"
    });
  }
});

// Ruta para consultar la cuenta bancaria
router.get("/", requireAuth, (req: AuthRequest, res) => {
  try {
    const cuenta = db.prepare(`
      SELECT id, iban, saldo, moneda, creado_en
      FROM cuentas
      WHERE usuario_id = ?
    `).get(req.usuarioId);

    if (!cuenta) {
      return res.status(404).json({
        error: "Todavía no tienes una cuenta bancaria"
      });
    }

    return res.status(200).json({
      cuenta
    });

  } catch (error) {
    console.error("Error al consultar la cuenta:", error);

    return res.status(500).json({
      error: "Error interno del servidor"
    });
  }
});

export default router;