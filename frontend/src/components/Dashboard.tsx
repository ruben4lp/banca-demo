import { useEffect, useState } from "react";
import {
  obtenerPerfil,
  obtenerCuenta,
  obtenerMovimientos,
  logout,
} from "../services/api";
import Transferencia from "./Transferencia";

interface Usuario {
  id: number;
  nombre: string;
  email: string;
}

interface Cuenta {
  id: number;
  iban: string;
  saldo: number;
  moneda: string;
}

interface Movimiento {
  id: number;
  tipo: "enviado" | "recibido";
  nombreOrigen: string;
  nombreDestino: string;
  importe: number;
  concepto: string;
  creado_en: string;
}

interface DashboardProps {
  alCerrarSesion: () => void;
}

function Dashboard({ alCerrarSesion }: DashboardProps) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cuenta, setCuenta] = useState<Cuenta | null>(null);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [errorCopia, setErrorCopia] = useState("");

  // Cargar los datos bancarios
  async function cargarDatos() {
    try {
      const [perfil, datosCuenta, datosMovimientos] =
        await Promise.all([
          obtenerPerfil(),
          obtenerCuenta(),
          obtenerMovimientos(),
        ]);

      setUsuario(perfil.usuario);
      setCuenta(datosCuenta.cuenta);
      setMovimientos(datosMovimientos.movimientos);
      setError("");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se han podido cargar los datos."
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  // Actualizar la página manteniendo la sesión
  function actualizarDatos() {
    window.location.reload();
  }

  // Copiar el identificador bancario
  async function copiarCuenta() {
    if (!cuenta) return;

    setErrorCopia("");
    setCopiado(false);

    try {
      await navigator.clipboard.writeText(cuenta.iban);
      setCopiado(true);
    } catch {
      setErrorCopia(
        "No se ha podido copiar. Selecciona el número de cuenta manualmente."
      );
    }
  }

  // Restaurar el texto del botón después de dos segundos
  useEffect(() => {
    if (!copiado) return;

    const temporizador = window.setTimeout(() => {
      setCopiado(false);
    }, 2000);

    return () => window.clearTimeout(temporizador);
  }, [copiado]);

  // Cerrar sesión
  async function cerrarSesion() {
    try {
      await logout();
      alCerrarSesion();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se ha podido cerrar la sesión."
      );
    }
  }

  // Formatear dinero
  function formatoDinero(centimos: number) {
    return (centimos / 100).toLocaleString("es-ES", {
      style: "currency",
      currency: "EUR",
    });
  }

  // Formatear fecha
  function formatoFecha(fecha: string) {
    const fechaUTC = new Date(fecha.replace(" ", "T") + "Z");

    return fechaUTC.toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  if (cargando) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-100">
        <p className="text-slate-500">
          Cargando tu banca online...
        </p>
      </main>
    );
  }

  if (error || !usuario || !cuenta) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
        <div className="rounded-2xl bg-white p-8 shadow-lg">
          <h2 className="text-xl font-bold text-slate-900">
            No se han podido cargar tus datos
          </h2>

          <p className="mt-3 text-sm text-red-600">
            {error || "No se encuentra la información de tu cuenta."}
          </p>

          <button
            onClick={cerrarSesion}
            className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-white"
          >
            Cerrar sesión
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">

      {/* Barra superior */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold text-white">
              B
            </div>

            <span className="text-xl font-bold tracking-wide text-slate-900">
              BANCA DEMO
            </span>
          </div>

          <button
            onClick={cerrarSesion}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Cerrar sesión
          </button>

        </div>
      </header>

      {/* Contenido principal */}
      <div className="mx-auto max-w-7xl px-6 py-10">

        <div className="mb-9 flex flex-wrap items-center justify-between gap-4">

          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
              Área de cliente
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Hola, {usuario.nombre}
            </h1>

            <p className="mt-2 text-slate-500">
              Bienvenido a tu espacio bancario personal.
            </p>
          </div>

          <button
            type="button"
            onClick={actualizarDatos}
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-95"
          >
            ↻ Actualizar datos
          </button>

        </div>

        {/* Información bancaria */}
        <section className="grid gap-6 md:grid-cols-2">

          <div className="rounded-3xl bg-slate-950 p-8 text-white shadow-xl">
            <p className="text-sm font-medium text-slate-400">
              SALDO DISPONIBLE
            </p>

            <h2 className="mt-4 text-4xl font-bold">
              {formatoDinero(cuenta.saldo)}
            </h2>

            <div className="mt-10 border-t border-slate-700 pt-5">
              <p className="text-xs text-slate-400">
                TITULAR
              </p>

              <p className="mt-1 font-semibold">
                {usuario.nombre}
              </p>
            </div>
          </div>

          <div className="rounded-3xl bg-white p-8 shadow-sm">
            <p className="text-sm font-semibold text-slate-400">
              MI CUENTA BANCARIA
            </p>

            <h2 className="mt-5 break-all text-xl font-bold text-slate-900">
              {cuenta.iban}
            </h2>

            {/* Botón para copiar la cuenta */}
            <button
              type="button"
              onClick={copiarCuenta}
              className={`mt-4 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                copiado
                  ? "bg-green-50 text-green-700"
                  : "bg-blue-50 text-blue-700 hover:bg-blue-100"
              }`}
            >
              {copiado ? "✓ ¡Copiado!" : "Copiar número de cuenta"}
            </button>

            <div aria-live="polite">
              {copiado && (
                <p className="mt-2 text-xs text-green-700">
                  Identificador copiado al portapapeles.
                </p>
              )}

              {errorCopia && (
                <p className="mt-2 text-xs text-red-600">
                  {errorCopia}
                </p>
              )}
            </div>

            <div className="mt-8 flex justify-between border-t border-slate-100 pt-5">
              <div>
                <p className="text-xs text-slate-400">
                  MONEDA
                </p>

                <p className="mt-1 font-semibold text-slate-800">
                  {cuenta.moneda}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">
                  NÚMERO DE CUENTA
                </p>

                <p className="mt-1 font-semibold text-slate-800">
                  {cuenta.id}
                </p>
              </div>
            </div>
          </div>

        </section>

        {/* Formulario de transferencias */}
        <div className="mt-10">
          <Transferencia alCompletar={cargarDatos} />
        </div>

        {/* Historial de movimientos */}
        <section className="mt-10 rounded-3xl bg-white p-7 shadow-sm">

          <div className="mb-7 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Últimos movimientos
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Consulta las operaciones de tu cuenta.
              </p>
            </div>

            <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
              {movimientos.length} movimientos
            </span>
          </div>

          {movimientos.length === 0 ? (
            <p className="py-10 text-center text-slate-400">
              Todavía no tienes movimientos.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">

              {movimientos.map((movimiento) => (
                <div
                  key={movimiento.id}
                  className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
                >

                  <div className="flex items-center gap-4">

                    <div className={`flex h-12 w-12 items-center justify-center rounded-full ${
                      movimiento.tipo === "recibido"
                        ? "bg-green-50 text-green-600"
                        : "bg-red-50 text-red-600"
                    }`}>
                      {movimiento.tipo === "recibido" ? "↓" : "↑"}
                    </div>

                    <div>
                      <p className="font-semibold text-slate-900">
                        {movimiento.tipo === "recibido"
                          ? `De ${movimiento.nombreOrigen}`
                          : `A ${movimiento.nombreDestino}`}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        {movimiento.concepto || "Sin concepto"}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {formatoFecha(movimiento.creado_en)}
                      </p>
                    </div>

                  </div>

                  <p className={`text-lg font-bold ${
                    movimiento.tipo === "recibido"
                      ? "text-green-600"
                      : "text-red-600"
                  }`}>
                    {movimiento.tipo === "recibido" ? "+" : "-"}
                    {formatoDinero(movimiento.importe)}
                  </p>

                </div>
              ))}

            </div>
          )}

        </section>

        {/* Aviso educativo */}
        <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50 p-5">
          <p className="text-sm font-medium text-blue-800">
            Banca Demo es un simulador educativo. Todos los datos y saldos son ficticios.
          </p>
        </div>

      </div>
    </main>
  );
}

export default Dashboard;