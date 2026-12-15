import { useEffect, useState } from "react";
import {
  login,
  obtenerPerfil,
  asegurarCuenta,
} from "./services/api";
import Dashboard from "./components/Dashboard";
import Registro from "./components/Registro";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);
  const [autenticado, setAutenticado] = useState(false);
  const [comprobando, setComprobando] = useState(true);
  const [mostrarRegistro, setMostrarRegistro] = useState(false);

  // Comprobar si existe una sesión activa
  useEffect(() => {
    async function comprobarSesion() {
      try {
        await obtenerPerfil();
        await asegurarCuenta();
        setAutenticado(true);
      } catch {
        setAutenticado(false);
      } finally {
        setComprobando(false);
      }
    }

    comprobarSesion();
  }, []);

  // Iniciar sesión y comprobar la cuenta bancaria
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setMensaje("");
    setCargando(true);

    try {
      await login(email, password);
      await asegurarCuenta();

      setAutenticado(true);
      setPassword("");

    } catch (err) {
      setMensaje(
        err instanceof Error
          ? err.message
          : "No se ha podido iniciar sesión."
      );
    } finally {
      setCargando(false);
    }
  }

  // Comprobar sesión
  if (comprobando) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-100">
        <p className="text-slate-500">
          Comprobando tu sesión...
        </p>
      </main>
    );
  }

  // Mostrar panel bancario
  if (autenticado) {
    return (
      <Dashboard
        alCerrarSesion={() => {
          setAutenticado(false);
          setPassword("");
          setMensaje("");
        }}
      />
    );
  }

  // Mostrar pantalla de registro
  if (mostrarRegistro) {
    return (
      <Registro
        alVolver={() => {
          setMostrarRegistro(false);
          setMensaje("");
          setPassword("");
        }}
      />
    );
  }

  // Pantalla de inicio de sesión
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 p-4">

      <div className="w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl grid md:grid-cols-2">

        {/* Panel izquierdo */}
        <section className="hidden md:flex flex-col justify-between bg-slate-950 p-12 text-white">

          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-2xl font-bold">
                B
              </div>

              <span className="text-2xl font-bold tracking-wide">
                BANCA DEMO
              </span>
            </div>

            <div className="mt-24">
              <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
                Tu banco digital
              </p>

              <h1 className="mt-5 text-4xl font-bold leading-tight">
                Tu dinero.
                <br />
                Tu tranquilidad.
                <br />
                Tu control.
              </h1>

              <p className="mt-6 max-w-sm leading-7 text-slate-400">
                Gestiona tus cuentas, consulta tus movimientos y realiza
                transferencias desde un único lugar.
              </p>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-6">
            <p className="text-sm text-slate-500">
              Simulador bancario educativo.
              <br />
              Todos los datos y el dinero son ficticios.
            </p>
          </div>

        </section>

        {/* Panel derecho */}
        <section className="flex flex-col justify-center px-7 py-12 sm:px-12">

          <div className="mb-10 md:hidden">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold text-white">
                B
              </div>

              <span className="text-xl font-bold text-slate-900">
                BANCA DEMO
              </span>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-blue-600">
              BIENVENIDO DE NUEVO
            </p>

            <h2 className="mt-3 text-3xl font-bold text-slate-900">
              Inicia sesión
            </h2>

            <p className="mt-3 text-sm text-slate-500">
              Introduce tus credenciales para acceder a tu cuenta.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-9 space-y-6">

            <div>
              <label
                htmlFor="loginEmail"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Correo electrónico
              </label>

              <input
                id="loginEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@ejemplo.com"
                autoComplete="username"
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="loginPassword"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Contraseña
              </label>

              <input
                id="loginPassword"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Introduce tu contraseña"
                autoComplete="current-password"
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="w-full rounded-xl bg-blue-600 py-4 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {cargando ? "Comprobando..." : "Iniciar sesión"}
            </button>

            {mensaje && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
              >
                {mensaje}
              </div>
            )}

          </form>

          {/* Acceso al registro */}
          <div className="mt-8 border-t border-slate-100 pt-6 text-center">

            <p className="text-sm text-slate-500">
              ¿Todavía no tienes cuenta?
            </p>

            <button
              type="button"
              disabled={cargando}
              onClick={() => {
                setPassword("");
                setMensaje("");
                setMostrarRegistro(true);
              }}
              className="mt-3 w-full rounded-xl border border-blue-200 bg-blue-50 px-5 py-3.5 font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
            >
              Crear una cuenta
            </button>

          </div>

          <div className="mt-8 text-center">
            <p className="text-xs leading-6 text-slate-400">
              Banca Demo · Proyecto educativo
              <br />
              No es una entidad bancaria real.
            </p>
          </div>

        </section>
      </div>
    </main>
  );
}

export default App;