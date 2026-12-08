import { useEffect, useRef, useState } from "react";
import { Cupon, getAprobador } from "@/app/api/CuponApi";
import QRCode from "qrcode";

interface Props {
    tipo: string;
    onConfirmar: () => Promise<void>;
    onCerrar: () => void;
    monto: string;
    cantidad: string
}

function ModalAprobador({ tipo, onConfirmar, onCerrar, monto, cantidad }: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [aprobador, setAprobador] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [enviando, setEnviando] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [cuponMonto, setCupon] = useState(monto);
    const [cantidadCupones, setCantidad] = useState(cantidad);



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
                            Se enviará una solicitud a su jefe inmediato: <strong>{aprobador}</strong> <br />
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
                    Proceder con la creación de la donacion<br />
                    Monto: Q. {Number(cuponMonto).toFixed(2)}

                </p>

            )}

            {tipo === "EXTERNO" && (
                <div className="text-sm text-gray-700">
                    <p className="mb-2">Proceder con la creación del vale externo</p>

                    <table className="w-full">
                        <tbody>
                            <tr>
                                <td className="py-1">Monto</td>
                                <td className="py-1 text-right">Q. {Number(cuponMonto).toFixed(2)}</td>
                            </tr>
                            <tr>
                                <td className="py-1">Cantidad de cupones</td>
                                <td className="py-1 text-right">{Number(cantidadCupones)}</td>
                            </tr>
                            <tr className="border-t border-gray-300 font-semibold">
                                <td className="py-1">Monto Total</td>
                                <td className="py-1 text-right">
                                    <span className="underline">
                                        Q. {(Number(cuponMonto) * Number(cantidadCupones)).toFixed(2)}
                                    </span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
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


type ModalQrProps = {
    titulo?: string;
    obtenerUrl: (signal: AbortSignal) => Promise<string>;
    onCerrar: () => void;
};

function ModalQr({ titulo = "QR", obtenerUrl, onCerrar }: ModalQrProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const obtenerUrlRef = useRef(obtenerUrl);
    const [qrSrc, setQrSrc] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (dialog && !dialog.open) dialog.showModal();
        return () => {
            if (dialog?.open) dialog.close();
        };
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        (async () => {
            try {
                const url = await obtenerUrlRef.current(controller.signal);
                const dataUrl = await QRCode.toDataURL(url, {
                    width: 400,
                    margin: 2,
                    errorCorrectionLevel: "M",
                });
                if (!controller.signal.aborted) setQrSrc(dataUrl);
            } catch {
                if (!controller.signal.aborted) setError("No se pudo generar el QR");
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        })();

        return () => controller.abort();
    }, []);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="modal-qr-titulo"
            onCancel={(e) => {
                e.preventDefault();
                onCerrar();
            }}
            onClick={(e) => {
                if (e.target === e.currentTarget) onCerrar();
            }}
            className="m-auto w-[90%] max-w-md rounded-lg bg-white p-0 shadow-xl backdrop:bg-black/50"
        >
            <div className="p-6">
                <h2 id="modal-qr-titulo" className="mb-4 text-lg font-semibold text-gray-800">
                    {titulo}
                </h2>

                <div className="flex min-h-[220px] items-center justify-center">
                    {loading && <p className="text-sm text-gray-500">Generando QR…</p>}

                    {!loading && qrSrc && (

                        <img src={qrSrc} alt="Código QR" className="h-52 w-52" />
                    )}

                    {!loading && error && (
                        <p role="alert" className="text-sm text-red-600">
                            {error}
                        </p>
                    )}
                </div>

                <div className="mt-6 flex justify-end border-t border-gray-200 pt-4">
                    <button
                        type="button"
                        onClick={onCerrar}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100"
                    >
                        Cerrar
                    </button>
                </div>
            </div>
        </dialog>
    );
}


export {
    ModalAprobador, ModalQr
}