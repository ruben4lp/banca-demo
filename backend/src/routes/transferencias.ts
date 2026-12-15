import { Router } from "express";
import { z } from "zod";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { idempotenciaSchema, generarHuella } from "../idempotencia";
import db from "../db";

const router = Router();

// Validación de los datos de la transferencia
const transferenciaSchema = z.object({
  ibanDestino: z.string().trim().toUpperCase().regex(
    /^DEMO-[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/
  ),
  importe: z.number().int().positive().max(100000000),
  concepto: z.string().trim().max(140).optional()
});

// Tipo de cuenta bancaria
interface Cuenta {
  id: number;
  usuario_id: number;
  iban: string;
  saldo: number;
  moneda: string;
}

// Tipo de registro de idempotencia
interface RegistroIdempotencia {
  huella: string;
  respuesta: string;
}

// Transacción bancaria atómica
const realizarTransferencia = db.transaction(
  (
    usuarioId: number,
    ibanDestino: string,
    importe: number,
    concepto: string,
    clave: string
  ) => {

    const huella = generarHuella(
      ibanDestino,
      importe,
      concepto
    );

    // Comprobar si la operación ya se realizó
    const registro = db.prepare(`
      SELECT huella, respuesta
      FROM idempotencia
      WHERE usuario_id = ? AND clave = ?
    `).get(usuarioId, clave) as RegistroIdempotencia | undefined;

    if (registro) {
      if (registro.huella !== huella) {
        throw new Error("CLAVE_REUTILIZADA");
      }

      return {
        repetida: true,
        transferencia: JSON.parse(registro.respuesta)
      };
    }

    // Buscar la cuenta de origen
    const origen = db.prepare(`
      SELECT * FROM cuentas
      WHERE usuario_id = ?
    `).get(usuarioId) as Cuenta | undefined;

    if (!origen) {
      throw new Error("CUENTA_ORIGEN_NO_EXISTE");
    }

    // Buscar la cuenta de destino
    const destino = db.prepare(`
      SELECT * FROM cuentas
      WHERE iban = ?
    `).get(ibanDestino) as Cuenta | undefined;

    if (!destino) {
      throw new Error("CUENTA_DESTINO_NO_EXISTE");
    }

    // Comprobar que no es la misma cuenta
    if (origen.id === destino.id) {
      throw new Error("MISMA_CUENTA");
    }

    // Comprobar la moneda
    if (origen.moneda !== destino.moneda) {
      throw new Error("MONEDA_INCOMPATIBLE");
    }

    // Comprobar el saldo disponible
    if (origen.saldo < importe) {
      throw new Error("SALDO_INSUFICIENTE");
    }

    if (!Number.isSafeInteger(destino.saldo + importe)) {
      throw new Error("LIMITE_SALDO");
    }

    // Descontar dinero de la cuenta de origen
    const descuento = db.prepare(`
      UPDATE cuentas
      SET saldo = saldo - ?
      WHERE id = ? AND saldo >= ?
    `).run(importe, origen.id, importe);

    if (descuento.changes !== 1) {
      throw new Error("SALDO_INSUFICIENTE");
    }

    // Abonar dinero en la cuenta de destino
    const abono = db.prepare(`
      UPDATE cuentas
      SET saldo = saldo + ?
      WHERE id = ?
    `).run(importe, destino.id);

    if (abono.changes !== 1) {
      throw new Error("ERROR_ABONO");
    }

    // Registrar la transferencia
    const transferencia = db.prepare(`
      INSERT INTO transferencias (
        cuenta_origen_id,
        cuenta_destino_id,
        importe,
        concepto
      )
      VALUES (?, ?, ?, ?)
    `).run(origen.id, destino.id, importe, concepto);

    const respuesta = {
      id: Number(transferencia.lastInsertRowid),
      ibanOrigen: origen.iban,
      ibanDestino: destino.iban,
      importe,
      concepto,
      nuevoSaldo: origen.saldo - importe,
      moneda: origen.moneda
    };

    // Guardar la clave y el resultado de la operación
    db.prepare(`
      INSERT INTO idempotencia (
        usuario_id,
        clave,
        huella,
        transferencia_id,
        respuesta
      )
      VALUES (?, ?, ?, ?, ?)
    `).run(
      usuarioId,
      clave,
      huella,
      respuesta.id,
      JSON.stringify(respuesta)
    );

    return {
      repetida: false,
      transferencia: respuesta
    };
  }
);

// Ruta para realizar transferencias
router.post("/", requireAuth, (req: AuthRequest, res) => {

  // Validar la clave de idempotencia
  const claveResultado = idempotenciaSchema.safeParse(
    req.get("Idempotency-Key")
  );

  if (!claveResultado.success) {
    return res.status(400).json({
      error: "Clave de idempotencia no válida"
    });
  }

  // Validar los datos de la transferencia
  const resultado = transferenciaSchema.safeParse(req.body);

  if (!resultado.success) {
    return res.status(400).json({
      error: "Datos de transferencia no válidos",
      detalles: resultado.error.flatten().fieldErrors
    });
  }

  const { ibanDestino, importe, concepto } = resultado.data;

  try {
    const operacion = realizarTransferencia.immediate(
      req.usuarioId!,
      ibanDestino,
      importe,
      concepto || "",
      claveResultado.data.toLowerCase()
    );

    return res.status(operacion.repetida ? 200 : 201).json({
      mensaje: operacion.repetida
        ? "Esta transferencia ya se había realizado"
        : "Transferencia realizada correctamente",
      repetida: operacion.repetida,
      transferencia: operacion.transferencia
    });

  } catch (error) {
    if (error instanceof Error) {
      switch (error.message) {

        case "CLAVE_REUTILIZADA":
          return res.status(409).json({
            error: "La clave ya se utilizó con otros datos"
          });

        case "CUENTA_ORIGEN_NO_EXISTE":
          return res.status(404).json({
            error: "No tienes una cuenta bancaria"
          });

        case "CUENTA_DESTINO_NO_EXISTE":
          return res.status(404).json({
            error: "La cuenta de destino no existe"
          });

        case "MISMA_CUENTA":
          return res.status(400).json({
            error: "No puedes transferir a tu propia cuenta"
          });

        case "SALDO_INSUFICIENTE":
          return res.status(400).json({
            error: "Saldo insuficiente"
          });

        case "MONEDA_INCOMPATIBLE":
          return res.status(400).json({
            error: "Las monedas de las cuentas no coinciden"
          });

        case "LIMITE_SALDO":
          return res.status(400).json({
            error: "Se ha superado el límite de saldo"
          });
      }
    }

    console.error("Error en la transferencia:", error);

    return res.status(500).json({
      error: "Error interno del servidor"
    });
  }
});

export default router;