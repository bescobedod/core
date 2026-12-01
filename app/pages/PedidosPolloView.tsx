import { useState, useEffect, useMemo, ReactNode } from "react";
import {
  ChevronDown, ChevronUp,
  Truck, Store,
  ShoppingCart,
  XIcon,
  Package,
  Loader2,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Scale,
  ListOrdered,
  Save,
  Lock,
  Unlock,
  Anchor,
  User,
  Pencil,
  Check,
  Send,
  FileText,
  QrCode,
  Star,
} from "lucide-react";
import { format, addDays } from "date-fns";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { motion, AnimatePresence } from "motion/react";
import { previsualizarTicketPollo, firmarTicketPollo, previsualizarResumenRutaPollo, previsualizarQrsRutaPollo, previsualizarReporteDetallePollo, previsualizarReporteEnTransitoPollo, descargarExcelReporteDetallePollo, descargarExcelReporteEnTransitoPollo, FormatoReporte } from "../api/PedidoPosApi";
import { ReporteParametrosModal, FormatoReporteModal, ParametrosReporte } from "./ReporteParametrosModal";
import { CambiarFechaPedidoModal, BotonCambiarFecha, PedidoCambioFecha } from "./CambiarFechaPedidoModal";
import {
  getPedidosPolloIntegrado,
  getComparativoIntegrado,
  guardarAsignacionIntegrada,
  enviarPolloIntegrado,
  trasladarPilotoIntegrado,
  esCliente,
  clientePendiente,
  esEspecial,
  especialPendiente,
} from "../api/PedidosPolloIntegradoApi";
import { getResumenRutasEspecial } from "../api/PedidoEspecialApi";
import { ComentarioPedido } from "./PedidoEspecialComun";
import { rechazarPedidoRutaArtesano, getResumenRutasArtesano, previsualizarReporteDetalleArtesano, descargarExcelReporteDetalleArtesano, ClienteRutaArtesano } from "../api/PedidoArtesanoRutaApi";
import { CancelarPedidoModal, BotonCancelarPedido, PedidoCancelacion } from "./CancelarPedidoModal";
import { RechazarModal as RechazarClienteModal } from "./ComponentesEnvioArtesano";
import { SelectBuscable } from "../ui/select-buscable";
import { getMapaSedes, MapaSedes } from "../api/SedeTransporteApi";
import { gruposPilotos, gruposCamiones, SedeDespacho } from "./transporteOpciones";
import { PedidoPosRuta, PedidoPosTienda } from "../types/PedidoPosModel";
import { ComparativoStockItem } from "../types/StockModel";
import { GrupoArticuloFifo } from "../types/AsignacionModel";
import { getPilotos, getAsignacionesTransporte, asignarTransporte } from "../api/TrasporteApi";
import { getAllCamiones } from "../api/CamionApi";
import { PilotoUsuario, AsignacionTransporte } from "../types/TransporteModel";
import { CamionModel } from "../types/CamionModel";
import {
  getRutasPollo,
  getMuelleUsuario,
  getCandadoActivo,
  tomarCandado,
  liberarCandado,
} from "../api/RutaPolloApi";
import { RutaPollo, MuelleUsuario, CandadoRutaPollo } from "../types/RutaPolloModel";
import { getAllMenus } from "../api/MenuApi";
import { NivelPermisoMenu } from "../types/MenuModel";
import { PedidosPolloLecturaView } from "./PedidosPolloLecturaView";

function nombrePiloto(p: PilotoUsuario) {
  return [p.first_name, p.second_name, p.first_last_name, p.second_last_name].filter(Boolean).join(" ");
}

export function estadoItemStock(item: ComparativoStockItem): "ok" | "parcial" | "sin_stock" | "no_encontrado" {
  if (!item.encontrado_en_sap) return "no_encontrado";
  if (item.diferencia >= 0) return "ok";
  if (item.stock_disponible > 0) return "parcial";
  return "sin_stock";
}

export const ESTADO_STOCK_CFG = {
  ok:            { label: "Cubierto",        chip: "bg-green-50 text-green-700 border-green-200",  icon: <CheckCircle2 size={13} /> },
  parcial:       { label: "Parcial",         chip: "bg-amber-50 text-amber-700 border-amber-200",  icon: <AlertTriangle size={13} /> },
  sin_stock:     { label: "Sin stock",       chip: "bg-red-50 text-red-700 border-red-200",        icon: <XCircle size={13} /> },
  no_encontrado: { label: "No existe en SAP", chip: "bg-gray-100 text-gray-500 border-gray-200",    icon: <AlertCircle size={13} /> },
};

// Estados desde los que ya tiene sentido generar el QR: cualquiera que
// implique que la transferencia ya se envió a SAP (EN_TRANSITO en adelante),
// no solo mientras va en camino — sigue siendo útil aunque ya esté
// entregado, parcial, o mixto entre tiendas.
const ESTADOS_CON_QR = ["EN_TRANSITO", "ENTREGADO", "ENTREGADO_PARCIAL", "MIXTO"];

// Última sede elegida en este navegador (usuarios con más de una sede).
const CLAVE_SEDE_POLLO = "pedidosPollo.sede";

const ESTADO_PEDIDO_CFG: Record<string, { label: string; chip: string; icon: ReactNode }> = {
  PENDIENTE_ENRIQUECIMIENTO: { label: "Pendiente enriquecimiento", chip: "bg-gray-100 text-gray-500 border-gray-200", icon: <AlertCircle size={12} /> },
  RECIBIDO:       { label: "Recibido",       chip: "bg-gray-100 text-gray-600 border-gray-200",   icon: <CheckCircle2 size={12} /> },
  VALIDADO:       { label: "Validado",       chip: "bg-amber-50 text-amber-700 border-amber-200", icon: <CheckCircle2 size={12} /> },
  EN_TRANSITO:    { label: "En tránsito",    chip: "bg-green-50 text-green-700 border-green-200", icon: <Truck size={12} /> },
  ERROR_ENVIO_SAP: { label: "Error al enviar", chip: "bg-red-50 text-red-700 border-red-200",       icon: <XCircle size={12} /> },
  SIN_STOCK:      { label: "Sin stock",      chip: "bg-red-50 text-red-700 border-red-200",       icon: <XCircle size={12} /> },
  MIXTO:          { label: "Mixto",          chip: "bg-purple-50 text-purple-700 border-purple-200", icon: <AlertTriangle size={12} /> },
};

function EstadoPedidoBadge({ estado }: { estado: string }) {
  const cfg = ESTADO_PEDIDO_CFG[estado] || { label: estado, chip: "bg-gray-100 text-gray-500 border-gray-200", icon: <AlertCircle size={12} /> };
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${cfg.chip}`}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

interface TicketPreviewModalProps {
  ticketUrl: string;
  puedeFirmar: boolean;
  firmando: boolean;
  firmado: boolean;
  error: string | null;
  onClose: () => void;
  onFirmar: () => void;
}

export function TicketPreviewModal({ ticketUrl, puedeFirmar, firmando, firmado, error, onClose, onFirmar }: TicketPreviewModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
          <h3 className="text-base font-semibold text-gray-900">Ticket de traslado</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-400">
            <XIcon size={18} />
          </button>
        </div>

        <div className="flex-1 min-h-0 bg-gray-100">
          <iframe src={ticketUrl} title="Vista previa del ticket" className="w-full h-full border-0" style={{ minHeight: "60vh" }} />
        </div>

        {firmado ? (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center gap-2 bg-green-50 shrink-0">
            <CheckCircle2 size={16} className="text-green-600" />
            <p className="text-sm text-green-700">Ticket firmado y enviado.</p>
          </div>
        ) : !puedeFirmar ? (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-2 shrink-0">
            <p className="text-xs text-gray-400">Esta ruta ya no está en tránsito — el ticket queda solo para consulta.</p>
            <Button onClick={onClose} variant="cancel" size="sm">Cerrar</Button>
          </div>
        ) : (
          <div className="px-6 py-4 border-t border-gray-100 shrink-0">
            {error && <p className="text-xs text-red-600 mb-2">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button onClick={onClose} variant="cancel" size="sm" disabled={firmando}>Cerrar</Button>
              <Button onClick={onFirmar} disabled={firmando} size="sm" variant="success">
                {firmando ? <Loader2 size={14} className="animate-spin mr-1.5" /> : <Check size={14} className="mr-1.5" />}
                Firmar y enviar Ticket
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface ResumenRutaPreviewModalProps {
  url: string;
  onClose: () => void;
  titulo?: string;
}

export function ResumenRutaPreviewModal({ url, onClose, titulo = "Resumen de ruta" }: ResumenRutaPreviewModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
          <h3 className="text-base font-semibold text-gray-900">{titulo}</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-400">
            <XIcon size={18} />
          </button>
        </div>
        <div className="flex-1 min-h-0 bg-gray-100">
          <iframe src={url} title="Vista previa del resumen de ruta" className="w-full h-full border-0" style={{ minHeight: "70vh" }} />
        </div>
        <div className="px-6 py-3 border-t border-gray-100 flex justify-end shrink-0">
          <Button onClick={onClose} variant="cancel" size="sm">Cerrar</Button>
        </div>
      </div>
    </div>
  );
}

export function calcularAsignacionFifo(ruta: PedidoPosRuta, comparativo: ComparativoStockItem[]): GrupoArticuloFifo[] {
  const stockPorCodigo = new Map(comparativo.map(c => [c.codigo_producto, c]));
  const gruposMap = new Map<string, GrupoArticuloFifo>();

  for (const tienda of ruta.tiendas) {
    // Los clientes que ya salieron o se entregaron no se vuelven a asignar.
    if (esCliente(tienda) && !clientePendiente(tienda)) continue;
    // Igual con los pedidos especiales que ya se enviaron a SAP.
    if (esEspecial(tienda) && !especialPendiente(tienda)) continue;

    for (const item of tienda.items) {
      if (!item.codigo_producto) continue;

      if (!gruposMap.has(item.codigo_producto)) {
        const stockInfo = stockPorCodigo.get(item.codigo_producto);
        gruposMap.set(item.codigo_producto, {
          codigo_producto: item.codigo_producto,
          descripcion_producto: item.descripcion_producto,
          unidad_medida: item.unidad_medida,
          stock_original: stockInfo ? stockInfo.stock_disponible : 0,
          encontrado_en_sap: stockInfo ? stockInfo.encontrado_en_sap : false,
          lineas: []
        });
      }

      gruposMap.get(item.codigo_producto)!.lineas.push({
        detalle_id: item.id,
        codigo_producto: item.codigo_producto,
        descripcion_producto: item.descripcion_producto,
        unidad_medida: item.unidad_medida,
        numero_pedido: tienda.numero_pedido,
        nombre_tienda: tienda.nombre_tienda || tienda.codigo_tienda || "Tienda sin identificar",
        fecha_pedido: tienda.fecha_pedido,
        hora_pedido: tienda.hora_pedido,
        cantidad_solicitada: Number(item.cantidad_solicitada),
        cantidad_asignada: 0,
        ajustado_manual: false,
        origen: tienda.origen ?? "TIENDA",
        // Unidades de SAP por unidad del pedido: solo los clientes lo traen (lasaña: 4); las tiendas son 1.
        factor: item.unidades_sap ?? 1,
      });
    }
  }

  const grupos = Array.from(gruposMap.values());

  for (const grupo of grupos) {
    grupo.lineas.sort((a, b) => {
      const fechaCmp = a.fecha_pedido.localeCompare(b.fecha_pedido);
      if (fechaCmp !== 0) return fechaCmp;
      return (a.hora_pedido || "").localeCompare(b.hora_pedido || "");
    });

    let restante = grupo.stock_original;
    for (const linea of grupo.lineas) {
      const factor = linea.factor ?? 1;

      if (factor === 1) {
        const asignar = Math.max(0, Math.min(linea.cantidad_solicitada, restante));
        linea.cantidad_asignada = asignar;
        restante -= asignar;
      } else {
        // El stock está en unidades de SAP: la línea se asigna en unidades enteras de su pedido.
        const asignar = Math.max(0, Math.min(linea.cantidad_solicitada, Math.floor(restante / factor)));
        linea.cantidad_asignada = asignar;
        restante -= asignar * factor;
      }
    }
  }

  return grupos;
}

function estadoGrupoFifo(grupo: GrupoArticuloFifo): "ok" | "parcial" | "sin_stock" | "no_encontrado" {
  if (!grupo.encontrado_en_sap) return "no_encontrado";
  const totalSolicitado = grupo.lineas.reduce((s, l) => s + l.cantidad_solicitada * (l.factor ?? 1), 0);
  const totalAsignado = grupo.lineas.reduce((s, l) => s + l.cantidad_asignada * (l.factor ?? 1), 0);
  if (totalAsignado >= totalSolicitado) return "ok";
  if (totalAsignado > 0) return "parcial";
  return "sin_stock";
}

interface TransporteSectionProps {
  ruta: PedidoPosRuta;
  fecha: string;
  puedeEditar: boolean;
  camiones: CamionModel[];
  pilotos: PilotoUsuario[];
  asignacionesDelDia: AsignacionTransporte[];
  sede: SedeDespacho;
  mapaSedes: MapaSedes | null;
  onAsignado: (rutaId: string, camionId: string, camionPlaca: string, pilotoId: number, pilotoNombre: string) => void;
}

export function TransporteSection({ ruta, fecha, puedeEditar, camiones, pilotos, asignacionesDelDia, sede, mapaSedes, onAsignado }: TransporteSectionProps) {
  const [editando, setEditando] = useState(false);
  const [camionId, setCamionId] = useState(ruta.camion_id || "");
  const [pilotoId, setPilotoId] = useState(ruta.piloto_id ? String(ruta.piloto_id) : "");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tieneAsignacion = !!ruta.camion_placa && !!ruta.piloto_nombre;

  const camionesTomados = new Set(
    asignacionesDelDia.filter(a => a.ruta_id !== ruta.ruta_id).map(a => a.camion_id)
  );
  const pilotosTomados = new Set(
    asignacionesDelDia.filter(a => a.ruta_id !== ruta.ruta_id).map(a => a.piloto_id)
  );

  const handleGuardar = async () => {
    if (!camionId || !pilotoId || !ruta.ruta_id) return;

    setGuardando(true);
    setError(null);

    try {
      await asignarTransporte({
        ruta_id: ruta.ruta_id,
        fecha,
        camion_id: camionId,
        piloto_id: Number(pilotoId),
      });

      const camion = camiones.find(c => c.id_camion === camionId);
      const piloto = pilotos.find(p => String(p.id_users) === pilotoId);

      onAsignado(
        ruta.ruta_id,
        camionId,
        camion?.placa || "",
        Number(pilotoId),
        piloto ? nombrePiloto(piloto) : ""
      );

      setEditando(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al asignar transporte");
    } finally {
      setGuardando(false);
    }
  };

  if (!editando) {
    return (
      <div className="px-5 py-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center gap-2 bg-gray-50/60">
        <div className="flex items-center gap-4 flex-1 text-sm">
          <span className="flex items-center gap-1.5 text-gray-600">
            <User size={14} className="text-gray-400" />
            {ruta.piloto_nombre || <span className="text-gray-400 italic">Sin piloto asignado</span>}
          </span>
          <span className="flex items-center gap-1.5 text-gray-600">
            <Truck size={14} className="text-gray-400" />
            {ruta.camion_placa || <span className="text-gray-400 italic">Sin camión asignado</span>}
          </span>
        </div>
        {puedeEditar && (
          <button
            onClick={() => setEditando(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#2183AE] hover:bg-[#2183AE]/10 rounded-lg transition-colors self-start sm:self-auto"
          >
            <Pencil size={12} />
            {tieneAsignacion ? "Editar transporte" : "Asignar transporte"}
          </button>
        )}
        {!puedeEditar && !tieneAsignacion && (
          <span className="text-xs text-gray-400 italic">Fecha pasada, no editable</span>
        )}
      </div>
    );
  }

  return (
    <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/60 space-y-2">
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1 min-w-0">
          <SelectBuscable
            grupos={gruposPilotos(pilotos, { sede, mapa: mapaSedes, tomados: pilotosTomados, valorActual: pilotoId })}
            value={pilotoId}
            onChange={setPilotoId}
            placeholder="Seleccionar piloto…"
            placeholderBusqueda="Buscar piloto…"
            mensajeVacio="No hay pilotos con ese nombre"
          />
        </div>
        <div className="flex-1 min-w-0">
          <SelectBuscable
            grupos={gruposCamiones(camiones, { sede, mapa: mapaSedes, tomados: camionesTomados, valorActual: camionId })}
            value={camionId}
            onChange={setCamionId}
            placeholder="Seleccionar camión…"
            placeholderBusqueda="Buscar placa…"
            mensajeVacio="No hay camiones con esa placa"
          />
        </div>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex items-center gap-2">
        <Button
          onClick={handleGuardar}
          disabled={guardando || !camionId || !pilotoId}
          size="sm"
          variant="submit"
        >
          {guardando ? <Loader2 size={13} className="animate-spin mr-1" /> : <Check size={13} className="mr-1" />}
          Guardar
        </Button>
        <Button
          onClick={() => setEditando(false)}
          disabled={guardando}
          variant="cancel"
          size="sm"
        >
          Cancelar
        </Button>
      </div>
    </div>
  );
}

// "3 tiendas · 2 especiales · 2 clientes". Sin clientes ni especiales queda como siempre ("3 tiendas encontradas").
function textoConteo(tiendas: PedidoPosTienda[], sufijo = ""): string {
  const clientes = tiendas.filter(esCliente).length;
  const especiales = tiendas.filter(esEspecial).length;
  const nTiendas = tiendas.length - clientes - especiales;
  const partes = [`${nTiendas} tienda${nTiendas !== 1 ? "s" : ""}`];

  if (especiales > 0) partes.push(`${especiales} especial${especiales !== 1 ? "es" : ""}`);
  if (clientes > 0) partes.push(`${clientes} cliente${clientes !== 1 ? "s" : ""}`);

  return sufijo ? `${partes.join(" · ")} ${sufijo}` : partes.join(" · ");
}

// Distintivo de los pedidos de clientes externos (pollo artesano) entre las tiendas.
function EtiquetaCliente() {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-full border bg-violet-50 text-violet-700 border-violet-200 shrink-0">
      <User size={10} /> Cliente
    </span>
  );
}

// Distintivo de los pedidos especiales (vendor PE AVICOLA, ya autorizados) entre las tiendas.
function EtiquetaEspecial() {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-full border bg-amber-50 text-amber-700 border-amber-200 shrink-0">
      <Star size={10} /> Especial
    </span>
  );
}

function StoreCard({ tienda, onCambiarFecha, onCancelar, onRechazarCliente }: {
  tienda: PedidoPosTienda;
  onCambiarFecha?: (pedido: PedidoCambioFecha) => void;
  onCancelar?: (pedido: PedidoCancelacion) => void;
  onRechazarCliente?: (pedido: PedidoPosTienda) => void;
}) {
  const [open, setOpen] = useState(false);
  const cliente = esCliente(tienda);
  const especial = esEspecial(tienda);

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        <span className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${cliente ? "bg-violet-50 border-violet-200" : "bg-white border-gray-200"}`}>
          {cliente ? <User size={14} className="text-violet-600" /> : <Store size={14} className="text-gray-500" />}
        </span>
        <span className="text-sm text-gray-700 flex-1 min-w-0 flex items-center gap-2">
          <span className="truncate">{tienda.nombre_tienda || tienda.codigo_tienda || "Tienda sin identificar"}</span>
          {cliente && <EtiquetaCliente />}
          {especial && <EtiquetaEspecial />}
          {cliente && tienda.nombre_tienda_referencia && (
            <span className="text-xs text-gray-400 truncate hidden sm:inline">Tienda ref.: {tienda.nombre_tienda_referencia}</span>
          )}
        </span>
        <span className="text-xs text-gray-400 shrink-0">{tienda.numero_pedido}</span>
        <EstadoPedidoBadge estado={tienda.estado} />
        <span className="text-xs text-gray-400 shrink-0">{tienda.items.length} ítems</span>
        {open ? <ChevronUp size={15} className="text-gray-400 shrink-0" /> : <ChevronDown size={15} className="text-gray-400 shrink-0" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden bg-white"
          >
            {cliente && (
              <div className="px-6 pt-3 text-xs text-gray-500 space-y-0.5">
                <p>Tienda de referencia: <span className="font-medium text-gray-700">{tienda.nombre_tienda_referencia || "Sin tienda de referencia"}</span></p>
                {tienda.direccion_entrega && <p>Dirección: <span className="font-medium text-gray-700">{tienda.direccion_entrega}</span></p>}
              </div>
            )}
            {(onCambiarFecha || (cliente ? onRechazarCliente : onCancelar)) && (
              <div className="flex items-center gap-2 px-6 pt-3 text-xs text-gray-500">
                <span className="flex-1">
                  Entrega: <span className="font-medium text-gray-700">{tienda.fecha_requerida?.split("-").reverse().join("/")}</span>
                </span>
                {onCambiarFecha && (
                  <BotonCambiarFecha
                    pedido={{
                      pedido_id: tienda.pedido_id,
                      numero_pedido: tienda.numero_pedido,
                      nombre_tienda: tienda.nombre_tienda || tienda.codigo_tienda,
                      fecha_requerida: tienda.fecha_requerida,
                      // Un cliente "creado" se muestra como Recibido, igual que en las tiendas.
                      estado: cliente ? (tienda.estado_origen === "CREADO" ? "RECIBIDO" : tienda.estado_origen || tienda.estado) : tienda.estado,
                      esCliente: cliente,
                      esEspecial: especial,
                      etiqueta: especial ? "Pedido especial" : undefined,
                    }}
                    onClick={onCambiarFecha}
                  />
                )}
                {onCancelar && !cliente && (
                  <BotonCancelarPedido
                    pedido={{
                      pedido_id: tienda.pedido_id,
                      numero_pedido: tienda.numero_pedido,
                      nombre_tienda: tienda.nombre_tienda || tienda.codigo_tienda,
                      estado: tienda.estado,
                      esEspecial: especial,
                      etiqueta: especial ? "Pedido especial" : undefined,
                    }}
                    onClick={onCancelar}
                  />
                )}
                {/* Un cliente "creado" (también sin stock) se muestra como Recibido y se puede rechazar. */}
                {onRechazarCliente && cliente && tienda.estado_origen === "CREADO" && (
                  <button
                    type="button"
                    onClick={() => onRechazarCliente(tienda)}
                    className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0"
                  >
                    <XCircle size={12} />
                    Rechazar pedido
                  </button>
                )}
              </div>
            )}
            {especial && (
              <div className="px-3 pt-3">
                <ComentarioPedido comentario={tienda.comentario ?? null} />
              </div>
            )}
            <div className="space-y-1.5 px-3 py-3">
              {tienda.items.map(item => (
                <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-gray-50">
                  <div className="flex items-start gap-3 min-w-0">
                    <Package size={14} className="text-sky-500 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm text-gray-800">{item.descripcion_producto}</p>
                      <p className="text-xs text-gray-400">{item.codigo_producto} · {item.unidad_medida}</p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 tabular-nums shrink-0">
                    {/* Los clientes piden en sus unidades (paquetes); aquí se muestran en unidades de SAP, como las tiendas. */}
                    {cliente ? (Number(item.cantidad_solicitada) * (item.unidades_sap ?? 1)).toFixed(3) : item.cantidad_solicitada}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface ComparativoStockModalProps {
  comparativo: ComparativoStockItem[];
  fecha: string;
  onClose: () => void;
  // Pedidos Especiales reutiliza este modal con su propio título.
  titulo?: string;
}

export function ComparativoStockModal({ comparativo, fecha, onClose, titulo = "Comparativo de stock — Pollo" }: ComparativoStockModalProps) {
  const resumen = useMemo(() => {
    let ok = 0, parcial = 0, sinStock = 0, noEncontrado = 0;
    comparativo.forEach(item => {
      const estado = estadoItemStock(item);
      if (estado === "ok") ok++;
      else if (estado === "parcial") parcial++;
      else if (estado === "sin_stock") sinStock++;
      else noEncontrado++;
    });
    return { ok, parcial, sinStock, noEncontrado };
  }, [comparativo]);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-base font-semibold text-gray-900">{titulo}</h3>
            <p className="text-xs text-gray-500 mt-0.5">Fecha requerida: {fecha}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-400">
            <XIcon size={18} />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-gray-100 flex flex-wrap gap-2 shrink-0">
          {resumen.ok > 0 && <span className="flex items-center gap-1 text-xs bg-green-50 text-green-700 border border-green-200 px-2.5 py-1 rounded-full"><CheckCircle2 size={12} /> {resumen.ok} cubiertos</span>}
          {resumen.parcial > 0 && <span className="flex items-center gap-1 text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full"><AlertTriangle size={12} /> {resumen.parcial} parciales</span>}
          {resumen.sinStock > 0 && <span className="flex items-center gap-1 text-xs bg-red-50 text-red-700 border border-red-200 px-2.5 py-1 rounded-full"><XCircle size={12} /> {resumen.sinStock} sin stock</span>}
          {resumen.noEncontrado > 0 && <span className="flex items-center gap-1 text-xs bg-gray-100 text-gray-500 border border-gray-200 px-2.5 py-1 rounded-full"><AlertCircle size={12} /> {resumen.noEncontrado} no existen en SAP</span>}
        </div>

        <div className="overflow-y-auto flex-1 px-6 py-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                <th className="py-2 font-medium">Artículo</th>
                <th className="py-2 font-medium text-right">Solicitado</th>
                <th className="py-2 font-medium text-right">Stock SAP</th>
                <th className="py-2 font-medium text-right">Estado</th>
              </tr>
            </thead>
            <tbody>
              {comparativo.map((item, idx) => {
                const estado = estadoItemStock(item);
                const cfg = ESTADO_STOCK_CFG[estado];
                return (
                  <tr key={item.codigo_producto || idx} className="border-b border-gray-50">
                    <td className="py-2.5">
                      <p className="text-gray-800">{item.descripcion_producto}</p>
                      <p className="text-xs text-gray-400">{item.codigo_producto || "Sin código"} · {item.unidad_medida}</p>
                    </td>
                    <td className="py-2.5 text-right tabular-nums text-gray-600">{item.cantidad_solicitada_total}</td>
                    <td className="py-2.5 text-right tabular-nums text-gray-600">{item.stock_disponible}</td>
                    <td className="py-2.5 text-right">
                      <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${cfg.chip}`}>{cfg.icon} {cfg.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3 border-t border-gray-100 flex justify-end shrink-0">
          <Button onClick={onClose} variant="cancel" size="sm">Cerrar</Button>
        </div>
      </div>
    </div>
  );
}

interface AsignacionFifoModalProps {
  grupos: GrupoArticuloFifo[];
  fecha: string;
  guardando: boolean;
  error: string | null;
  onClose: () => void;
  onCambiarCantidad: (codigoProducto: string, detalleId: string, nuevaCantidad: number) => void;
  onGuardar: () => void;
}

export function AsignacionFifoModal({ grupos, fecha, guardando, error, onClose, onCambiarCantidad, onGuardar }: AsignacionFifoModalProps) {
  const resumen = useMemo(() => {
    let ok = 0, parcial = 0, sinStock = 0, noEncontrado = 0;
    grupos.forEach(g => {
      const estado = estadoGrupoFifo(g);
      if (estado === "ok") ok++;
      else if (estado === "parcial") parcial++;
      else if (estado === "sin_stock") sinStock++;
      else noEncontrado++;
    });
    return { ok, parcial, sinStock, noEncontrado };
  }, [grupos]);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-base font-semibold text-gray-900">Asignación de cantidades (FIFO)</h3>
            <p className="text-xs text-gray-500 mt-0.5">Fecha requerida: {fecha} · Ajusta manualmente si lo necesitas antes de guardar</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-400">
            <XIcon size={18} />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-gray-100 flex flex-wrap gap-2 shrink-0">
          {resumen.ok > 0 && <span className="flex items-center gap-1 text-xs bg-green-50 text-green-700 border border-green-200 px-2.5 py-1 rounded-full"><CheckCircle2 size={12} /> {resumen.ok} cubiertos</span>}
          {resumen.parcial > 0 && <span className="flex items-center gap-1 text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full"><AlertTriangle size={12} /> {resumen.parcial} parciales</span>}
          {resumen.sinStock > 0 && <span className="flex items-center gap-1 text-xs bg-red-50 text-red-700 border border-red-200 px-2.5 py-1 rounded-full"><XCircle size={12} /> {resumen.sinStock} sin stock</span>}
          {resumen.noEncontrado > 0 && <span className="flex items-center gap-1 text-xs bg-gray-100 text-gray-500 border border-gray-200 px-2.5 py-1 rounded-full"><AlertCircle size={12} /> {resumen.noEncontrado} no existen en SAP</span>}
        </div>

        <div className="overflow-y-auto flex-1 px-6 py-3 space-y-4">
          {grupos.map(grupo => {
            const totalAsignado = grupo.lineas.reduce((s, l) => s + l.cantidad_asignada * (l.factor ?? 1), 0);
            const stockRestante = grupo.stock_original - totalAsignado;
            const estado = estadoGrupoFifo(grupo);
            const cfg = ESTADO_STOCK_CFG[estado];

            return (
              <div key={grupo.codigo_producto} className="border border-gray-200 rounded-xl overflow-hidden">
                <div className="bg-gray-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm text-gray-800">{grupo.descripcion_producto}</p>
                    <p className="text-xs text-gray-400">{grupo.codigo_producto} · {grupo.unidad_medida}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-500">
                      Stock disponible: <span className="tabular-nums font-medium text-gray-700">{stockRestante}</span> / {grupo.stock_original}
                    </span>
                    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${cfg.chip}`}>{cfg.icon} {cfg.label}</span>
                  </div>
                </div>
                <div className="divide-y divide-gray-50">
                  {grupo.lineas.map(linea => {
                    const factorLinea = linea.factor ?? 1;
                    const disponibleLinea = factorLinea === 1 ? stockRestante : Math.floor(stockRestante / factorLinea);
                    const maxPermitido = Math.min(linea.cantidad_solicitada, linea.cantidad_asignada + disponibleLinea);
                    return (
                      <div key={linea.detalle_id} className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-700 truncate flex items-center gap-1.5">
                            <span className="truncate">{linea.nombre_tienda}</span>
                            {linea.origen === "CLIENTE" && <EtiquetaCliente />}
                            {linea.origen === "ESPECIAL" && <EtiquetaEspecial />}
                          </p>
                          <p className="text-xs text-gray-400">
                            {linea.numero_pedido} · {linea.fecha_pedido} {linea.hora_pedido}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs text-gray-400">Solicitó <span className="text-gray-600 tabular-nums">{linea.cantidad_solicitada * factorLinea}</span></span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-gray-400">Asignado</span>
                            <input
                              type="number"
                              min={0}
                              step={factorLinea}
                              max={maxPermitido * factorLinea}
                              value={linea.cantidad_asignada * factorLinea}
                              onChange={e => {
                                // Se muestra en unidades de SAP; el pedido del cliente se guarda en sus unidades (paquetes).
                                const valor = Math.max(0, Math.min(maxPermitido, Math.floor((parseInt(e.target.value) || 0) / factorLinea)));
                                onCambiarCantidad(grupo.codigo_producto, linea.detalle_id, valor);
                              }}
                              className="w-16 text-sm text-center border border-gray-300 rounded-lg px-1.5 py-1 focus:outline-none focus:ring-2 focus:ring-[#2183AE]/40 focus:border-[#2183AE] tabular-nums"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {error && <p className="px-6 text-xs text-red-600 shrink-0">{error}</p>}

        <div className="px-6 py-3 border-t border-gray-100 flex justify-end gap-2 shrink-0">
          <Button onClick={onClose} variant="cancel" size="sm" disabled={guardando}>Cancelar</Button>
          <Button onClick={onGuardar} disabled={guardando} size="sm" variant="submit">
            {guardando ? <Loader2 size={14} className="animate-spin mr-1.5" /> : <Save size={14} className="mr-1.5" />}
            Guardar asignación
          </Button>
        </div>
      </div>
    </div>
  );
}

function PedidosPolloViewCompleta() {
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const defaultDate = format(addDays(new Date(), 1), "yyyy-MM-dd");

  const [cargandoMuelle, setCargandoMuelle] = useState(true);
  const [muelle, setMuelle] = useState<MuelleUsuario | null>(null);
  const [errorMuelle, setErrorMuelle] = useState<string | null>(null);

  const [candado, setCandado] = useState<CandadoRutaPollo | null>(null);

  const [rutasDisponibles, setRutasDisponibles] = useState<RutaPollo[]>([]);
  const [loadingRutas, setLoadingRutas] = useState(false);
  const [rutaElegidaId, setRutaElegidaId] = useState("");
  const [fechaElegida, setFechaElegida] = useState(defaultDate);
  const [iniciando, setIniciando] = useState(false);
  const [errorIniciar, setErrorIniciar] = useState<string | null>(null);

  // Vista previa: buscar qué hay en esa ruta+fecha ANTES de tomar el candado
  const [busquedaRealizada, setBusquedaRealizada] = useState(false);
  const [loadingBusqueda, setLoadingBusqueda] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState<string | null>(null);
  const [previewRuta, setPreviewRuta] = useState<PedidoPosRuta | null>(null);
  // Aviso si no se pudieron cargar los pedidos de clientes (las tiendas se muestran igual).
  const [avisoClientes, setAvisoClientes] = useState<string | null>(null);
  // Clientes externos con pedido por ruta en la fecha elegida, para el selector de ruta.
  const [clientesPorRuta, setClientesPorRuta] = useState<Map<string, number>>(new Map());
  // Pedidos especiales autorizados por ruta en la fecha elegida, para el selector de ruta.
  const [especialesPorRuta, setEspecialesPorRuta] = useState<Map<string, number>>(new Map());

  const [rutaActual, setRutaActual] = useState<RutaPollo | null>(null);
  const [pedidoRuta, setPedidoRuta] = useState<PedidoPosRuta | null>(null);
  const [loadingPedidos, setLoadingPedidos] = useState(false);
  const [errorPedidos, setErrorPedidos] = useState<string | null>(null);

  const [stockComparativo, setStockComparativo] = useState<ComparativoStockItem[] | null>(null);
  const [loadingStock, setLoadingStock] = useState(false);
  const [stockError, setStockError] = useState<string | null>(null);
  const [showStockModal, setShowStockModal] = useState(false);

  const [asignacionFifo, setAsignacionFifo] = useState<GrupoArticuloFifo[] | null>(null);
  const [showFifoModal, setShowFifoModal] = useState(false);
  const [guardandoAsignacion, setGuardandoAsignacion] = useState(false);
  const [errorGuardarAsignacion, setErrorGuardarAsignacion] = useState<string | null>(null);

  const [liberando, setLiberando] = useState(false);

  const [enviandoSap, setEnviandoSap] = useState(false);
  const [errorEnviarSap, setErrorEnviarSap] = useState<string | null>(null);

  const [showTicketModal, setShowTicketModal] = useState(false);
  const [ticketUrl, setTicketUrl] = useState<string | null>(null);
  const [ticketPuedeFirmar, setTicketPuedeFirmar] = useState(false);
  const [cargandoTicket, setCargandoTicket] = useState(false);
  const [errorTicket, setErrorTicket] = useState<string | null>(null);
  const [firmandoTicket, setFirmandoTicket] = useState(false);
  const [errorFirmarTicket, setErrorFirmarTicket] = useState<string | null>(null);
  const [ticketFirmado, setTicketFirmado] = useState(false);

  const [showResumenRutaModal, setShowResumenRutaModal] = useState(false);
  const [resumenRutaUrl, setResumenRutaUrl] = useState<string | null>(null);
  const [cargandoResumenRuta, setCargandoResumenRuta] = useState(false);
  const [errorResumenRuta, setErrorResumenRuta] = useState<string | null>(null);

  const [showQrModal, setShowQrModal] = useState(false);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [cargandoQr, setCargandoQr] = useState(false);
  const [errorQr, setErrorQr] = useState<string | null>(null);

  const [showReporteModal, setShowReporteModal] = useState(false);
  const [reporteUrl, setReporteUrl] = useState<string | null>(null);
  const [reporteTitulo, setReporteTitulo] = useState("Detalle de Pedidos por Tienda");
  const [cargandoReporte, setCargandoReporte] = useState(false);
  const [errorReporte, setErrorReporte] = useState<string | null>(null);
  const [showParametrosReporte, setShowParametrosReporte] = useState(false);
  const [showFormatoEnTransito, setShowFormatoEnTransito] = useState(false);
  const [cargandoEnTransito, setCargandoEnTransito] = useState(false);
  const [errorEnTransito, setErrorEnTransito] = useState<string | null>(null);

  const [camiones, setCamiones] = useState<CamionModel[]>([]);
  const [pilotos, setPilotos] = useState<PilotoUsuario[]>([]);
  const [asignacionesDelDia, setAsignacionesDelDia] = useState<AsignacionTransporte[]>([]);

  const [trasladoAbierto, setTrasladoAbierto] = useState(false);
  const [trasladoPilotoId, setTrasladoPilotoId] = useState("");
  const [trasladoCamionId, setTrasladoCamionId] = useState("");
  const [trasladoGuardando, setTrasladoGuardando] = useState(false);
  const [trasladoError, setTrasladoError] = useState<string | null>(null);

  const [pedidoCambioFecha, setPedidoCambioFecha] = useState<PedidoCambioFecha | null>(null);
  const [pedidoCancelacion, setPedidoCancelacion] = useState<PedidoCancelacion | null>(null);
  const [clienteRechazo, setClienteRechazo] = useState<PedidoPosTienda | null>(null);

  // Sedes (muelles) del usuario: puede tener varias y elegir con cuál
  // trabajar. mapaSedes = a qué sede pertenece cada piloto/camión.
  const [muellesUsuario, setMuellesUsuario] = useState<MuelleUsuario[]>([]);
  const [mapaSedes, setMapaSedes] = useState<MapaSedes | null>(null);
  const [cambiandoSede, setCambiandoSede] = useState(false);
  const [errorCambioSede, setErrorCambioSede] = useState<string | null>(null);

  useEffect(() => {
    getAllCamiones().then(setCamiones).catch(() => setCamiones([]));
    getPilotos().then(setPilotos).catch(() => setPilotos([]));
    // Si falla, los dropdowns muestran todo como "Sin sede asignada".
    getMapaSedes().then(setMapaSedes).catch(() => setMapaSedes(null));
  }, []);

  const sedeDespacho: SedeDespacho | null = muelle
    ? { whs_code_origen: muelle.whs_code_origen, nombre: muelle.nombre_muelle || muelle.whs_code_origen }
    : null;

  // "Trasladar Envío": disponible mientras la ruta sigue EN_TRANSITO, sin
  // depender del candado (ya está liberado en este punto). Reusa el mismo
  // endpoint de trasladarPiloto que valida en el backend que ningún pedido
  // de la ruta esté ya confirmado como recibido por la tienda.
  const handleTrasladarPiloto = async () => {
    if (!trasladoPilotoId || !trasladoCamionId || !rutaElegidaId || !fechaElegida) return;
    if (!window.confirm("Este cambio de piloto y camión aplica a TODA la ruta en esta fecha: pedidos normales y pedidos especiales. ¿Continuar?")) return;

    setTrasladoGuardando(true);
    setTrasladoError(null);

    try {
      await trasladarPilotoIntegrado(
        {
          ruta_id: rutaElegidaId,
          fecha: fechaElegida,
          camion_id: trasladoCamionId,
          piloto_id: Number(trasladoPilotoId),
        },
        previewRuta
      );

      setTrasladoAbierto(false);
      setTrasladoPilotoId("");
      setTrasladoCamionId("");
      await handleBuscarPreview();
    } catch (err) {
      setTrasladoError(err instanceof Error ? err.message : "Error al trasladar el piloto");
    } finally {
      setTrasladoGuardando(false);
    }
  };

  const puedeEditarTransporte = useMemo(
    () => !!candado && candado.fecha >= todayStr,
    [candado, todayStr]
  );

  // Carga una sede: sus rutas y, si ya hay un candado activo en ella, retoma
  // esa ruta+fecha.
  const cargarSede = async (m: MuelleUsuario) => {
    setMuelle(m);
    setRutaElegidaId("");

    const candadoExistente = await getCandadoActivo(m.whs_code_origen);
    const rutas = await getRutasPollo(m.whs_code_origen);
    setRutasDisponibles(rutas);

    if (candadoExistente) {
      setCandado(candadoExistente);
      setRutaElegidaId(candadoExistente.ruta_id);
      setFechaElegida(candadoExistente.fecha);
    }
  };

  // Al montar: obtiene las sedes del usuario y abre la última que usó en
  // este navegador (o la primera).
  useEffect(() => {
    (async () => {
      setCargandoMuelle(true);
      setErrorMuelle(null);

      try {
        const respuesta = await getMuelleUsuario();
        const sedes = respuesta.muelles && respuesta.muelles.length > 0
          ? respuesta.muelles
          : [{ whs_code_origen: respuesta.whs_code_origen, nombre_muelle: respuesta.nombre_muelle }];
        setMuellesUsuario(sedes);

        let guardada: string | null = null;
        try { guardada = localStorage.getItem(CLAVE_SEDE_POLLO); } catch { /* sin almacenamiento */ }

        await cargarSede(sedes.find(s => s.whs_code_origen === guardada) || sedes[0]);
      } catch (err) {
        setErrorMuelle(err instanceof Error ? err.message : "Error al obtener el muelle asignado");
      } finally {
        setCargandoMuelle(false);
      }
    })();
  }, []);

  // Cambiar de sede solo se permite sin una ruta en proceso (candado).
  const handleCambiarSede = async (whsCodeOrigen: string) => {
    const nueva = muellesUsuario.find(s => s.whs_code_origen === whsCodeOrigen);
    if (!nueva || candado || nueva.whs_code_origen === muelle?.whs_code_origen) return;

    try { localStorage.setItem(CLAVE_SEDE_POLLO, nueva.whs_code_origen); } catch { /* sin almacenamiento */ }

    // La pestaña se marca de inmediato; la carga se indica dentro de ella
    // (no se reemplaza la pantalla completa).
    setCambiandoSede(true);
    setErrorCambioSede(null);
    setStockComparativo(null);
    setAsignacionFifo(null);

    try {
      await cargarSede(nueva);
    } catch (err) {
      setErrorCambioSede(err instanceof Error ? err.message : "Error al cargar la sede");
    } finally {
      setCambiandoSede(false);
    }
  };

  // Cuando hay un candado activo (ruta+fecha ya tomada), carga el pedido de esa ruta
  useEffect(() => {
    if (!candado) return;

    const rutaInfo = rutasDisponibles.find(r => r.id === candado.ruta_id) || null;
    setRutaActual(rutaInfo);

    (async () => {
      setLoadingPedidos(true);
      setErrorPedidos(null);

      try {
        const [integrado, asignaciones] = await Promise.all([
          getPedidosPolloIntegrado(candado.ruta_id, candado.fecha),
          getAsignacionesTransporte(candado.fecha),
        ]);
        setPedidoRuta(integrado.ruta);
        setAvisoClientes(integrado.avisoClientes);
        setAsignacionesDelDia(asignaciones);
      } catch (err) {
        setErrorPedidos(err instanceof Error ? err.message : "Error al obtener los pedidos de la ruta");
      } finally {
        setLoadingPedidos(false);
      }
    })();
  }, [candado, rutasDisponibles]);

  // Cuántos clientes externos tiene cada ruta en la fecha elegida, para mostrarlo en el selector de ruta.
  useEffect(() => {
    if (candado || !fechaElegida) return;

    let vigente = true;

    getResumenRutasArtesano(fechaElegida)
      .then((rutas) => {
        if (vigente) setClientesPorRuta(new Map(rutas.filter((r) => r.total > 0).map((r) => [r.ruta_id, r.total])));
      })
      .catch(() => {
        if (vigente) setClientesPorRuta(new Map());
      });

    // Y cuántos pedidos especiales autorizados lleva cada ruta.
    getResumenRutasEspecial(fechaElegida)
      .then((rutas) => {
        if (vigente) setEspecialesPorRuta(new Map(rutas.filter((r) => r.total > 0).map((r) => [r.ruta_id, r.total])));
      })
      .catch(() => {
        if (vigente) setEspecialesPorRuta(new Map());
      });

    return () => {
      vigente = false;
    };
  }, [candado, fechaElegida]);

  // Si cambia la ruta o la fecha elegida, invalida la búsqueda previa
  useEffect(() => {
    setBusquedaRealizada(false);
    setPreviewRuta(null);
    setErrorBusqueda(null);
  }, [rutaElegidaId, fechaElegida]);

  const handleBuscarPreview = async () => {
    if (!rutaElegidaId || !fechaElegida) return;

    setLoadingBusqueda(true);
    setErrorBusqueda(null);
    setPreviewRuta(null);

    try {
      const integrado = await getPedidosPolloIntegrado(rutaElegidaId, fechaElegida);
      setPreviewRuta(integrado.ruta);
      setAvisoClientes(integrado.avisoClientes);
      setBusquedaRealizada(true);
    } catch (err) {
      setErrorBusqueda(err instanceof Error ? err.message : "Error al buscar pedidos");
    } finally {
      setLoadingBusqueda(false);
    }
  };

  // Después de cambiar la fecha de un pedido: vuelve a buscar la ruta+fecha
  // que se está viendo (la de la ruta tomada, o la de la vista previa).
  const handleRecargarTrasCambioFecha = async () => {
    if (candado) {
      try {
        const integrado = await getPedidosPolloIntegrado(candado.ruta_id, candado.fecha);
        setPedidoRuta(integrado.ruta);
        setAvisoClientes(integrado.avisoClientes);
      } catch (err) {
        setErrorPedidos(err instanceof Error ? err.message : "Error al obtener los pedidos de la ruta");
      }
      return;
    }

    await handleBuscarPreview();
  };

  const handleIniciar = async () => {
    if (!rutaElegidaId || !fechaElegida) return;

    setIniciando(true);
    setErrorIniciar(null);

    try {
      const nuevoCandado = await tomarCandado(rutaElegidaId, fechaElegida);
      setCandado(nuevoCandado);
    } catch (err) {
      setErrorIniciar(err instanceof Error ? err.message : "Error al tomar el candado de la ruta");
    } finally {
      setIniciando(false);
    }
  };

  const handleLiberar = async () => {
    if (!candado) return;
    if (!window.confirm("¿Liberar esta ruta? Podrás retomarla después, pero otra persona podría tomar otra ruta de este muelle mientras tanto.")) return;

    setLiberando(true);

    try {
      await liberarCandado(candado.ruta_id, candado.fecha);
      setCandado(null);
      setRutaActual(null);
      setPedidoRuta(null);
      setStockComparativo(null);
      setAsignacionFifo(null);
      setRutaElegidaId("");

      if (muelle) {
        const rutas = await getRutasPollo(muelle.whs_code_origen);
        setRutasDisponibles(rutas);
      }
    } catch (err) {
      setErrorIniciar(err instanceof Error ? err.message : "Error al liberar el candado");
    } finally {
      setLiberando(false);
    }
  };

  const handleCalcularStock = async () => {
    if (!candado) return;

    setLoadingStock(true);
    setStockError(null);

    try {
      setStockComparativo(await getComparativoIntegrado(candado.fecha, candado.ruta_id, pedidoRuta));
      setAsignacionFifo(null);
      setShowStockModal(true);
    } catch (err) {
      setStockError(err instanceof Error ? err.message : "Error al calcular el stock");
    } finally {
      setLoadingStock(false);
    }
  };

  const handleAbrirAsignacionFifo = () => {
    if (!stockComparativo || !pedidoRuta) return;
    const grupos = calcularAsignacionFifo(pedidoRuta, stockComparativo);
    setAsignacionFifo(grupos);
    setErrorGuardarAsignacion(null);
    setShowFifoModal(true);
  };

  const handleCambiarCantidadAsignada = (codigoProducto: string, detalleId: string, nuevaCantidad: number) => {
    setAsignacionFifo(prev => {
      if (!prev) return prev;
      return prev.map(grupo => {
        if (grupo.codigo_producto !== codigoProducto) return grupo;
        return {
          ...grupo,
          lineas: grupo.lineas.map(l =>
            l.detalle_id === detalleId ? { ...l, cantidad_asignada: nuevaCantidad, ajustado_manual: true } : l
          )
        };
      });
    });
  };

  const handleGuardarAsignacionFifo = async () => {
    if (!asignacionFifo || !candado) return;

    setGuardandoAsignacion(true);
    setErrorGuardarAsignacion(null);

    try {
      const asignaciones = asignacionFifo.flatMap(g =>
        g.lineas.map(l => ({
          detalle_id: l.detalle_id,
          cantidad_asignada: l.cantidad_asignada,
          ajustado_manual: l.ajustado_manual,
        }))
      );

      if (pedidoRuta) await guardarAsignacionIntegrada(candado.ruta_id, candado.fecha, pedidoRuta, asignaciones);

      setShowFifoModal(false);

      const integrado = await getPedidosPolloIntegrado(candado.ruta_id, candado.fecha);
      setPedidoRuta(integrado.ruta);
      setAvisoClientes(integrado.avisoClientes);
    } catch (err) {
      setErrorGuardarAsignacion(err instanceof Error ? err.message : "Error al guardar la asignación");
    } finally {
      setGuardandoAsignacion(false);
    }
  };

  const handleEnviarTransferencia = async () => {
    if (!candado) return;
    if (!window.confirm("¿Enviar la transferencia a SAP? Esto mueve el inventario del muelle al camión y libera la ruta.")) return;

    setEnviandoSap(true);
    setErrorEnviarSap(null);

    try {
      const documento = await enviarPolloIntegrado(candado.ruta_id, candado.fecha, pedidoRuta);

      // Éxito: SAP liberó el candado del lado del backend, así que
      // volvemos a la pantalla de selección
      alert(`Transferencia enviada. Documento SAP #${documento}`);
      setCandado(null);
      setRutaActual(null);
      setPedidoRuta(null);
      setStockComparativo(null);
      setAsignacionFifo(null);
      setRutaElegidaId("");

      if (muelle) {
        const rutas = await getRutasPollo(muelle.whs_code_origen);
        setRutasDisponibles(rutas);
      }
    } catch (err) {
      setErrorEnviarSap(err instanceof Error ? err.message : "Error al enviar la transferencia");

      // Si parte ya salió, se refresca para ver en qué quedó cada pedido.
      try {
        const integrado = await getPedidosPolloIntegrado(candado.ruta_id, candado.fecha);
        setPedidoRuta(integrado.ruta);
        setAvisoClientes(integrado.avisoClientes);
      } catch {
        // El error del envío ya se muestra; la lista se actualiza al recargar.
      }
    } finally {
      setEnviandoSap(false);
    }
  };

  const handlePrevisualizarTicket = async (rutaId: string, fecha: string, puedeFirmar: boolean) => {
    setCargandoTicket(true);
    setErrorTicket(null);
    setTicketFirmado(false);
    setErrorFirmarTicket(null);
    setTicketPuedeFirmar(puedeFirmar);

    try {
      const url = await previsualizarTicketPollo(rutaId, fecha);
      setTicketUrl(url);
      setShowTicketModal(true);
    } catch (err) {
      setErrorTicket(err instanceof Error ? err.message : "Error al generar el ticket");
    } finally {
      setCargandoTicket(false);
    }
  };

  const handleCerrarTicketModal = () => {
    if (ticketUrl) window.URL.revokeObjectURL(ticketUrl);
    setTicketUrl(null);
    setShowTicketModal(false);
    setTicketFirmado(false);
  };

  const handleFirmarTicket = async () => {
    const rutaId = candado?.ruta_id || rutaElegidaId;
    const fecha = candado?.fecha || fechaElegida;
    if (!rutaId || !fecha) return;

    setFirmandoTicket(true);
    setErrorFirmarTicket(null);

    try {
      await firmarTicketPollo(rutaId, fecha);
      setTicketFirmado(true);
    } catch (err) {
      setErrorFirmarTicket(err instanceof Error ? err.message : "Error al firmar el ticket");
    } finally {
      setFirmandoTicket(false);
    }
  };

  // Funciona igual antes y después de enviar a SAP, mientras ya se haya
  // guardado una asignación (cantidad_asignada) para la ruta.
  const handlePrevisualizarResumenRuta = async (rutaId: string, fecha: string) => {
    setCargandoResumenRuta(true);
    setErrorResumenRuta(null);

    try {
      const url = await previsualizarResumenRutaPollo(rutaId, fecha, true);
      setResumenRutaUrl(url);
      setShowResumenRutaModal(true);
    } catch (err) {
      setErrorResumenRuta(err instanceof Error ? err.message : "Error al generar el resumen de ruta");
    } finally {
      setCargandoResumenRuta(false);
    }
  };

  const handleCerrarResumenRutaModal = () => {
    if (resumenRutaUrl) window.URL.revokeObjectURL(resumenRutaUrl);
    setResumenRutaUrl(null);
    setShowResumenRutaModal(false);
  };

  // Solo tiene sentido mientras la ruta está EN_TRANSITO: el QR es para que
  // el piloto lo imprima y lo lleve en la entrega física.
  const handlePrevisualizarQr = async (rutaId: string, fecha: string) => {
    setCargandoQr(true);
    setErrorQr(null);

    try {
      const url = await previsualizarQrsRutaPollo(rutaId, fecha, true);
      setQrUrl(url);
      setShowQrModal(true);
    } catch (err) {
      setErrorQr(err instanceof Error ? err.message : "Error al generar los códigos QR");
    } finally {
      setCargandoQr(false);
    }
  };

  const handleCerrarQrModal = () => {
    if (qrUrl) window.URL.revokeObjectURL(qrUrl);
    setQrUrl(null);
    setShowQrModal(false);
  };

  // Reporte de las rutas de fechaElegida, sin importar el estado ni si ya se
  // procesó algo — no depende de rutaElegidaId, por eso el botón siempre está
  // habilitado (solo necesita una fecha). Muelles y división se eligen en el
  // modal de parámetros.
  const handleGenerarReporte = async (parametros: ParametrosReporte) => {
    setCargandoReporte(true);
    setErrorReporte(null);

    try {
      // Con "Búsqueda avanzada" la fecha (o el rango) y los productos vienen
      // del modal; sin ella se usa la fecha elegida en la vista, como siempre.
      const fechaReporte = parametros.fechaDesde ?? fechaElegida;
      const esRango = !!parametros.fechaHasta && parametros.fechaHasta > fechaReporte;
      const incluirTiendas = parametros.incluirTiendas ?? true;
      const incluirClientes = parametros.incluirClientes ?? false;
      const incluirEspeciales = parametros.incluirEspeciales ?? false;

      if (!incluirTiendas && !incluirEspeciales && incluirClientes) {
        // Solo clientes externos: el reporte de pollo artesano.
        const opcionesClientes = { fechaHasta: parametros.fechaHasta, productos: parametros.productos, muelles: parametros.muelles };

        if (parametros.formato === "excel") {
          await descargarExcelReporteDetalleArtesano(fechaReporte, opcionesClientes);
        } else {
          const url = await previsualizarReporteDetalleArtesano(fechaReporte, opcionesClientes);
          setReporteTitulo(esRango ? "Detalle de Pedidos de Clientes por Rango de Fechas" : "Detalle de Pedidos de Clientes");
          setReporteUrl(url);
          setShowReporteModal(true);
        }
      } else {
        // Tiendas, especiales y clientes (los que se hayan elegido) con el formato de siempre.
        const opciones = {
          division: parametros.division,
          muelles: parametros.muelles,
          fechaHasta: parametros.fechaHasta,
          productos: parametros.productos,
          incluirClientes,
          incluirEspeciales,
          incluirTiendas,
        };

        if (parametros.formato === "excel") {
          await descargarExcelReporteDetallePollo(fechaReporte, opciones);
        } else {
          const url = await previsualizarReporteDetallePollo(fechaReporte, opciones);
          setReporteTitulo(esRango ? "Detalle de Pedidos por Rango de Fechas" : incluirClientes ? "Detalle de Pedidos por Tienda y Cliente" : "Detalle de Pedidos por Tienda");
          setReporteUrl(url);
          setShowReporteModal(true);
        }
      }

      setShowParametrosReporte(false);
    } catch (err) {
      setErrorReporte(err instanceof Error ? err.message : "Error al generar el reporte");
    } finally {
      setCargandoReporte(false);
    }
  };

  // Pedidos EN_TRANSITO sin entregar, de cualquier fecha, en las dos
  // divisiones (cada una en su sección), en PDF o Excel.
  const handleGenerarReporteEnTransito = async (formato: FormatoReporte) => {
    setCargandoEnTransito(true);
    setErrorEnTransito(null);

    try {
      if (formato === "excel") {
        await descargarExcelReporteEnTransitoPollo(undefined, true, true);
      } else {
        const url = await previsualizarReporteEnTransitoPollo(undefined, true, true);
        setReporteTitulo("Pedidos en Tránsito — Pollo");
        setReporteUrl(url);
        setShowReporteModal(true);
      }

      setShowFormatoEnTransito(false);
    } catch (err) {
      setErrorEnTransito(err instanceof Error ? err.message : "Error al generar el reporte");
    } finally {
      setCargandoEnTransito(false);
    }
  };

  const handleCerrarReporteModal = () => {
    if (reporteUrl) window.URL.revokeObjectURL(reporteUrl);
    setReporteUrl(null);
    setShowReporteModal(false);
  };

  const handleAsignado = (
    rutaId: string,
    camionId: string,
    camionPlaca: string,
    pilotoId: number,
    pilotoNombre: string
  ) => {
    setPedidoRuta(prev =>
      prev && prev.ruta_id === rutaId
        ? { ...prev, camion_id: camionId, camion_placa: camionPlaca, piloto_id: pilotoId, piloto_nombre: pilotoNombre }
        : prev
    );
    setAsignacionesDelDia(prev => {
      const sinEstaRuta = prev.filter(a => a.ruta_id !== rutaId);
      return [
        ...sinEstaRuta,
        {
          id: "temp",
          ruta_id: rutaId,
          fecha: candado?.fecha || "",
          camion_id: camionId,
          camion_placa: camionPlaca,
          piloto_id: pilotoId,
          piloto_nombre: pilotoNombre,
        },
      ];
    });
  };

  if (cargandoMuelle) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <Loader2 className="h-8 w-8 text-[#2183AE] animate-spin mb-3" />
        <p className="text-sm text-gray-400">Cargando…</p>
      </div>
    );
  }

  if (errorMuelle || !muelle) {
    return (
      <div className="max-w-lg mx-auto mt-10 bg-red-50 border border-red-200 rounded-xl px-4 py-4 flex items-start gap-2.5">
        <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-red-700 font-medium">No se pudo determinar tu muelle</p>
          <p className="text-xs text-red-600 mt-1">{errorMuelle || "Este usuario no tiene un muelle de pollo asignado."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="py-4 sm:py-6 lg:py-2 px-2 sm:px-4">
      <div className="mb-6 bg-gradient-to-r from-[#2183AE] to-[#1a6a8f] rounded-2xl shadow-lg p-6 text-white">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm shrink-0">
            <ShoppingCart className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-white text-lg font-semibold leading-tight">Pedidos de Pollo</h2>
            <p className="text-sm text-white/90 mt-0.5 flex items-center gap-1.5">
              <Anchor size={13} /> Muelle: {muelle.nombre_muelle} ({muelle.whs_code_origen})
            </p>
          </div>
        </div>
      </div>

      {avisoClientes && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 mb-4 flex items-start gap-2">
          <AlertTriangle size={15} className="text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800">{avisoClientes}</p>
        </div>
      )}

      {/* Pestañas de sede: solo si el usuario tiene más de una. Mismo estilo
          que las pestañas de Pedidos de Insumos - Supervisores. */}
      {muellesUsuario.length > 1 && (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-2 bg-white border border-gray-200 rounded-xl p-1.5 shadow-sm w-fit">
            {muellesUsuario.map(s => {
              const activa = s.whs_code_origen === muelle.whs_code_origen;
              return (
                <button
                  key={s.whs_code_origen}
                  onClick={() => handleCambiarSede(s.whs_code_origen)}
                  disabled={!!candado || cambiandoSede}
                  title={candado && !activa ? "Libera la ruta en proceso para cambiar de sede" : undefined}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 disabled:cursor-not-allowed ${
                    activa ? "bg-[#2183AE] text-white shadow" : "text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:hover:bg-transparent"
                  }`}
                >
                  {cambiandoSede && activa ? <Loader2 className="h-4 w-4 animate-spin" /> : <Anchor className="h-4 w-4" />}
                  {s.nombre_muelle || s.whs_code_origen}
                </button>
              );
            })}
          </div>
          {candado && (
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <Lock size={12} /> Libera la ruta en proceso para cambiar de sede
            </p>
          )}
          {errorCambioSede && (
            <p className="text-xs text-red-600 flex items-center gap-1">
              <AlertCircle size={12} /> {errorCambioSede}
            </p>
          )}
        </div>
      )}

      {!candado ? (
        // ------------------------------------------------------------
        // Sin candado activo: elegir ruta + fecha, buscar, y solo
        // entonces poder iniciar la validación
        // ------------------------------------------------------------
        <div className="bg-white rounded-xl shadow-md border border-gray-200 p-5">
          <h3 className="text-sm font-medium text-gray-800 mb-4 flex items-center gap-1.5">
            <Unlock size={15} className="text-gray-400" /> Elige la ruta a trabajar
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <div className="sm:col-span-2">
              <Label className="text-xs text-gray-700 mb-1.5 block">Ruta</Label>
              <select
                value={rutaElegidaId}
                onChange={e => setRutaElegidaId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2183AE] focus:border-transparent"
              >
                <option value="">Seleccionar ruta…</option>
                {rutasDisponibles.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.nombre_ruta} ({r.total_tiendas} tiendas{especialesPorRuta.get(r.id) ? ` · ${especialesPorRuta.get(r.id)} especial${especialesPorRuta.get(r.id) !== 1 ? "es" : ""}` : ""}{clientesPorRuta.get(r.id) ? ` · ${clientesPorRuta.get(r.id)} cliente${clientesPorRuta.get(r.id) !== 1 ? "s" : ""}` : ""})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label className="text-xs text-gray-700 mb-1.5 block">Fecha requerida</Label>
              <Input type="date" value={fechaElegida} onChange={e => setFechaElegida(e.target.value)} className="h-9 text-xs" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            <Button
              onClick={handleBuscarPreview}
              disabled={loadingBusqueda || !rutaElegidaId || !fechaElegida}
              variant="submit"
              size="sm"
            >
              {loadingBusqueda ? <Loader2 size={14} className="animate-spin mr-1.5" /> : null}
              Buscar
            </Button>
            <Button
              onClick={() => { setErrorReporte(null); setShowParametrosReporte(true); }}
              disabled={!fechaElegida}
              variant="outline"
              size="sm"
            >
              <FileText size={14} className="mr-1.5" />
              Generar Reporte
            </Button>
            <Button
              onClick={() => { setErrorEnTransito(null); setShowFormatoEnTransito(true); }}
              variant="outline"
              size="sm"
            >
              <Truck size={14} className="mr-1.5" />
              Pedidos en tránsito
            </Button>
          </div>

          {errorBusqueda && (
            <p className="text-xs text-red-600 mb-3 flex items-center gap-1"><AlertCircle size={12} /> {errorBusqueda}</p>
          )}

          {busquedaRealizada && (!previewRuta || previewRuta.tiendas.length === 0) && (
            <div className="flex flex-col items-center justify-center py-8 text-center border border-gray-100 rounded-xl mb-4">
              <Truck size={22} className="text-gray-300 mb-2" />
              <p className="text-sm text-gray-400">No hay pedidos de pollo para esta ruta en esta fecha.</p>
            </div>
          )}

          {previewRuta && previewRuta.tiendas.length > 0 && (
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <p className="text-xs text-gray-400">{textoConteo(previewRuta.tiendas, "encontradas")}</p>
                <EstadoPedidoBadge estado={previewRuta.estado_general} />
                {previewRuta.sap_docnum && (
                  <span className="text-xs text-gray-400">Doc. SAP: <span className="text-gray-600 font-medium">{previewRuta.sap_docnum}</span></span>
                )}
              </div>
              {(previewRuta.piloto_nombre || previewRuta.camion_placa) && (
                <div className="flex items-center gap-4 mb-3 text-xs text-gray-500">
                  <span className="flex items-center gap-1"><User size={12} className="text-gray-400" /> {previewRuta.piloto_nombre || "Sin piloto"}</span>
                  <span className="flex items-center gap-1"><Truck size={12} className="text-gray-400" /> {previewRuta.camion_placa || "Sin camión"}</span>
                </div>
              )}
              {ESTADOS_CON_QR.includes(previewRuta.estado_general) && (
                <div className="mb-3">
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={() => handlePrevisualizarTicket(rutaElegidaId, fechaElegida, previewRuta.estado_general === "EN_TRANSITO")}
                      disabled={cargandoTicket}
                      size="sm"
                      variant="submit"
                    >
                      {cargandoTicket ? <Loader2 size={14} className="animate-spin mr-1.5" /> : <FileText size={14} className="mr-1.5" />}
                      Ver ticket
                    </Button>
                    {previewRuta.estado_general === "EN_TRANSITO" && (
                      <Button
                        onClick={() => { setTrasladoAbierto(v => !v); setTrasladoError(null); }}
                        size="sm"
                        variant="alert"
                      >
                        <Truck size={14} className="mr-1.5" />
                        Trasladar Envío
                      </Button>
                    )}
                    <Button
                      onClick={() => handlePrevisualizarResumenRuta(rutaElegidaId, fechaElegida)}
                      disabled={cargandoResumenRuta}
                      size="sm"
                      variant="outline"
                    >
                      {cargandoResumenRuta ? <Loader2 size={14} className="animate-spin mr-1.5" /> : <FileText size={14} className="mr-1.5" />}
                      Resumen de ruta
                    </Button>
                  </div>
                  {errorTicket && <p className="text-xs text-red-600 mt-1.5">{errorTicket}</p>}
                  {errorResumenRuta && <p className="text-xs text-red-600 mt-1.5">{errorResumenRuta}</p>}

                  {trasladoAbierto && previewRuta.estado_general === "EN_TRANSITO" && (
                    <div className="mt-3 p-3 border border-yellow-600 rounded-lg bg-amber-50/50 space-y-2">
                      <p className="text-xs font-medium text-amber-700">
                        Cambia el piloto/camión de este envío en tránsito, sin alterar nada más.
                      </p>
                      <p className="text-xs text-amber-800 bg-amber-100/70 border border-amber-200 rounded-md px-2.5 py-1.5 flex items-start gap-1.5">
                        <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                        Es el mismo camión de la ruta: el cambio aplica a todos los pedidos de esta ruta y fecha, tanto los pedidos
                        normales como los pedidos especiales.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <div className="flex-1 min-w-0">
                          <SelectBuscable
                            grupos={gruposPilotos(pilotos, { sede: sedeDespacho, mapa: mapaSedes, tomados: new Set(), valorActual: trasladoPilotoId })}
                            value={trasladoPilotoId}
                            onChange={setTrasladoPilotoId}
                            placeholder="Seleccionar piloto…"
                            placeholderBusqueda="Buscar piloto…"
                            mensajeVacio="No hay pilotos con ese nombre"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <SelectBuscable
                            grupos={gruposCamiones(camiones, { sede: sedeDespacho, mapa: mapaSedes, tomados: new Set(), valorActual: trasladoCamionId })}
                            value={trasladoCamionId}
                            onChange={setTrasladoCamionId}
                            placeholder="Seleccionar camión…"
                            placeholderBusqueda="Buscar placa…"
                            mensajeVacio="No hay camiones con esa placa"
                          />
                        </div>
                      </div>
                      {trasladoError && <p className="text-xs text-red-600">{trasladoError}</p>}
                      <div className="flex items-center gap-2">
                        <Button
                          onClick={handleTrasladarPiloto}
                          disabled={trasladoGuardando || !trasladoPilotoId || !trasladoCamionId}
                          size="sm"
                          variant="submit"
                        >
                          {trasladoGuardando ? <Loader2 size={13} className="animate-spin mr-1" /> : <Check size={13} className="mr-1" />}
                          Guardar traslado
                        </Button>
                        <Button onClick={() => setTrasladoAbierto(false)} disabled={trasladoGuardando} variant="cancel" size="sm">
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
              {ESTADOS_CON_QR.includes(previewRuta.estado_general) && (
                <div className="mb-3">
                  <Button
                    onClick={() => handlePrevisualizarQr(rutaElegidaId, fechaElegida)}
                    disabled={cargandoQr}
                    size="sm"
                    variant="outline"
                  >
                    {cargandoQr ? <Loader2 size={14} className="animate-spin mr-1.5" /> : <QrCode size={14} className="mr-1.5" />}
                    Generar QRs
                  </Button>
                  {errorQr && <p className="text-xs text-red-600 mt-1.5">{errorQr}</p>}
                </div>
              )}
              <div className="space-y-2">
                {previewRuta.tiendas.map(tienda => (
                  <StoreCard key={tienda.pedido_id} tienda={tienda} onCambiarFecha={setPedidoCambioFecha} onCancelar={setPedidoCancelacion} onRechazarCliente={setClienteRechazo} />
                ))}
              </div>
            </div>
          )}

          {errorIniciar && (
            <p className="text-xs text-red-600 mb-3 flex items-center gap-1"><AlertCircle size={12} /> {errorIniciar}</p>
          )}

          <Button
            onClick={handleIniciar}
            disabled={iniciando || !busquedaRealizada || !previewRuta || previewRuta.tiendas.length === 0 || previewRuta.estado_general === "EN_TRANSITO"}
            className="bg-[#2183AE] text-white hover:bg-[#1a6a8f]"
            size="sm"
          >
            {iniciando ? <Loader2 size={14} className="animate-spin mr-1.5" /> : <Lock size={14} className="mr-1.5" />}
            Iniciar validación
          </Button>

          {rutasDisponibles.length === 0 && (
            <p className="text-xs text-gray-400 mt-3">No hay rutas configuradas para este muelle todavía — pídele a un administrador que las cree en el maestro de rutas.</p>
          )}
        </div>
      ) : (
        // ------------------------------------------------------------
        // Con candado activo: trabajando la ruta
        // ------------------------------------------------------------
        <>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2 flex-1">
              <Lock size={15} className="text-[#2183AE] shrink-0" />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm text-gray-800 font-medium">{rutaActual?.nombre_ruta || "Ruta"}</p>
                  {pedidoRuta?.estado_general && <EstadoPedidoBadge estado={pedidoRuta.estado_general} />}
                  {pedidoRuta?.sap_docnum && (
                    <span className="text-xs text-gray-400">Doc. SAP: <span className="text-gray-600 font-medium">{pedidoRuta.sap_docnum}</span></span>
                  )}
                </div>
                <p className="text-xs text-gray-400">Fecha requerida: {candado.fecha}</p>
              </div>
            </div>
            <Button onClick={handleLiberar}
            disabled={liberando}
            variant="cancel"
            size="sm"
            className="border-gray-900 bg-gray-900 text-white hover:bg-white"
            >
              {liberando ? <Loader2 size={13} className="animate-spin mr-1.5" /> : <Unlock size={13} className="mr-1.5" />}
              Liberar ruta
            </Button>
          </div>

          {pedidoRuta && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-4 overflow-hidden">
              <TransporteSection
                ruta={pedidoRuta}
                fecha={candado.fecha}
                puedeEditar={puedeEditarTransporte}
                camiones={camiones}
                pilotos={pilotos}
                asignacionesDelDia={asignacionesDelDia}
                sede={{ whs_code_origen: muelle.whs_code_origen, nombre: muelle.nombre_muelle || muelle.whs_code_origen }}
                mapaSedes={mapaSedes}
                onAsignado={handleAsignado}
              />
            </div>
          )}

          {loadingPedidos && (
            <div className="flex justify-center py-10"><Loader2 size={24} className="animate-spin text-[#2183AE]" /></div>
          )}

          {errorPedidos && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-2.5 mb-4">
              <AlertCircle size={16} className="text-red-500 shrink-0" />
              <p className="text-sm text-red-700">{errorPedidos}</p>
            </div>
          )}

          {!loadingPedidos && !errorPedidos && !pedidoRuta && (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <Truck size={24} className="text-gray-300 mb-2" />
              <p className="text-sm text-gray-400">No hay pedidos de pollo para esta ruta en esta fecha.</p>
            </div>
          )}

          {!loadingPedidos && pedidoRuta && (
            <>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex items-center gap-2 flex-1">
                  <Scale size={16} className="text-[#2183AE] shrink-0" />
                  {!stockComparativo ? (
                    <p className="text-sm text-gray-500">Calcula el total solicitado vs. el stock disponible en SAP.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {(() => {
                        const conteo = { ok: 0, parcial: 0, sin_stock: 0, no_encontrado: 0 };
                        stockComparativo.forEach(i => { conteo[estadoItemStock(i)]++; });
                        return (
                          <>
                            {conteo.ok > 0 && <span className="flex items-center gap-1 text-xs bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full"><CheckCircle2 size={11} /> {conteo.ok} cubiertos</span>}
                            {conteo.parcial > 0 && <span className="flex items-center gap-1 text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full"><AlertTriangle size={11} /> {conteo.parcial} parciales</span>}
                            {conteo.sin_stock > 0 && <span className="flex items-center gap-1 text-xs bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-full"><XCircle size={11} /> {conteo.sin_stock} sin stock</span>}
                            {conteo.no_encontrado > 0 && <span className="flex items-center gap-1 text-xs bg-gray-100 text-gray-500 border border-gray-200 px-2 py-0.5 rounded-full"><AlertCircle size={11} /> {conteo.no_encontrado} no en SAP</span>}
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>
                {stockError && <p className="text-xs text-red-600">{stockError}</p>}
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    onClick={stockComparativo ? () => setShowStockModal(true) : handleCalcularStock}
                    disabled={loadingStock}
                    size="sm"
                    variant="submit"
                  >
                    {loadingStock ? <Loader2 size={14} className="animate-spin mr-1.5" /> : <Scale size={14} className="mr-1.5" />}
                    {stockComparativo ? "Ver comparativo" : "Calcular stock"}
                  </Button>
                  {stockComparativo && (
                    <Button
                      onClick={asignacionFifo ? () => setShowFifoModal(true) : handleAbrirAsignacionFifo}
                      size="sm"
                      variant="outline"
                      className="border-[#2183AE] text-[#2183AE] hover:bg-[#2183AE]/10"
                    >
                      <ListOrdered size={14} className="mr-1.5" />
                      {asignacionFifo ? "Ver asignación" : "Asignar (FIFO)"}
                    </Button>
                  )}
                  {pedidoRuta?.estado_general === "VALIDADO" && (
                    <Button
                      onClick={handleEnviarTransferencia}
                      disabled={enviandoSap || !pedidoRuta.camion_id || !pedidoRuta.piloto_id}
                      size="sm"
                      variant="success"
                    >
                      {enviandoSap ? <Loader2 size={14} className="animate-spin mr-1.5" /> : <Send size={14} className="mr-1.5" />}
                      Enviar a SAP
                    </Button>
                  )}
                  {pedidoRuta && pedidoRuta.estado_general !== "RECIBIDO" && (
                    <Button
                      onClick={() => handlePrevisualizarResumenRuta(candado?.ruta_id || rutaElegidaId, candado?.fecha || fechaElegida)}
                      disabled={cargandoResumenRuta}
                      size="sm"
                      variant="outline"
                    >
                      {cargandoResumenRuta ? <Loader2 size={14} className="animate-spin mr-1.5" /> : <FileText size={14} className="mr-1.5" />}
                      Resumen de ruta
                    </Button>
                  )}
                  {pedidoRuta && ESTADOS_CON_QR.includes(pedidoRuta.estado_general) && (
                    <Button
                      onClick={() => handlePrevisualizarQr(candado?.ruta_id || rutaElegidaId, candado?.fecha || fechaElegida)}
                      disabled={cargandoQr}
                      size="sm"
                      variant="outline"
                    >
                      {cargandoQr ? <Loader2 size={14} className="animate-spin mr-1.5" /> : <QrCode size={14} className="mr-1.5" />}
                      Generar QRs
                    </Button>
                  )}
                </div>
              </div>

              {errorResumenRuta && (
                <p className="text-xs text-red-600 mb-4 flex items-center gap-1"><AlertCircle size={12} /> {errorResumenRuta}</p>
              )}

              {errorQr && (
                <p className="text-xs text-red-600 mb-4 flex items-center gap-1"><AlertCircle size={12} /> {errorQr}</p>
              )}

              {pedidoRuta?.estado_general === "VALIDADO" && (!pedidoRuta.camion_id || !pedidoRuta.piloto_id) && (
                <p className="text-xs text-amber-600 mb-4 flex items-center gap-1">
                  <AlertTriangle size={12} /> Asigna piloto y camión a esta ruta antes de poder enviarla a SAP.
                </p>
              )}

              {errorEnviarSap && (
                <p className="text-xs text-red-600 mb-4 flex items-center gap-1"><AlertCircle size={12} /> {errorEnviarSap}</p>
              )}

              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4">
                <p className="text-xs text-gray-400 mb-3">{textoConteo(pedidoRuta.tiendas)}</p>
                <div className="space-y-2.5">
                  {pedidoRuta.tiendas.map(tienda => (
                    <StoreCard key={tienda.pedido_id} tienda={tienda} onCambiarFecha={setPedidoCambioFecha} onCancelar={setPedidoCancelacion} onRechazarCliente={setClienteRechazo} />
                  ))}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {showStockModal && stockComparativo && (
        <ComparativoStockModal comparativo={stockComparativo} fecha={candado?.fecha || ""} onClose={() => setShowStockModal(false)} />
      )}

      <CambiarFechaPedidoModal
        pedido={pedidoCambioFecha}
        onClose={() => setPedidoCambioFecha(null)}
        onActualizado={handleRecargarTrasCambioFecha}
      />

      <CancelarPedidoModal
        pedido={pedidoCancelacion}
        onClose={() => setPedidoCancelacion(null)}
        onCancelado={handleRecargarTrasCambioFecha}
      />

      {clienteRechazo && (
        <RechazarClienteModal
          pedido={{
            id: clienteRechazo.pedido_id,
            serie: (clienteRechazo as ClienteRutaArtesano).serie,
            numero_pedido: clienteRechazo.numero_pedido,
            cliente_nombre: clienteRechazo.nombre_tienda ?? "",
          }}
          rechazar={rechazarPedidoRutaArtesano}
          onClose={() => setClienteRechazo(null)}
          onRechazado={() => {
            setClienteRechazo(null);
            handleRecargarTrasCambioFecha();
          }}
        />
      )}

      {showFifoModal && asignacionFifo && (
        <AsignacionFifoModal
          grupos={asignacionFifo}
          fecha={candado?.fecha || ""}
          guardando={guardandoAsignacion}
          error={errorGuardarAsignacion}
          onClose={() => setShowFifoModal(false)}
          onCambiarCantidad={handleCambiarCantidadAsignada}
          onGuardar={handleGuardarAsignacionFifo}
        />
      )}

      {showTicketModal && ticketUrl && (
        <TicketPreviewModal
          ticketUrl={ticketUrl}
          puedeFirmar={ticketPuedeFirmar}
          firmando={firmandoTicket}
          firmado={ticketFirmado}
          error={errorFirmarTicket}
          onClose={handleCerrarTicketModal}
          onFirmar={handleFirmarTicket}
        />
      )}

      {showResumenRutaModal && resumenRutaUrl && (
        <ResumenRutaPreviewModal url={resumenRutaUrl} onClose={handleCerrarResumenRutaModal} />
      )}

      {showQrModal && qrUrl && (
        <ResumenRutaPreviewModal url={qrUrl} onClose={handleCerrarQrModal} titulo="Códigos QR de pedidos" />
      )}

      {showParametrosReporte && (
        <ReporteParametrosModal
          tipoPedido="POLLO"
          fecha={fechaElegida}
          mostrarDivision
          mostrarTipos
          cargando={cargandoReporte}
          error={errorReporte}
          onGenerar={handleGenerarReporte}
          onClose={() => setShowParametrosReporte(false)}
        />
      )}

      {showFormatoEnTransito && (
        <FormatoReporteModal
          titulo="Pedidos en tránsito — Pollo"
          cargando={cargandoEnTransito}
          error={errorEnTransito}
          onElegir={handleGenerarReporteEnTransito}
          onClose={() => setShowFormatoEnTransito(false)}
        />
      )}

      {showReporteModal && reporteUrl && (
        <ResumenRutaPreviewModal url={reporteUrl} onClose={handleCerrarReporteModal} titulo={reporteTitulo} />
      )}
    </div>
  );
}

// Decide, según el nivel_permiso del usuario para este menú (PedidosPolloView
// en config.tbl_menu_rol), si se muestra el panel operativo completo
// (candados, transporte, stock, envío a SAP) o la pantalla de solo lectura.
// Por defecto (sin fila en tbl_menu_rol, o si falla la consulta) se asume
// 'escritura' — el comportamiento de siempre no cambia para nadie.
export function PedidosPolloView() {
  const [nivelPermiso, setNivelPermiso] = useState<NivelPermisoMenu>("escritura");
  const [cargandoPermiso, setCargandoPermiso] = useState(true);

  useEffect(() => {
    getAllMenus()
      .then((menus) => {
        const propio = menus.find((m) => m.nombre_menu === "PedidosPolloView");
        setNivelPermiso(propio?.nivel_permiso || "escritura");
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

  if (nivelPermiso === "lectura" || nivelPermiso === "lectura_division") {
    return <PedidosPolloLecturaView nivelPermiso={nivelPermiso} />;
  }

  return <PedidosPolloViewCompleta />;
}