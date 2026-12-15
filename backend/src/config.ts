import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const esquema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  NODE_ENV: z.enum(["development", "production", "test"])
    .default("development"),
  JWT_SECRET: z.string().regex(/^[a-f0-9]{128}$/i)
});

const resultado = esquema.safeParse(process.env);

if (!resultado.success) {
  console.error("Error en las variables de entorno:");
  console.error(resultado.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = resultado.data;