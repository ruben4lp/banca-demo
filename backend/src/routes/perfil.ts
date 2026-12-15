import { Router } from "express";
import { requireAuth, AuthRequest } from "../middleware/auth";
import db from "../db";

const router = Router();

// Consultar perfil del usuario autenticado
router.get("/", requireAuth, (req: AuthRequest, res) => {
  try {
    const usuario = db.prepare(`
      SELECT id, nombre, email, creado_en
      FROM usuarios
      WHERE id = ?
    `).get(req.usuarioId);

    if (!usuario) {
      return res.status(404).json({
        error: "Usuario no encontrado"
      });
    }

    return res.status(200).json({
      usuario
    });

  } catch (error) {
    console.error("Error al consultar el perfil:", error);

    return res.status(500).json({
      error: "Error interno del servidor"
    });
  }
});

export default router;