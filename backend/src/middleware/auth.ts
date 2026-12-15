import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import db from "../db";

export interface AuthRequest extends Request {
  usuarioId?: number;
  sesionId?: string;
}

// Middleware de autenticación
export function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const token = req.cookies.token;

  // Comprobar si existe el token
  if (typeof token !== "string" || !token) {
    return res.status(401).json({
      error: "Debes iniciar sesión"
    });
  }

  let payload: string | jwt.JwtPayload;

  try {
    // Verificar la firma y caducidad del token
    payload = jwt.verify(token, config.JWT_SECRET, {
      algorithms: ["HS256"]
    });

  } catch {
    return res.status(401).json({
      error: "Sesión no válida o caducada"
    });
  }

  // Validar el contenido del token
  if (
    typeof payload !== "object" ||
    typeof payload.usuarioId !== "number" ||
    !Number.isSafeInteger(payload.usuarioId) ||
    payload.usuarioId <= 0 ||
    typeof payload.sesionId !== "string"
  ) {
    return res.status(401).json({
      error: "Token no válido"
    });
  }

  try {
    const ahora = Math.floor(Date.now() / 1000);

    // Comprobar que la sesión sigue activa
    const sesion = db.prepare(`
      SELECT id
      FROM sesiones
      WHERE id = ?
        AND usuario_id = ?
        AND revocada = 0
        AND expira_en > ?
    `).get(
      payload.sesionId,
      payload.usuarioId,
      ahora
    );

    if (!sesion) {
      return res.status(401).json({
        error: "Sesión revocada o caducada"
      });
    }

    // Identificar al usuario y su sesión
    req.usuarioId = payload.usuarioId;
    req.sesionId = payload.sesionId;

  } catch (error) {
    console.error("Error al verificar la sesión:", error);

    return res.status(500).json({
      error: "Error interno del servidor"
    });
  }

  next();
}