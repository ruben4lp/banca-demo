const API_URL = "/api";

// Error de la API con código HTTP
export class ApiError extends Error {
  status: number;

  constructor(mensaje: string, status: number) {
    super(mensaje);
    this.name = "ApiError";
    this.status = status;
  }
}

// Función general para comunicarse con el backend
async function peticion(
  endpoint: string,
  opciones: RequestInit = {}
) {
  const respuesta = await fetch(`${API_URL}${endpoint}`, {
    ...opciones,
    credentials: "include",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "X-Banca-Demo": "1",
      ...opciones.headers,
    },
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new ApiError(
      datos.error || "Error en la petición",
      respuesta.status
    );
  }

  return datos;
}

// Iniciar sesión
export function login(email: string, password: string) {
  return peticion("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

// Registrar usuario
export function registro(
  nombre: string,
  email: string,
  password: string
) {
  return peticion("/auth/registro", {
    method: "POST",
    body: JSON.stringify({ nombre, email, password }),
  });
}

// Cerrar sesión
export function logout() {
  return peticion("/auth/logout", {
    method: "POST",
  });
}

// Consultar perfil
export function obtenerPerfil() {
  return peticion("/perfil");
}

// Crear cuenta bancaria
export function crearCuenta() {
  return peticion("/cuentas", {
    method: "POST",
  });
}

// Consultar cuenta bancaria
export function obtenerCuenta() {
  return peticion("/cuentas");
}

// Comprobar si existe una cuenta y crearla si es necesario
export async function asegurarCuenta() {
  try {
    return await obtenerCuenta();
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 404) {
      throw error;
    }
  }

  try {
    await crearCuenta();
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 409) {
      throw error;
    }
  }

  return obtenerCuenta();
}

// Consultar movimientos
export function obtenerMovimientos() {
  return peticion("/movimientos");
}

// Realizar transferencia
export function transferir(
  ibanDestino: string,
  importe: number,
  concepto: string,
  clave: string
) {
  return peticion("/transferencias", {
    method: "POST",
    headers: {
      "Idempotency-Key": clave,
    },
    body: JSON.stringify({
      ibanDestino,
      importe,
      concepto,
    }),
  });
}