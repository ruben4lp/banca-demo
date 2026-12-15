import { Request, Response, NextFunction } from "express";

// Protección contra peticiones de sitios externos
export function protegerCSRF(
  req: Request,
  res: Response,
  next: NextFunction
) {
  // Las peticiones de consulta no modifican datos
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  // Comprobar si la petición procede de otro sitio
  const fetchSite = req.get("Sec-Fetch-Site");

  if (fetchSite === "cross-site") {
    return res.status(403).json({
      error: "Petición de origen no permitido"
    });
  }

  // Exigir una cabecera personalizada
  if (req.get("X-Banca-Demo") !== "1") {
    return res.status(403).json({
      error: "Petición no autorizada"
    });
  }

  next();
}