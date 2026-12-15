import { config } from "./config";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import db from "./db";
import authRoutes from "./routes/auth";
import perfilRoutes from "./routes/perfil";

const app = express();

// Configuración de seguridad
app.use(helmet());
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

// Limitar peticiones de autenticación
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Demasiados intentos. Inténtalo más tarde."
  }
});

// Ruta de comprobación del servidor
app.get("/api/health", (_req, res) => {
  db.prepare("SELECT 1").get();

  res.json({
    estado: "ok",
    mensaje: "Servidor de Banca Demo funcionando",
    baseDeDatos: "conectada"
  });
});

// Rutas de autenticación
app.use("/api/auth", authLimiter, authRoutes);

// Rutas privadas
app.use("/api/perfil", perfilRoutes);

// Iniciar servidor
app.listen(config.PORT, () => {
  console.log(`Servidor funcionando en http://localhost:${config.PORT}`);
  console.log(`Entorno: ${config.NODE_ENV}`);
});