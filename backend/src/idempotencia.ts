import { z } from "zod";
import { createHash } from "crypto";

// Validar la clave de idempotencia
export const idempotenciaSchema = z.string().uuid();

// Generar una huella digital de la transferencia
export function generarHuella(
  ibanDestino: string,
  importe: number,
  concepto: string
): string {
  const datos = JSON.stringify({
    ibanDestino,
    importe,
    concepto
  });

  return createHash("sha256")
    .update(datos)
    .digest("hex");
}