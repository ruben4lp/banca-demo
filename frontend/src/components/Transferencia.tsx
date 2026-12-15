import { useRef, useState } from "react";
import { transferir } from "../services/api";

interface TransferenciaProps {
  alCompletar: () => void;
}

function Transferencia({ alCompletar }: TransferenciaProps) {
  const [ibanDestino, setIbanDestino] = useState("");
  const [importe, setImporte] = useState("");
  const [concepto, setConcepto] = useState("");
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState(false);

  const enviando = useRef(false);

  const operacionPendiente = useRef<{
    datos: string;
    clave: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (enviando.current) return;

    setMensaje("");
    setError(false);

    const cantidad = importe.trim().replace(",", ".");

    if (!/^\d+(\.\d{1,2})?$/.test(cantidad)) {
      setError(true);
      setMensaje("Introduce un importe válido con un máximo de dos decimales.");
      return;
    }

    const importeCentimos = Math.round(Number(cantidad) * 100);

    if (
      !Number.isSafeInteger(importeCentimos) ||
      importeCentimos <= 0 ||
      importeCentimos > 100000000
    ) {
      setError(true);
      setMensaje("Introduce un importe válido.");
      return;
    }

    const destino = ibanDestino.trim().toUpperCase();
    const conceptoFinal = concepto.trim();

    const datos = JSON.stringify({
      destino,
      importeCentimos,
      conceptoFinal,
    });

    // Reutilizar la clave si se reintenta la misma operación
    if (operacionPendiente.current?.datos !== datos) {
      operacionPendiente.current = {
        datos,
        clave: crypto.randomUUID(),
      };
    }

    const clave = operacionPendiente.current.clave;

    enviando.current = true;
    setCargando(true);

    try {
      await transferir(
        destino,
        importeCentimos,
        conceptoFinal,
        clave
      );

      operacionPendiente.current = null;

      setMensaje("¡Transferencia realizada correctamente!");
      setIbanDestino("");
      setImporte("");
      setConcepto("");

      alCompletar();

    } catch (err) {
      setError(true);

      setMensaje(
        err instanceof Error
          ? err.message
          : "No se ha podido confirmar la transferencia."
      );

    } finally {
      enviando.current = false;
      setCargando(false);
    }
  }

  return (
    <section className="rounded-3xl bg-white p-7 shadow-sm">

      <div className="mb-7">
        <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
          Operaciones
        </p>

        <h2 className="mt-2 text-xl font-bold text-slate-900">
          Nueva transferencia
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Envía dinero a otra cuenta de Banca Demo.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">

        <div>
          <label htmlFor="destino" className="mb-2 block text-sm font-semibold text-slate-700">
            Cuenta de destino
          </label>

          <input
            id="destino"
            type="text"
            value={ibanDestino}
            onChange={(e) => setIbanDestino(e.target.value)}
            placeholder="DEMO-XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX"
            disabled={cargando}
            required
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          />
        </div>

        <div>
          <label htmlFor="importe" className="mb-2 block text-sm font-semibold text-slate-700">
            Importe en euros
          </label>

          <input
            id="importe"
            type="text"
            inputMode="decimal"
            value={importe}
            onChange={(e) => setImporte(e.target.value)}
            placeholder="0,00"
            disabled={cargando}
            required
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          />
        </div>

        <div>
          <label htmlFor="concepto" className="mb-2 block text-sm font-semibold text-slate-700">
            Concepto
          </label>

          <input
            id="concepto"
            type="text"
            maxLength={140}
            value={concepto}
            onChange={(e) => setConcepto(e.target.value)}
            placeholder="Ej. Pago de gastos"
            disabled={cargando}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          />
        </div>

        <button
          type="submit"
          disabled={cargando}
          className="w-full rounded-xl bg-blue-600 py-4 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {cargando ? "Procesando transferencia..." : "Enviar dinero"}
        </button>

        {mensaje && (
          <div
            role="alert"
            className={`rounded-xl p-4 text-sm ${
              error
                ? "bg-red-50 text-red-700"
                : "bg-green-50 text-green-700"
            }`}
          >
            {mensaje}
          </div>
        )}

      </form>

      <div className="mt-6 rounded-xl bg-blue-50 p-4">
        <p className="text-xs leading-5 text-blue-800">
          Las transferencias son ficticias y se procesan dentro del simulador
          Banca Demo. Comprueba los datos del destinatario antes de enviar.
        </p>
      </div>

    </section>
  );
}

export default Transferencia;