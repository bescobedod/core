import { Input } from "@/app/ui/input";
import { getEmpresasActivas } from "@/app/api/EmpresaApi";
import { EmpresaModel } from "@/app/types/EmpresaModel";
import { SelectBuscable } from "@/app/ui/select-buscable";
import { useState, useMemo, useEffect, SubmitEvent } from "react";
export default function CuponForm() {
    const [empresas, setEmpresas] = useState<EmpresaModel[] | []>([]);
    const [empresaId, setEmpresaId] = useState("");
    const [cantidad, setCantidad] = useState("1");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [cargando, setCargando] = useState(true);
    const [enviando, setEnviando] = useState(false);
    const [resultado, setResultado] = useState<unknown>(null);

    useEffect(() => {
        let activo = true;

        const fetchEmpresas = async () => {
            try {
                const data = await getEmpresasActivas();
                if (activo) setEmpresas(data);
            } catch (err: any) {
                if (activo) setError("No se pudieron cargar las empresas");
            } finally {
                if (activo) setLoading(false);
            }
        };

        fetchEmpresas();
        return () => {
            activo = false;
        };
    }, []);

    const grupos = useMemo(
        () => [
            {
                opciones: empresas.map((emp) => ({
                    value: String(emp.id),
                    label: emp.nombre,
                })),
            },
        ],
        [empresas]
    );

    const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);
        setResultado(null);

        if (!empresaId) return setError("Selecciona una empresa");

        try {
            setEnviando(true);
            console.log(empresaId)
            //const data = await solicitarCupon({ empresaId, cantidad: Number(cantidad) });
            //console.log("Respuesta:", data);
            //setResultado(data);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setEnviando(false);
        }
    };

    return (
        <div className="flex flex-col sm:flex-row gap-2">

            <form onSubmit={handleSubmit}>
                <div className="flex-1 min-w-0">
                    <SelectBuscable
                        grupos={grupos}
                        value={empresaId}
                        onChange={setEmpresaId}
                        disabled={loading}
                        placeholder={loading ? "Cargando empresas…" : "Seleccionar empresa…"}
                        placeholderBusqueda="Buscar empresa…"
                        mensajeVacio="No hay empresas con ese nombre"
                    />
                </div>


                <Input />
                <div className="flex gap-2 pt-4 border-t border-gray-200">
                    <button
                        type="submit"
                        disabled={enviando}
                        className="px-4 py-2 rounded-lg bg-[#2183AE] text-white hover:bg-[#1a6a8f] disabled:opacity-50"
                    >
                        {enviando ? "Enviando…" : "Solicitar cupón"}
                    </button>
                </div>



            </form>
        </div>
    );





}