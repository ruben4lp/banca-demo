import { config } from "./config";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";
import { rateLimit } from "express-rate-limit";
import { protegerCSRF } from "./middleware/seguridad";
import db from "./db";
import authRoutes from "./routes/auth";
import perfilRoutes from "./routes/perfil";
import cuentasRoutes from "./routes/cuentas";
import transferenciasRoutes from "./routes/transferencias";
import movimientosRoutes from "./routes/movimientos";

const app = express();

const produccion = config.NODE_ENV === "production";

// Configuración del proxy de Render
if (produccion) {
  app.set("trust proxy", 1);
}

// Desactivar caché para la API
app.set("etag", false);

app.use("/api", (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// Configuración CORS en desarrollo
if (!produccion) {
  app.use(cors({
    origin: "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "X-Banca-Demo",
      "Idempotency-Key"
    ]
  }));
}

// Configuración de seguridad
app.use(helmet());
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

// Protección contra CSRF
app.use("/api", protegerCSRF);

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

// Comprobar el estado del servidor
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
app.use("/api/cuentas", cuentasRoutes);
app.use("/api/transferencias", transferenciasRoutes);
app.use("/api/movimientos", movimientosRoutes);

// Gestionar rutas de API inexistentes
app.use("/api", (_req, res) => {
  res.status(404).json({
    error: "Ruta no encontrada"
  });
});

// Servir el frontend en producción
if (produccion) {
  const frontendPath = path.resolve(
    __dirname,
    "../../frontend/dist"
  );

  app.use(express.static(frontendPath));

  app.get("/{*ruta}", (_req, res) => {
    res.sendFile(path.join(frontendPath, "index.html"));
  });
}

// Iniciar servidor
app.listen(config.PORT, "0.0.0.0", () => {
  console.log(`Servidor funcionando en http://localhost:${config.PORT}`);
  console.log(`Entorno: ${config.NODE_ENV}`);
});