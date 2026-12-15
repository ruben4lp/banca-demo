import { useState } from "react";
import { registro } from "../services/api";

interface RegistroProps {
  alVolver: () => void;
}

function Registro({ alVolver }: RegistroProps) {
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmarPassword, setConfirmarPassword] = useState("");
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState(false);
  const [registrado, setRegistrado] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setMensaje("");
    setError(false);

    if (password.length < 12) {
      setError(true);
      setMensaje("La contraseña debe tener al menos 12 caracteres.");
      return;
    }

    if (password !== confirmarPassword) {
      setError(true);
      setMensaje("Las contraseñas no coinciden.");
      return;
    }

    setCargando(true);

    try {
      await registro(nombre.trim(), email.trim(), password);

      setRegistrado(true);
      setPassword("");
      setConfirmarPassword("");
      setMensaje("¡Usuario registrado correctamente! Ya puedes iniciar sesión.");

    } catch (err) {
      setError(true);
      setMensaje(
        err instanceof Error
          ? err.message
          : "No se ha podido completar el registro."
      );
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 p-4">

      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-2">

        {/* Panel izquierdo */}
        <section className="hidden flex-col justify-between bg-slate-950 p-12 text-white md:flex">

          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-2xl font-bold">
                B
              </div>

              <span className="text-2xl font-bold tracking-wide">
                BANCA DEMO
              </span>
            </div>

            <div className="mt-20">
              <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
                Empieza hoy
              </p>

              <h1 className="mt-5 text-4xl font-bold leading-tight">
                Tu nueva banca digital empieza aquí.
              </h1>

              <p className="mt-6 leading-7 text-slate-400">
                Crea tu perfil y descubre una nueva forma de gestionar
                tus finanzas dentro de nuestro simulador bancario.
              </p>

              <div className="mt-10 space-y-5 text-sm text-slate-300">
                <p>✓ Cuenta bancaria ficticia</p>
                <p>✓ 1.000 € de saldo inicial al abrir tu cuenta</p>
                <p>✓ Transferencias entre clientes</p>
                <p>✓ Historial de movimientos</p>
              </div>
            </div>
          </div>

          <div className="mt-12 border-t border-slate-800 pt-6">
            <p className="text-sm text-slate-500">
              Simulador bancario educativo.
              <br />
              Todos los datos y el dinero son ficticios.
            </p>
          </div>

        </section>

        {/* Formulario de registro */}
        <section className="px-7 py-10 sm:px-12">

          <p className="text-sm font-semibold text-blue-600">
            ÚNETE A BANCA DEMO
          </p>

          <h2 className="mt-3 text-3xl font-bold text-slate-900">
            Crear una cuenta
          </h2>

          <p className="mt-3 text-sm text-slate-500">
            Utiliza datos ficticios para completar tu registro.
          </p>

          {!registrado && (
            <form onSubmit={handleSubmit} className="mt-8 space-y-5">

              <div>
                <label htmlFor="nombre" className="mb-2 block text-sm font-semibold text-slate-700">
                  Nombre completo
                </label>

                <input
                  id="nombre"
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Tu nombre"
                  minLength={2}
                  maxLength={100}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>

              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">
                  Correo electrónico
                </label>

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nombre@demo.com"
                  autoComplete="email"
                  maxLength={254}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>

              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">
                  Contraseña
                </label>

                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 12 caracteres"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>

              <div>
                <label htmlFor="confirmarPassword" className="mb-2 block text-sm font-semibold text-slate-700">
                  Confirmar contraseña
                </label>

                <input
                  id="confirmarPassword"
                  type="password"
                  value={confirmarPassword}
                  onChange={(e) => setConfirmarPassword(e.target.value)}
                  placeholder="Repite tu contraseña"
                  autoComplete="new-password"
                  maxLength={128}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>

              <button
                type="submit"
                disabled={cargando}
                className="w-full rounded-xl bg-blue-600 py-4 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {cargando ? "Creando usuario..." : "Registrarme"}
              </button>

            </form>
          )}

          {mensaje && (
            <div
              role="alert"
              className={`mt-5 rounded-xl p-4 text-sm ${
                error
                  ? "bg-red-50 text-red-700"
                  : "bg-green-50 text-green-700"
              }`}
            >
              {mensaje}
            </div>
          )}

          <div className="mt-8 border-t border-slate-100 pt-6 text-center">

            <p className="text-sm text-slate-500">
              ¿Ya tienes una cuenta?
            </p>

            <button
              type="button"
              onClick={alVolver}
              disabled={cargando}
              className="mt-2 font-semibold text-blue-600 hover:text-blue-800"
            >
              Volver a iniciar sesión
            </button>

          </div>

        </section>
      </div>
    </main>
  );
}

export default Registro;