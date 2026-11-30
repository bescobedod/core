"use client";

import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Star, Loader2, Store, Package, ChevronDown, ChevronUp, Search, Inbox, AlertCircle, FileText, Truck, Info } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { getAllMenus } from "../api/MenuApi";
import { getMiDivision } from "../api/UserApi";
import {
  cancelarPedidoEspecial,
  descargarExcelReporteDetalleEspecial,
  descargarExcelReporteEnTransitoEspecial,
  getPedidosEspeciales,
  previsualizarReporteDetalleEspecial,
  previsualizarReporteEnTransitoEspecial,
} from "../api/PedidoEspecialApi";
import { EstadoPedidoEspecial, Paginacion, PedidoEspecial } from "../types/PedidoEspecialModel";
import { NivelPermisoMenu } from "../types/MenuModel";
import { FormatoReporte } from "../api/PedidoPosApi";
import { ResumenRutaPreviewModal } from "./PedidosPolloView";
import { CancelarPedidoModal, BotonCancelarPedido, PedidoCancelacion } from "./CancelarPedidoModal";
import { ReporteParametrosModal, FormatoReporteModal, ParametrosReporte } from "./ReporteParametrosModal";
import {
  BannerMensaje,
  ComentarioPedido,
  ESTADO_ESPECIAL_CFG,
  EntregaPlaceholder,
  EstadoEspecialBadge,
  ControlesPaginacion,
  fechaManana,
  formatearFechaCorta,
} from "./PedidoEspecialComun";

// Vista de CONSULTA de los pedidos especiales. El despacho (stock, asignación,
// transporte, envío a SAP, ticket, resumen de ruta y QRs) se hace en Pedidos
// de Pollo, junto a las tiendas de la ruta. La autorización, en Autorizar
// Pedidos Especiales.

const TODOS_LOS_ESTADOS: EstadoPedidoEspecial[] = [
  "PENDIENTE_APROBACION",
  "RECHAZADO",
  "RECIBIDO",
  "VALIDADO",
  "ERROR_ENVIO_SAP",
  "EN_TRANSITO",
  "ENTREGADO",
  "ENTREGADO_PARCIAL",
  "CANCELADO",
];

// Estados en los que el pedido ya tiene cantidades asignadas.
const ESTADOS_CON_ASIGNACION = ["VALIDADO", "ERROR_ENVIO_SAP", "EN_TRANSITO", "ENTREGADO", "ENTREGADO_PARCIAL"];

interface FiltrosAplicados {
  estado: string;
  fecha: string;
}

interface OpcionEstado {
  id: string;
  label: string;
  estados: EstadoPedidoEspecial[];
}

const OPCIONES_ESTADO: OpcionEstado[] = [
  { id: "todos", label: "Todos", estados: TODOS_LOS_ESTADOS },
  ...TODOS_LOS_ESTADOS.map((estado) => ({ id: estado, label: ESTADO_ESPECIAL_CFG[estado].label, estados: [estado] })),
];

// Botones "Generar Reporte" y "Pedidos en tránsito", con los mismos modales
// de Pollo, pero solo con pedidos especiales. mostrarDivision = false para
// 'lectura_division' (el backend usa siempre la división del usuario).
function ReportesEspeciales({ fecha, mostrarDivision }: { fecha: string; mostrarDivision: boolean }) {
  const [showParametros, setShowParametros] = useState(false);
  const [showFormatoEnTransito, setShowFormatoEnTransito] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reporte, setReporte] = useState<{ url: string; titulo: string } | null>(null);

  const handleGenerar = async (parametros: ParametrosReporte) => {
    setCargando(true);
    setError(null);

    try {
      const fechaReporte = parametros.fechaDesde ?? fecha;
      const esRango = !!parametros.fechaHasta && parametros.fechaHasta > fechaReporte;
      const opciones = {
        division: parametros.division,
        muelles: parametros.muelles,
        fechaHasta: parametros.fechaHasta,
        productos: parametros.productos,
      };

      if (parametros.formato === "excel") {
        await descargarExcelReporteDetalleEspecial(fechaReporte, opciones);
      } else {
        const url = await previsualizarReporteDetalleEspecial(fechaReporte, opciones);
        setReporte({ url, titulo: esRango ? "Detalle de Pedidos Especiales por Rango de Fechas" : "Detalle de Pedidos Especiales por Tienda" });
      }

      setShowParametros(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al generar el reporte");
    } finally {
      setCargando(false);
    }
  };

  const handleEnTransito = async (formato: FormatoReporte) => {
    setCargando(true);
    setError(null);

    try {
      if (formato === "excel") {
        await descargarExcelReporteEnTransitoEspecial();
      } else {
        setReporte({ url: await previsualizarReporteEnTransitoEspecial(), titulo: "Pedidos en Tránsito — Pedidos especiales" });
      }

      setShowFormatoEnTransito(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al generar el reporte");
    } finally {
      setCargando(false);
    }
  };

  const cerrarReporte = () => {
    if (reporte) window.URL.revokeObjectURL(reporte.url);
    setReporte(null);
  };

  return (
    <>
      <Button onClick={() => { setError(null); setShowParametros(true); }} disabled={!fecha} variant="outline" size="sm">
        <FileText size={14} className="mr-1.5" />
        Generar Reporte
      </Button>
      <Button onClick={() => { setError(null); setShowFormatoEnTransito(true); }} variant="outline" size="sm">
        <Truck size={14} className="mr-1.5" />
        Pedidos en tránsito
      </Button>

      {showParametros && (
        <ReporteParametrosModal
          tipoPedido="POLLO"
          fecha={fecha}
          mostrarDivision={mostrarDivision}
          cargando={cargando}
          error={error}
          onGenerar={handleGenerar}
          onClose={() => setShowParametros(false)}
        />
      )}

      {showFormatoEnTransito && (
        <FormatoReporteModal
          titulo="Pedidos especiales en tránsito"
          cargando={cargando}
          error={error}
          onElegir={handleEnTransito}
          onClose={() => setShowFormatoEnTransito(false)}
        />
      )}

      {reporte && <ResumenRutaPreviewModal url={reporte.url} onClose={cerrarReporte} titulo={reporte.titulo} />}
    </>
  );
}

function TarjetaPedido({ pedido, onCancelar }: { pedido: PedidoEspecial; onCancelar?: (pedido: PedidoCancelacion) => void }) {
  const [abierta, setAbierta] = useState(false);
  const asignado = ESTADOS_CON_ASIGNACION.includes(pedido.estado);

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setAbierta((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        <span className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0">
          <Store size={14} className="text-gray-500" />
        </span>
        <span className="text-sm text-gray-700 flex-1 min-w-0 truncate">{pedido.nombre_tienda}</span>
        <span className="text-xs text-gray-400 shrink-0 hidden sm:inline">{pedido.numero_pedido}</span>
        <EstadoEspecialBadge estado={pedido.estado} />
        <span className="text-xs text-gray-400 shrink-0 hidden sm:inline">{pedido.items.length} ítems</span>
        {abierta ? <ChevronUp size={15} className="text-gray-400 shrink-0" /> : <ChevronDown size={15} className="text-gray-400 shrink-0" />}
      </button>
      <AnimatePresence>
        {abierta && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden bg-white"
          >
            <div className="px-4 sm:px-6 pt-3 text-xs text-gray-500 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                Pedido: <span className="font-medium text-gray-700">{pedido.numero_pedido}</span>
              </span>
              <span>
                Entrega: <span className="font-medium text-gray-700">{formatearFechaCorta(pedido.fecha_requerida)}</span>
              </span>
              {pedido.division && <span>División {pedido.division}</span>}
              <span>
                Ruta: <span className="font-medium text-gray-700">{pedido.nombre_ruta || "Sin ruta"}</span>
              </span>
              {pedido.sap_docnum && <span>Traslado SAP #{pedido.sap_docnum}</span>}
              <span className="sm:hidden">{pedido.items.length} ítems</span>
              {onCancelar && (
                <span className="ml-auto">
                  <BotonCancelarPedido
                    pedido={{
                      pedido_id: pedido.id,
                      numero_pedido: pedido.numero_pedido,
                      nombre_tienda: pedido.nombre_tienda,
                      estado: pedido.estado,
                      etiqueta: "Pedido especial",
                      esEspecial: true,
                    }}
                    onClick={onCancelar}
                  />
                </span>
              )}
            </div>

            <div className="px-3 pt-3 space-y-3">
              <ComentarioPedido comentario={pedido.comentario} />

              {pedido.estado === "RECHAZADO" && (
                <div className="bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-red-700">Motivo del rechazo</p>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{pedido.motivo_rechazo}</p>
                </div>
              )}
            </div>

            <div className="space-y-1.5 px-3 py-3">
              {asignado && (
                <div className="flex justify-end gap-6 px-3 text-[11px] uppercase tracking-wide text-gray-400">
                  <span>Solicitado</span>
                  <span>Asignado</span>
                </div>
              )}
              {pedido.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-gray-50">
                  <div className="flex items-start gap-3 min-w-0">
                    <Package size={14} className="text-sky-500 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm text-gray-800">{item.descripcion_producto}</p>
                      <p className="text-xs text-gray-400">
                        {item.codigo_producto} · {item.unidad_medida}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-6 text-sm tabular-nums shrink-0">
                    <span className="text-gray-600 w-16 text-right">{item.cantidad_solicitada}</span>
                    {asignado && <span className="text-gray-800 w-16 text-right">{item.cantidad_asignada}</span>}
                  </div>
                </div>
              ))}

              <EntregaPlaceholder />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// division solo se usa para el texto del encabezado: el filtro real lo aplica el backend.
// puedeCancelar: solo 'lectura_division', como en Pollo (el backend también lo valida).
function PedidosEspecialesConsulta({ division, puedeCancelar }: { division?: "1" | "2"; puedeCancelar: boolean }) {
  const [estadoElegido, setEstadoElegido] = useState("todos");
  // Por defecto la fecha de mañana (hoy + 1), cada vez que se carga la vista.
  const [fechaElegida, setFechaElegida] = useState(fechaManana);
  // Filtros con los que se hizo la última búsqueda: al cambiar de página se
  // usan estos, no lo que se esté editando en los campos.
  const [aplicados, setAplicados] = useState<FiltrosAplicados>({ estado: "todos", fecha: "" });
  const [pedidos, setPedidos] = useState<PedidoEspecial[]>([]);
  const [paginacion, setPaginacion] = useState<Paginacion>({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  // No se busca nada hasta que se presiona Buscar.
  const [cargando, setCargando] = useState(false);
  const [yaBusco, setYaBusco] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pedidoCancelacion, setPedidoCancelacion] = useState<PedidoCancelacion | null>(null);

  const cargar = useCallback(async (pagina: number, filtros: FiltrosAplicados) => {
    setCargando(true);
    setError(null);

    try {
      const resultado = await getPedidosEspeciales({
        estados: OPCIONES_ESTADO.find((o) => o.id === filtros.estado)?.estados,
        fechaDesde: filtros.fecha || undefined,
        fechaHasta: filtros.fecha || undefined,
        page: pagina,
      });

      setPedidos(resultado.pedidos);
      setPaginacion(resultado.paginacion);
      setYaBusco(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al obtener los pedidos");
    } finally {
      setCargando(false);
    }
  }, []);

  const handleBuscar = () => {
    const filtros = { estado: estadoElegido, fecha: fechaElegida };
    setAplicados(filtros);
    cargar(1, filtros);
  };

  return (
    <div className="py-4 sm:py-6 lg:py-2 px-2 sm:px-4">
      <div className="mb-6 bg-gradient-to-r from-[#2183AE] to-[#1a6a8f] rounded-2xl shadow-lg p-6 text-white">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm shrink-0">
            <Star className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-white text-lg font-semibold leading-tight">Pedidos Especiales</h2>
            <p className="text-sm text-white/90 mt-0.5">
              {division
                ? `Consulta de los pedidos especiales de las tiendas de tu división (División ${division})`
                : "Consulta de los pedidos especiales"}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-sky-50 border border-sky-100 rounded-xl px-4 py-2.5 mb-4 flex items-start gap-2">
        <Info size={15} className="text-sky-600 shrink-0 mt-0.5" />
        <p className="text-xs text-sky-800">
          Los pedidos especiales autorizados se despachan en <strong>Pedidos de Pollo</strong>, junto a las tiendas de su ruta.
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-5">
        <h3 className="text-sm font-medium text-gray-800 mb-4 flex items-center gap-1.5">
          <Search size={15} className="text-gray-400" /> Elige los pedidos a consultar
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div className="sm:col-span-2">
            <Label className="text-xs text-gray-700 mb-1.5 block">Estado</Label>
            <select
              value={estadoElegido}
              onChange={(e) => setEstadoElegido(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2183AE] focus:border-transparent"
            >
              {OPCIONES_ESTADO.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label className="text-xs text-gray-700 mb-1.5 block">Fecha requerida</Label>
            <Input type="date" value={fechaElegida} onChange={(e) => setFechaElegida(e.target.value)} className="h-9 text-xs" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-4">
          <Button onClick={handleBuscar} disabled={cargando || !fechaElegida} variant="submit" size="sm">
            {cargando ? <Loader2 size={14} className="animate-spin mr-1.5" /> : null}
            Buscar
          </Button>
          <ReportesEspeciales fecha={fechaElegida} mostrarDivision={!division} />
        </div>

        {error && (
          <p className="text-xs text-red-600 mb-3 flex items-center gap-1">
            <AlertCircle size={12} /> {error}
          </p>
        )}

        {cargando ? (
          <div className="flex items-center justify-center gap-2 text-sm text-gray-400 py-8">
            <Loader2 size={18} className="animate-spin" /> Cargando pedidos…
          </div>
        ) : !yaBusco ? (
          <p className="text-xs text-gray-400">Presiona Buscar para ver los pedidos.</p>
        ) : pedidos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center border border-gray-100 rounded-xl">
            <Inbox size={22} className="text-gray-300 mb-2" />
            <p className="text-sm text-gray-400">No hay pedidos especiales con esos filtros.</p>
          </div>
        ) : (
          <div className="mb-2">
            <p className="text-xs text-gray-400 mb-2">
              {paginacion.total} pedido{paginacion.total !== 1 ? "s" : ""} encontrado{paginacion.total !== 1 ? "s" : ""}
            </p>
            <div className="space-y-2">
              {pedidos.map((pedido) => (
                <TarjetaPedido key={pedido.id} pedido={pedido} onCancelar={puedeCancelar ? setPedidoCancelacion : undefined} />
              ))}
            </div>
          </div>
        )}

        <ControlesPaginacion paginacion={paginacion} cargando={cargando} onCambiar={(pagina) => cargar(pagina, aplicados)} />
      </div>

      <CancelarPedidoModal
        pedido={pedidoCancelacion}
        cancelar={cancelarPedidoEspecial}
        onClose={() => setPedidoCancelacion(null)}
        onCancelado={() => cargar(paginacion.page, aplicados)}
      />
    </div>
  );
}

// Con 'lectura_division' (asistente de división) solo ve los pedidos de las
// tiendas de su división y puede cancelar los recibidos, como en Pollo; los
// demás niveles solo consultan.
export function PedidosEspecialesView() {
  const [nivelPermiso, setNivelPermiso] = useState<NivelPermisoMenu>("escritura");
  const [division, setDivision] = useState<"1" | "2" | undefined>(undefined);
  const [cargandoPermiso, setCargandoPermiso] = useState(true);
  const [errorDivision, setErrorDivision] = useState<string | null>(null);

  useEffect(() => {
    getAllMenus()
      .then(async (menus) => {
        const nivel = menus.find((m) => m.nombre_menu === "PedidosEspecialesView")?.nivel_permiso || "escritura";
        setNivelPermiso(nivel);

        if (nivel === "lectura_division") {
          const { division: miDivision } = await getMiDivision();
          if (miDivision === 1 || miDivision === 2) setDivision(String(miDivision) as "1" | "2");
          else setErrorDivision("Tu usuario no tiene una división asignada.");
        }
      })
      .catch(() => setNivelPermiso("escritura"))
      .finally(() => setCargandoPermiso(false));
  }, []);

  if (cargandoPermiso) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 text-[#2183AE] animate-spin" />
      </div>
    );
  }

  if (errorDivision) {
    return (
      <div className="py-6 px-4">
        <BannerMensaje tipo="error" texto={errorDivision} />
      </div>
    );
  }

  return <PedidosEspecialesConsulta division={division} puedeCancelar={nivelPermiso === "lectura_division"} />;
}
