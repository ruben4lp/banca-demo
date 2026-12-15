import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";

export interface AuthRequest extends Request {
  usuarioId?: number;
}

// Middleware de autenticación
export function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const token = req.cookies.token;

  // Comprobar si existe el token
  if (!token) {
    return res.status(401).json({
      error: "Debes iniciar sesión"
    });
  }

  try {
    // Verificar la firma y caducidad del token
    const payload = jwt.verify(token, config.JWT_SECRET, {
      algorithms: ["HS256"]
    });

    // Validar el contenido del token
    if (
      typeof payload !== "object" ||
      !Number.isSafeInteger(payload.usuarioId) ||
      payload.usuarioId <= 0
    ) {
      return res.status(401).json({
        error: "Token no válido"
      });
    }

    // Identificar al usuario autenticado
    req.usuarioId = payload.usuarioId;

    next();

  } catch {
    return res.status(401).json({
      error: "Sesión no válida o caducada"
    });
  }
}