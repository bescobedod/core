import { useEffect, useRef, useState } from "react";
import { Cupon, getAprobador } from "@/app/api/CuponApi";

interface Props {
    tipo: string;
    onConfirmar: () => Promise<void>;
    onCerrar: () => void;
    monto: string;
}

export default function ModalAprobador({ tipo, onConfirmar, onCerrar,monto }: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [aprobador, setAprobador] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [enviando, setEnviando] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [cuponMonto, setCupon] = useState(monto);


    // Abre el modal al montarse
    useEffect(() => {
        const dialog = dialogRef.current;
        dialog?.showModal();
        return () => dialog?.close();
    }, []);

    // Consulta el aprobador
    useEffect(() => {
        const controller = new AbortController();

        const fetchAprobador = async () => {
            try {
                const data = await getAprobador(controller.signal);
                if (!controller.signal.aborted) setAprobador(data.nombre);
            } catch {
                if (!controller.signal.aborted) setError("No se pudo obtener el aprobador");
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        };

        fetchAprobador();
        return () => controller.abort();
    }, [tipo]);

    const handleConfirmar = async () => {
        setError(null);
        try {
            setEnviando(true);
            await onConfirmar();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setEnviando(false);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="modal-aprobador-titulo"
            // Tecla Escape
            onCancel={(e) => {
                e.preventDefault();
                if (!enviando) onCerrar();
            }}
            onClose={() => {
                if (!dialogRef.current?.open) onCerrar();
            }}
            className="m-auto w-[90%] max-w-md rounded-lg bg-white p-6 shadow-xl backdrop:bg-black/50"
        >
            <h2 id="modal-aprobador-titulo" className="mb-4 text-lg font-semibold text-gray-800">
                Confirmar solicitud
            </h2>
            {tipo === "INTERNO" && (
                <>
                    {loading && (
                        <p className="text-sm text-gray-500">
                            Consultando aprobador…
                        </p>
                    )}

                    {!loading && aprobador && (
                        <p className="text-sm text-gray-700">
                            Se enviará una solicitud a su jefe inmediato: <strong>{aprobador}</strong> <br/>
                            Monto: Q. {Number(cuponMonto).toFixed(2)}
                        </p>
                    )}

                    {!loading && !aprobador && !error && (
                        <p className="text-sm text-gray-700">
                            No se encontró un aprobador.
                        </p>
                    )}
                </>
            )}

            {tipo === "DONACION" && (
                <p className="text-sm text-gray-700">
                    Proceder con la creación de la donacion<br/>
                    Monto: Q. {Number(cuponMonto).toFixed(2)}
                    
                </p>

            )}

            {tipo === "EXTERNO" && (
                <p className="text-sm text-gray-700">
                    Proceder con la creación del vale externo <br/>
                    Monto: Q. {Number(cuponMonto).toFixed(2)}
                </p>
            )}




            {error && (
                <p role="alert" className="mt-2 text-sm text-red-600">
                    {error}
                </p>
            )}

            <div className="mt-6 flex justify-end gap-2 border-t border-gray-200 pt-4">
                <button
                    type="button"
                    onClick={onCerrar}
                    disabled={enviando}
                    className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                >
                    Cancelar
                </button>
                <button
                    type="button"
                    onClick={handleConfirmar}
                    disabled={!aprobador || enviando}
                    className="px-4 py-2 rounded-lg bg-[#2183AE] text-white hover:bg-[#1a6a8f] disabled:opacity-50"
                >
                    {enviando ? "Enviando…" : "Confirmar"}
                </button>
            </div>
        </dialog>
    );
}