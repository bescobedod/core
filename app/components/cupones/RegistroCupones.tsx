import { useEffect, useState, useMemo } from "react";
import { Brush, Cross, Eraser, Loader2, QrCode, Search, Ticket, X } from "lucide-react";
import { getCupones, getCuponesPorSolicitante, getCuponesPorAprobar, updateCupon } from "@/app/api/CuponApi";
import { Input } from "@/app/ui/input";
import {Cupon} from "@/app/types/CuponesModel"
import { Download, Check } from "lucide-react";
import { Button } from "@/app/ui/button";
import { descargarCupon } from "./DescargarCupon";
import { ModalHistorialCupon, ModalQr } from "./CuponModal";
import { authFetch } from "@/app/utils/auth-fetch";

type HistorialCuponesProps = {
  tipo: string;
};

const celdaCsv = (valor: unknown) => {
  let texto = String(valor ?? "");
  // evita que Excel ejecute texto como fórmula
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replace(/"/g, '""')}"`;
};


const formatoFecha = (fecha: string | Date) =>
  fecha ? new Date(fecha).toLocaleDateString("es-GT", { timeZone: "UTC" }) : "—";

const formatoMonto = new Intl.NumberFormat("es-GT", { style: "currency", currency: "GTQ" });
const FILTROS_VACIOS = { serie: "", numero: "", verificador: "", desde: "", hasta: "", status: "Todos" };

const contiene = (valor: string | null, busqueda: string) =>
  String(valor ?? "").toLowerCase().includes(busqueda.trim().toLowerCase());


export default function RegistroCupones({ tipo }: HistorialCuponesProps) {
  const [cupones, setCupones] = useState<Cupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cuponQr, setCuponQr] = useState<Cupon | null>(null);
  const [cuponHistorial, setCuponHistorial] = useState<Cupon | null>(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [actualizando, setActualizando] = useState<string | null>(null);
  const [errorUpdate, setErrorUpdate] = useState<string | null>(null);
  const [descargando, setDescargando] = useState(false);
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);
  const [filtrosAplicados, setFiltrosAplicados] = useState(FILTROS_VACIOS);
  const filtrados = cupones;
  const [seleccionados, setSeleccionados] = useState<string[]>([]);
  const sePuedeAnular = (c: Cupon) =>
    (tipo === "consulta" || c.propio == true) &&
    (c.status === "PENDIENTE" || c.status === "APROBADO");

  const anulables = cupones.filter(sePuedeAnular).map((c) => String(c.id));

  const todosMarcados =
    anulables.length > 0 && anulables.every((id) => seleccionados.includes(id));

  const alternarSeleccion = (id: string) =>
    setSeleccionados((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const handleActualizar = async (id: string, status: string) => {
    setActualizando(id);
    setErrorUpdate(null);

    try {
      await updateCupon({ id, status });

      // actualiza solo ese cupón en la lista
      setCupones((prev) =>
        prev.map((c) => (String(c.id) === id ? { ...c, status } : c))
      );
    } catch (err) {
      setErrorUpdate(err instanceof Error ? err.message : "No se pudo actualizar el cupón");
    } finally {
      setActualizando(null);
    }
  };

  const consultarCupones = (pagina: number, signal: AbortSignal) =>
    tipo === "aprobador" ? getCuponesPorAprobar(pagina, signal, filtrosAplicados)
      : tipo === "solicitante" ? getCuponesPorSolicitante(pagina, signal, filtrosAplicados)
        : getCupones(pagina, signal, filtrosAplicados);

  const handleDescargar = async () => {
    setDescargando(true);
    setErrorUpdate(null);

    try {
      const { signal } = new AbortController();
      const todos: Cupon[] = [];
      let pagina = 1;
      let paginas = 1;

      do {
        const r = await consultarCupones(pagina, signal);
        todos.push(...r.data);
        paginas = r.totalPages;
        pagina++;
      } while (pagina <= paginas);

      const nombre = (u: Cupon["usuarioA"]) =>
        [u?.first_name, u?.second_last_name].filter(Boolean).join(" ");

      const encabezados = [
        "Serie", "Número", "Verificador", "Monto", "Estatus", "Tipo",
        "Fecha inicio", "Fecha vencimiento", "Solicitante", "Aprobador", "Motivo",
      ];

      const filas = todos.map((c) => [
        c.serie, c.id, c.verificador, Number(c.monto), c.status, c.tipo,
        formatoFecha(c.fecha_inicio), formatoFecha(c.fecha_vencimiento),
        nombre(c.usuarioS), nombre(c.usuarioA), c.motivo,
      ]);

      const csv = [encabezados, ...filas]
        .map((fila) => fila.map(celdaCsv).join(","))
        .join("\r\n");

      // \uFEFF para que Excel muestre bien las tildes
      const url = URL.createObjectURL(
        new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
      );
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `cupones-${new Date().toLocaleDateString("en-CA")}.csv`;
      enlace.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorUpdate(err instanceof Error ? err.message : "No se pudo descargar el archivo");
    } finally {
      setDescargando(false);
    }
  };

  const handleAnularSeleccionados = async () => {
    if (!seleccionados.length) return;
    if (!window.confirm(`¿Anular ${seleccionados.length} cupón(es)?`)) return;

    setActualizando("masivo");
    setErrorUpdate(null);

    const ids = [...seleccionados];
    const resultados = await Promise.allSettled(
      ids.map((id) => updateCupon({ id, status: "DENEGADO" }))
    );

    const exitosos = ids.filter((_, i) => resultados[i].status === "fulfilled");
    const fallidos = ids.filter((_, i) => resultados[i].status === "rejected");

    setCupones((prev) =>
      prev.map((c) =>
        exitosos.includes(String(c.id)) ? { ...c, status: "DENEGADO" } : c
      )
    );
    setSeleccionados(fallidos);

    if (fallidos.length) {
      setErrorUpdate(`No se pudieron anular ${fallidos.length} de ${ids.length} cupones`);
    }
    setActualizando(null);
  };



  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError(null);

    const consultar =
      tipo === "aprobador" ? getCuponesPorAprobar(page, controller.signal, filtrosAplicados)
        : tipo === "solicitante" ? getCuponesPorSolicitante(page, controller.signal, filtrosAplicados)
          : getCupones(page, controller.signal, filtrosAplicados);

    consultar
      .then((r) => {
        if (controller.signal.aborted) return;
        console.log(r.data)
        setCupones(r.data);
        setTotalPages(r.totalPages);
        setTotal(r.total);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();

  }, [page, tipo, filtrosAplicados]);




  const cambiarFiltro = (
    campo: keyof typeof FILTROS_VACIOS,
    valor: string
  ) => {
    setFiltros((prev) => ({
      ...prev,
      [campo]: valor
    }));

    setPage(1);
  };


  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-[#2183AE]" />
      </div>
    );
  }

  if (error) return <p className="text-sm text-red-600">{error}</p>;

  if (cupones.length === 0 && Object.values(filtrosAplicados).every(v => !v)) {
    return (
      <div className="text-center py-8 text-gray-500">
        <Ticket className="h-12 w-12 mx-auto mb-2 opacity-30" />
        <p className="text-sm">No hay cupones solicitados</p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {(["serie", "numero", "verificador"] as const).map((campo) => (
          <label key={campo} className="text-xs text-gray-600">
            {{ serie: "Serie", numero: "Número", verificador: "Verificador" }[campo]}

            <Input
              type={campo === "numero" ? "number" : "text"}
              value={filtros[campo]}
              onChange={(e) => cambiarFiltro(campo, e.target.value)}
            />
          </label>
        ))}
        <label className="text-xs text-gray-600">
          Estatus
          <select
            value={filtros.status}
            onChange={(e) => cambiarFiltro("status", e.target.value)}
            className="w-full h-9 rounded-md border border-gray-300 px-3 text-sm"
          >
            <option value="">Todos</option>
            <option value="PENDIENTE">PENDIENTE</option>
            <option value="APROBADO">APROBADO</option>
            <option value="DENEGADO">DENEGADO</option>
            <option value="CANJEADO">CANJEADO</option>
          </select>

        </label>
        <label className="text-xs text-gray-600">
          Desde
          <Input type="date" value={filtros.desde} onChange={(e) => cambiarFiltro("desde", e.target.value)} />
        </label>
        <label className="text-xs text-gray-600">
          Hasta
          <Input type="date" value={filtros.hasta} onChange={(e) => cambiarFiltro("hasta", e.target.value)} />
        </label>
        <button
          type="button"
          onClick={() => {
            setPage(1);
            setFiltrosAplicados({ ...filtros });
          }}
          className="self-end h-9 px-3 flex items-center justify-center gap-2 rounded-md bg-[#2183AE] text-white text-sm hover:bg-[#176b91] transition-colors"
        >
          <Search className="h-4 w-4" />
          Buscar
        </button>
        <button
          type="button"
          onClick={() => {
            setFiltros(FILTROS_VACIOS);
            setFiltrosAplicados(FILTROS_VACIOS);
            setPage(1);
          }}
          className="self-end h-9 px-3 flex items-center justify-center gap-2 text-sm text-[#2183AE] hover:underline"
        >
          <Eraser className="h-4 w-4" />
          Limpiar filtros
        </button>
        <button
          type="button"
          onClick={handleDescargar}
          disabled={descargando || total === 0}
          className="self-end h-9 px-3 flex items-center justify-center gap-2 rounded-md border border-[#2183AE] text-[#2183AE] text-sm hover:bg-[#2183AE] hover:text-white transition-colors disabled:opacity-50"
        >
          {descargando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Descargar
        </button>
        {errorUpdate && <p className="text-sm text-red-600">{errorUpdate}</p>}
        <Button
          type="button"
          size="sm"
          disabled={!seleccionados.length || actualizando !== null}
          onClick={handleAnularSeleccionados}
          className="border border-red-600 bg-red-600 text-white hover:bg-white hover:text-red-600"
        >
          {actualizando === "masivo" && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
          Anular seleccionados ({seleccionados.length})
        </Button>
        {anulables.length > 0 && (
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={todosMarcados}
              disabled={actualizando !== null}
              onChange={() => setSeleccionados(todosMarcados ? [] : anulables)}
              className="h-4 w-4 accent-red-600"
            />
            Seleccionar todos ({anulables.length})
          </label>
        )}


      </div>

      <p className="text-xs text-gray-500">
        Mostrando {filtrados.length} de {cupones.length}
      </p>

      <div className="space-y-2 max-h-[60vh] overflow-y-auto">
        {filtrados.length === 0 && (
          <p className="text-sm text-center text-gray-500 py-8">
            Ningún cupón coincide con los filtros
          </p>
        )}

        {filtrados.map((cupon) => (
          <div key={cupon.id} className="flex items-center justify-between gap-3 bg-gray-50 rounded-lg p-3">
            <div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="text-gray-500">Serie:</dt>
                <dd className="font-medium text-gray-900">{cupon.serie}</dd>

                <dt className="text-gray-500">Número:</dt>
                <dd className="font-medium text-gray-900">{cupon.numero}</dd>

                <dt className="text-gray-500">Verificador:</dt>
                <dd className="font-medium text-gray-900 font-mono break-all">
                  {cupon.verificador}
                </dd>
              </dl>




              <p className="text-xs text-gray-600">
                Vigencia: {formatoFecha(cupon.fecha_inicio)} al {formatoFecha(cupon.fecha_vencimiento)}
              </p>
              {cupon.tipo === "INTERNO" && (
                <>
                  <p className="text-xs text-gray-600">
                    Solicitante: {`${cupon.usuarioS?.first_name || ''} ${cupon.usuarioS?.second_last_name || ''}`.trim() || cupon.solicitante}
                  </p>

                  <p className="text-xs text-gray-600">
                    Aprobador: {`${cupon.usuarioA?.first_name || ''} ${cupon.usuarioA?.second_last_name || ''}`.trim() || cupon.aprobador}
                  </p>
                </>
              )}

              {cupon.tipo !== "INTERNO" && (
                <p className="text-xs text-gray-600">
                  Solicitante: {`${cupon.usuarioS?.first_name || ''} ${cupon.usuarioS?.second_last_name || ''}`.trim() || 'N/A'}
                </p>
              )}


              <p className="text-xs text-gray-600">Motivo: {cupon.motivo}</p>
              <p className="text-xs text-gray-600">tipo: {cupon.tipo}</p>
            </div>
            <div className="text-right">
              <div className="flex flex-col items-end gap-2">
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">
                    {formatoMonto.format(Number(cupon.monto))}
                  </p>
                  <span className="text-xs font-medium text-[#2183AE]">
                    {cupon.status}
                  </span>
                </div>

                {cupon.status === "APROBADO" && cupon.propio && (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => descargarCupon(cupon)}
                      aria-label={`Descargar cupón ${cupon.serie}-${cupon.numero}`}
                      title="Descargar cupón"
                      className="border border-[#2183AE] bg-[#2183AE] text-white hover:bg-white hover:text-[#2183AE]"
                    >
                      <Download className="h-4 w-4" />
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setCuponQr(cupon)}
                      aria-label={`Ver QR del cupón ${cupon.serie}-${cupon.numero}`}
                      title="Ver QR"
                      className="border border-[#2183AE] bg-[#2183AE] text-white hover:bg-white hover:text-[#2183AE]"
                    >
                      <QrCode className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                {tipo === "aprobador" && cupon.status === "PENDIENTE" && (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={actualizando !== null}
                      onClick={() => handleActualizar(String(cupon.id), "APROBADO")}
                      className="border border-green-600 bg-green-600 text-white hover:bg-white hover:text-green-600"
                    >
                      {actualizando === String(cupon.id) ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Check className="mr-1 h-4 w-4" />
                      )}
                      Aprobar
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      disabled={actualizando !== null}
                      onClick={() => handleActualizar(String(cupon.id), "DENEGADO")}
                      className="border border-red-600 bg-red-600 text-white hover:bg-white hover:text-red-600"
                    >
                      {actualizando === String(cupon.id) ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <X className="mr-1 h-4 w-4" />
                      )}
                      Denegar
                    </Button>
                  </div>
                )}

                {(tipo === "consulta" || cupon.propio === true) &&
                  (cupon.status === "PENDIENTE" || cupon.status === "APROBADO") && (
                    <input
                      type="checkbox"
                      checked={seleccionados.includes(String(cupon.id))}
                      onChange={() => alternarSeleccion(String(cupon.id))}
                      aria-label={`Seleccionar cupón ${cupon.serie}-${cupon.id}`}
                      className="h-4 w-4 accent-red-600"
                    />
                  )}

                {(cupon.status === "CANJEADO" || cupon.status === "DENEGADO") && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={actualizando !== null}
                    onClick={() => handleActualizar(String(cupon.id), "PENDIENTE")}
                    className="border border-green-600 bg-green-600 text-white hover:bg-white hover:text-green-600"
                  >
                    {actualizando === String(cupon.id) ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="mr-1 h-4 w-4" />
                    )}
                    Restaurar
                  </Button>
                )}

                <div>
                  <ModalHistorialCupon cuponId={cupon.id} />
                </div>
              </div>

            </div>

          </div>
        ))}
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-gray-200">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => setPage((p) => p - 1)}
        >
          Anterior
        </Button>

        <span className="text-xs text-gray-600">
          Página {page} de {totalPages} ({total} cupones)
        </span>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          Siguiente
        </Button>
      </div>

      {cuponQr && (
        <ModalQr
          titulo={`QR cupón ${cuponQr.serie}-${cuponQr.id}`}
          obtenerUrl={async (signal) => {
            const res = await authFetch(`/cupones/wallet/${cuponQr.id}`, { signal });
            if (!res.ok) throw new Error();
            const data = await res.json();
            return data.url;
          }}
          onCerrar={() => setCuponQr(null)}
        />
      )}

    </div>
  );
}