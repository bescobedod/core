import { useEffect, useRef, useState } from "react";
import { getAprobador, getHistorialCupon } from "@/app/api/CuponApi";
import { Cupon, HistorialCupon } from "@/app/types/CuponesModel";
import QRCode from "qrcode";
import { formatearFecha } from "@/app/utils/formatters";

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
    const [correoAprobador, setCorreoAprobador] = useState<string | null>(null);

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
                if (!controller.signal.aborted) {
                    setAprobador(data.nombre);
                    setCorreoAprobador(data.mail_jefe)
                }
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
                            {correoAprobador ? (
                                <>
                                    Al correo <strong>{correoAprobador}</strong>
                                </>
                            ) : (
                                <span style={{ color: "red" }}>
                                    No se le avisará por correo porque no tiene un correo registrado.
                                </span>
                            )}
                            <br />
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




const ACCIONES = {
    CREACION: { label: 'Creación', color: 'bg-blue-100 text-blue-700' },
    MODIFICACION: { label: 'Modificación', color: 'bg-amber-100 text-amber-700' },
    APROBACION: { label: 'Aprobación', color: 'bg-green-100 text-green-700' },
    RECHAZO: { label: 'Rechazo', color: 'bg-red-100 text-red-700' },
    CANJEO: { label: 'Canjeo', color: 'bg-purple-100 text-purple-700' },
    ANULACION: { label: 'Anulación', color: 'bg-gray-200 text-gray-700' },
    ELIMINACION: { label: 'Eliminación', color: 'bg-red-100 text-red-700' }
};



type ModalHistorialCuponProps = {
    cuponId: string;

};


function ModalHistorialCupon({ cuponId }: ModalHistorialCuponProps) {
    const [abierto, setAbierto] = useState(false);
    const [historial, setHistorial] = useState([]);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState('');

    const abrirModal = async () => {
        setAbierto(true);
        setCargando(true);
        setError('');
        setHistorial([]);

        try {
            const data = await getHistorialCupon(cuponId);
            setHistorial(data);
        } catch (err: any) {
            setError(err.message || 'No se pudo cargar el historial');
        } finally {
            setCargando(false);
        }
    };

    const cerrarModal = () => {
        setAbierto(false);
    };

    return (
        <>
            <button
                type="button"
                onClick={abrirModal}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
            >
                <span>◷</span>
                Historial
            </button>

            {abierto && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) cerrarModal();
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="historial-title"
                        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
                    >

                        <div className="flex  justify-between border-b px-6 py-4">
                            <div>
                                <h2
                                    id="historial-title"
                                    className="text-lg font-bold text-gray-800"
                                >
                                    Historial del cupón
                                </h2>
                                <p className="text-sm text-gray-500">
                                    Registro de actividades y modificaciones
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={cerrarModal}
                                className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100"
                                aria-label="Cerrar modal"
                            >
                                ✕
                            </button>
                        </div>


                        <div className="overflow-y-auto p-6">

                            {cargando && (
                                <div className="py-12 text-center text-gray-500">
                                    Cargando historial...
                                </div>
                            )}

                            {!cargando && error && (
                                <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
                                    {error}
                                </div>
                            )}

                            {!cargando && !error && historial.length === 0 && (
                                <div className="py-12 text-center">
                                    <div className="mb-2 text-4xl">◷</div>
                                    <p className="font-medium text-gray-700">
                                        Sin movimientos registrados
                                    </p>
                                    <p className="mt-1 text-sm text-gray-500">
                                        Este cupón todavía no tiene historial.
                                    </p>
                                </div>
                            )}

                            {!cargando && !error && historial.length > 0 && (
                                <div className="relative space-y-6">
                                    {historial.map((item: HistorialCupon, index) => {
                                        const accion = ACCIONES[item.accion] || {
                                            label: item.accion,
                                            color: 'bg-gray-100 text-gray-700'
                                        };

                                        return (
                                            <div
                                                key={item.id}
                                                className="relative flex gap-4"
                                            >
                                                {/* Timeline */}
                                                <div className="flex flex-col items-center">
                                                    <div className="z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-600">
                                                        {index === 0 ? '●' : '○'}
                                                    </div>

                                                    {index !== historial.length - 1 && (
                                                        <div className="absolute bottom-[-24px] left-[17px] top-9 w-px bg-gray-200" />
                                                    )}
                                                </div>

                                                {/* Información */}
                                                <div className="min-w-0 flex-1 pb-2">
                                                    <div className="flex items-start justify-between gap-4">
                                                        <div className="flex min-w-0 flex-1 flex-col items-start gap-2 text-left">
                                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${accion.color}`}>
                                                                {accion.label}
                                                            </span>

                                                            <div className="w-full">
                                                                <ComparacionDatos
                                                                    anteriores={item.datos_anteriores}
                                                                    nuevos={item.datos_nuevos}
                                                                />
                                                            </div>
                                                        </div>

                                                        <div className="max-w-xs shrink-0 space-y-1 text-right">
                                                            <p className="text-xs text-gray-500">{formatearFecha(item.fecha_accion)}</p>
                                                            <br></br>
                                                            <p className="text-sm font-semibold text-gray-800">
                                                                {item.usuario?.codigo_user || item.usuario_id || "Usuario desconocido"}
                                                            </p>

                                                            <p className="text-sm text-gray-700">
                                                                Realizado desde: {item.origen_accion || "Origen desconocido"}
                                                            </p>

                                                            <p className="text-sm text-gray-600">
                                                                {item.observacion || "Sin observaciones"}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="flex justify-end border-t px-6 py-4">
                            <button
                                type="button"
                                onClick={cerrarModal}
                                className="rounded-lg bg-gray-800 px-5 py-2 text-sm font-medium text-white hover:bg-gray-700"
                            >
                                Cerrar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

function mostrarValor(valor: unknown): string {
    if (valor === null || valor === undefined) return 'Sin valor';

    if (typeof valor === 'object') {
        return JSON.stringify(valor);
    }

    return String(valor);
}


function ComparacionDatos({
    anteriores,
    nuevos
}: {
    anteriores: Record<string, unknown> | null;
    nuevos: Record<string, unknown> | null;
}) {
    if (!anteriores && !nuevos) return null;

    const campos = [...new Set([
        ...Object.keys(anteriores || {}),
        ...Object.keys(nuevos || {})
    ])];

    if (!campos.length) return null;

    return (
        <div className="mt-3 rounded-lg border bg-gray-50 p-3">
            <p className="mb-2 text-sm font-semibold text-gray-700">
                Detalle de cambios
            </p>

            <div className="space-y-3">
                {campos.map((campo) => (
                    <div key={campo}>
                        <p className="mb-1 text-xs font-medium uppercase text-gray-500">
                            {campo.replaceAll('_', ' ')}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 text-sm">
                            {(() => {
                                const anterior = mostrarValor(anteriores?.[campo]);
                                const nuevo = mostrarValor(nuevos?.[campo]);

                                return anterior === nuevo ? (
                                    <span className="break-all rounded bg-gray-100 px-2 py-1 text-green-700">
                                        {nuevo}
                                    </span>
                                ) : (
                                    <>
                                        <span className="break-all rounded bg-red-50 px-2 py-1 text-red-700">{anterior}</span>
                                        <span className="text-gray-400">→</span>
                                        <span className="break-all rounded bg-green-50 px-2 py-1 text-green-700">{nuevo}</span>
                                    </>
                                );
                            })()}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}


export {
    ModalAprobador, ModalQr, ModalHistorialCupon
}