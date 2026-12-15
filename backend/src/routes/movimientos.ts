import { Router } from "express";
import { requireAuth, AuthRequest } from "../middleware/auth";
import db from "../db";

const router = Router();

// Consultar historial de movimientos
router.get("/", requireAuth, (req: AuthRequest, res) => {
  try {
    const cuenta = db.prepare(`
      SELECT id FROM cuentas
      WHERE usuario_id = ?
    `).get(req.usuarioId) as { id: number } | undefined;

    if (!cuenta) {
      return res.status(404).json({
        error: "No tienes una cuenta bancaria"
      });
    }

    const movimientos = db.prepare(`
      SELECT
        t.id,
        CASE
          WHEN t.cuenta_origen_id = @cuentaId
          THEN 'enviado'
          ELSE 'recibido'
        END AS tipo,
        origen.iban AS ibanOrigen,
        destino.iban AS ibanDestino,
        uo.nombre AS nombreOrigen,
        ud.nombre AS nombreDestino,
        t.importe,
        t.concepto,
        t.creado_en
      FROM transferencias t
      JOIN cuentas origen
        ON t.cuenta_origen_id = origen.id
      JOIN cuentas destino
        ON t.cuenta_destino_id = destino.id
      JOIN usuarios uo
        ON origen.usuario_id = uo.id
      JOIN usuarios ud
        ON destino.usuario_id = ud.id
      WHERE t.cuenta_origen_id = @cuentaId
         OR t.cuenta_destino_id = @cuentaId
      ORDER BY t.creado_en DESC, t.id DESC
      LIMIT 100
    `).all({ cuentaId: cuenta.id });

    return res.status(200).json({
      movimientos
    });

  } catch (error) {
    console.error("Error al consultar movimientos:", error);

    return res.status(500).json({
      error: "Error interno del servidor"
    });
  }
});

export default router;