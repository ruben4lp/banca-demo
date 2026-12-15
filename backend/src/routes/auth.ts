import { Router } from "express";
import { z } from "zod";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { config } from "../config";
import db from "../db";

const router = Router();

// Duración de la sesión en segundos
const DURACION_SESION = 30 * 60;

// Validación de los datos de registro
const registroSchema = z.object({
  nombre: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z.string().min(12).max(128)
});

// Validación de los datos de inicio de sesión
const loginSchema = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z.string().min(1).max(128)
});

// Tipo de usuario almacenado en SQLite
interface Usuario {
  id: number;
  nombre: string;
  email: string;
  password_hash: string;
}

// Ruta de registro
router.post("/registro", async (req, res) => {
  const resultado = registroSchema.safeParse(req.body);

  if (!resultado.success) {
    return res.status(400).json({
      error: "Datos de registro no válidos",
      detalles: resultado.error.flatten().fieldErrors
    });
  }

  const { nombre, email, password } = resultado.data;

  try {
    const usuarioExistente = db.prepare(
      "SELECT id FROM usuarios WHERE email = ?"
    ).get(email);

    if (usuarioExistente) {
      return res.status(409).json({
        error: "El correo electrónico ya está registrado"
      });
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id
    });

    const usuario = db.prepare(`
      INSERT INTO usuarios (nombre, email, password_hash)
      VALUES (?, ?, ?)
    `).run(nombre, email, passwordHash);

    return res.status(201).json({
      mensaje: "Usuario registrado correctamente",
      usuario: {
        id: Number(usuario.lastInsertRowid),
        nombre,
        email
      }
    });

  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "SQLITE_CONSTRAINT_UNIQUE"
    ) {
      return res.status(409).json({
        error: "El correo electrónico ya está registrado"
      });
    }

    console.error("Error en el registro:", error);

    return res.status(500).json({
      error: "Error interno del servidor"
    });
  }
});

// Ruta de inicio de sesión
router.post("/login", async (req, res) => {
  const resultado = loginSchema.safeParse(req.body);

  if (!resultado.success) {
    return res.status(400).json({
      error: "Datos de inicio de sesión no válidos"
    });
  }

  const { email, password } = resultado.data;

  try {
    const usuario = db.prepare(`
      SELECT id, nombre, email, password_hash
      FROM usuarios
      WHERE email = ?
    `).get(email) as Usuario | undefined;

    if (!usuario) {
      return res.status(401).json({
        error: "Credenciales incorrectas"
      });
    }

    const passwordValida = await argon2.verify(
      usuario.password_hash,
      password
    );

    if (!passwordValida) {
      return res.status(401).json({
        error: "Credenciales incorrectas"
      });
    }

    // Generar identificador único de sesión
    const sesionId = randomUUID();

    const ahora = Math.floor(Date.now() / 1000);
    const expiraEn = ahora + DURACION_SESION;

    // Generar token JWT vinculado a la sesión
    const token = jwt.sign(
      {
        usuarioId: usuario.id,
        sesionId,
        iat: ahora,
        exp: expiraEn
      },
      config.JWT_SECRET,
      {
        algorithm: "HS256"
      }
    );

    // Guardar sesión en la base de datos
    db.prepare(`
      INSERT INTO sesiones (id, usuario_id, expira_en)
      VALUES (?, ?, ?)
    `).run(sesionId, usuario.id, expiraEn);

    // Guardar el token en una cookie protegida
    res.cookie("token", token, {
      httpOnly: true,
      secure: config.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: DURACION_SESION * 1000,
      path: "/"
    });

    return res.status(200).json({
      mensaje: "Sesión iniciada correctamente",
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email
      }
    });

  } catch (error) {
    console.error("Error en el inicio de sesión:", error);

    return res.status(500).json({
      error: "Error interno del servidor"
    });
  }
});

// Ruta de cierre de sesión
router.post("/logout", (req, res) => {
  const token = req.cookies.token;

  if (typeof token === "string") {
    let payload: string | jwt.JwtPayload | undefined;

    try {
      payload = jwt.verify(token, config.JWT_SECRET, {
        algorithms: ["HS256"]
      });
    } catch {
      // Si el token no es válido, eliminamos la cookie igualmente
    }

    if (
      typeof payload === "object" &&
      typeof payload.sesionId === "string" &&
      Number.isSafeInteger(payload.usuarioId)
    ) {
      try {
        // Revocar la sesión en la base de datos
        db.prepare(`
          UPDATE sesiones
          SET revocada = 1
          WHERE id = ? AND usuario_id = ?
        `).run(payload.sesionId, payload.usuarioId);

      } catch (error) {
        console.error("Error al revocar la sesión:", error);

        return res.status(500).json({
          error: "No se ha podido cerrar la sesión"
        });
      }
    }
  }

  // Eliminar la cookie de autenticación
  res.clearCookie("token", {
    httpOnly: true,
    secure: config.NODE_ENV === "production",
    sameSite: "strict",
    path: "/"
  });

  return res.status(200).json({
    mensaje: "Sesión cerrada correctamente"
  });
});

export default router;