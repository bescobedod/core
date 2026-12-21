import * as Icons from "lucide-react";
import type { LucideIcon } from "lucide-react";

/**
 * Relación entre el nombre del componente guardado en la tabla de menús (nombre_menu)
 * y la vista de Core a la que lleva. La usan HomeView y el menú lateral.
 */
export const VIEW_MAP: Record<string, string> = {
  PedidosPolloView: "pedidos",
  PendingOrdersView: "gestionar-pedidos",
  HomeView: "home",
  PurchaseRequestView: "compras",
  FixedAssetsAllocationView: "asignacion-af",
  PurchasesView: "solicitudes",
  AcquisitionStrategiesView: "estrategias",
  DepartmentsView: "departamentos",
  ExternalPersonnelView: "personal",
  OrderListView: "ordenes-compra",
  TruckInspectionHistoryView: "inspecciones-camiones",
  RoutesPolloView: "rutas-pollo",
  RoutesInsumoView: "rutas-insumo",
  PedidosInsumosView: "pedidos-insumo",
  FixedAssetsView: "pedidos-af",
  GruposArticulosInsumosView: "grupos-articulos-insumos",
  CamionesEnRutaPolloView: "camiones-en-ruta-pollo",
  CamionesEnRutaInsumoView: "camiones-en-ruta-insumos",
  NotificacionDestinatariosView: "destinatarios-notificacion",
  PilotoClienteSapPolloView: "piloto-cliente-sap-pollo",
  PilotoClienteSapInsumoView: "piloto-cliente-sap-insumos",
  MenuPermisosView: "menu-permisos",
  UsuarioMuellePolloView: "usuario-muelle-pollo",
  SedeTransporteView: "sede-transporte",
  PedidosPolloLecturaView: "reporte-pedidos-pollo",
  PedidosInsumoLecturaView: "reporte-pedidos-insumo",
  VisitasView: "visitas",
  MarcajeView: "marcaje",
  AutorizarPedidosEspecialesView: "autorizar-pedidos-especiales",
  PedidosEspecialesView: "pedidos-especiales",
  PedidosArtesanoView: "pedidos-artesano",
  AvicolaPedidosArtesanoView: "rastro-pedidos-artesano",
};

/**
 * Vistas de detalle que pertenecen a un módulo: en el menú lateral se marca el módulo padre.
 * Hoy en Core ninguna vista de detalle es una ruta propia de page.tsx (los detalles se
 * muestran dentro de su vista padre); se agregan aquí cuando existan, p. ej. "pedido-detalle": "pedidos".
 */
export const VISTA_PADRE: Record<string, string> = {};

/** Ícono de lucide-react por su nombre (columna icono de la tabla de menús); Circle si no existe. */
export function getMenuIcon(name: string): LucideIcon {
  if (name && name in Icons) {
    return (Icons as unknown as Record<string, LucideIcon>)[name];
  }
  return Icons.Circle;
}
