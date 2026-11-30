import { authFetch } from "../utils/auth-fetch";
import { ComparativoStockItem } from "../types/StockModel";
import {
  ClienteAvicola,
  CrearClienteAvicolaPayload,
  CrearPedidoArtesanoPayload,
  EditarPedidoArtesanoPayload,
  DatosDeposito,
  FiltrosPedidosArtesano,
  FiltrosPedidosEspeciales,
  PaginaPedidos,
  PedidoArtesano,
  PedidoEspecial,
  PilotoArtesano,
  ProductoArtesano,
  ResumenRutaEspecial,
  RutaEspecial,
  StockArtesano,
  ClienteConPedidos,
} from "../types/PedidoEspecialModel";

async function leerRespuesta(response: Response, mensajePorDefecto: string) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.details || data.error || mensajePorDefecto);
  }

  return data;
}

async function enviar(ruta: string, cuerpo: object, mensajePorDefecto: string) {
  const response = await authFetch(ruta, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });

  return leerRespuesta(response, mensajePorDefecto);
}

// ---------------------------------------------------------------------------
// Pedidos especiales
// ---------------------------------------------------------------------------

async function accionPedidoEspecial(accion: string, cuerpo: object, mensajePorDefecto: string): Promise<PedidoEspecial> {
  return (await enviar(`/pedidoEspecial/${accion}`, cuerpo, mensajePorDefecto)).pedido;
}

// El backend decide qué pedidos puede ver el usuario (una asistente de
// división solo ve los de las tiendas de su división).
export async function getPedidosEspeciales(filtros: FiltrosPedidosEspeciales = {}): Promise<PaginaPedidos<PedidoEspecial>> {
  const params = new URLSearchParams();
  if (filtros.estados && filtros.estados.length > 0) params.set("estados", filtros.estados.join(","));
  if (filtros.fechaDesde) params.set("fecha_desde", filtros.fechaDesde);
  if (filtros.fechaHasta) params.set("fecha_hasta", filtros.fechaHasta);
  if (filtros.page) params.set("page", String(filtros.page));

  const response = await authFetch(`/pedidoEspecial/getPedidos?${params.toString()}`);
  const data = await leerRespuesta(response, "Error al obtener los pedidos especiales");

  return { pedidos: data.pedidos, paginacion: data.paginacion };
}

// items: cantidades que la asistente de avícola dejó al autorizar.
export function autorizarPedidoEspecial(
  id: string,
  items: { item_id: string; cantidad_solicitada: number }[]
): Promise<PedidoEspecial> {
  return accionPedidoEspecial("autorizar", { id, items }, "Error al autorizar el pedido");
}

export function rechazarPedidoEspecial(id: string, motivo: string): Promise<PedidoEspecial> {
  return accionPedidoEspecial("rechazar", { id, motivo }, "Error al rechazar el pedido");
}

// ---------------------------------------------------------------------------
// Integración en la ruta de Pedidos de Pollo (PedidosPolloIntegradoApi.ts).
// El envío a SAP, el ticket, el resumen de ruta y los QRs van con los de Pollo.
// ---------------------------------------------------------------------------

// Pedidos especiales de una ruta y fecha, con la forma de una ruta de Pollo.
// null si la ruta no tiene pedidos especiales esa fecha.
export async function getPedidosRutaEspecial(rutaId: string, fecha: string): Promise<RutaEspecial | null> {
  const params = new URLSearchParams({ ruta_id: rutaId, fecha_requerida: fecha });
  const response = await authFetch(`/pedidoEspecial/getPedidosRuta?${params.toString()}`);
  const data = await leerRespuesta(response, "Error al obtener los pedidos especiales de la ruta");

  return data.rutas[0] || null;
}

// Especiales de una fecha y división, agrupados por ruta (vista de solo lectura de Pollo).
// Con 'lectura_division' el backend usa siempre la división del usuario.
export async function getPedidosEspecialesPorDivision(fecha: string, division: string): Promise<RutaEspecial[]> {
  const params = new URLSearchParams({ fecha_requerida: fecha, division });
  const response = await authFetch(`/pedidoEspecial/getPedidosPorDivision?${params.toString()}`);

  return (await leerRespuesta(response, "Error al obtener los pedidos especiales")).rutas;
}

// Cuántos pedidos especiales tiene cada ruta ese día (para el selector de ruta).
export async function getResumenRutasEspecial(fecha: string): Promise<ResumenRutaEspecial[]> {
  const params = new URLSearchParams({ fecha });
  const response = await authFetch(`/pedidoEspecial/getResumenRutas?${params.toString()}`);

  return (await leerRespuesta(response, "Error al obtener el resumen de rutas")).rutas;
}

// Total solicitado vs. stock del muelle de la ruta (requiere el candado).
export async function getComparativoRutaEspecial(rutaId: string, fecha: string): Promise<ComparativoStockItem[]> {
  const params = new URLSearchParams({ ruta_id: rutaId, fecha });
  const response = await authFetch(`/pedidoEspecial/getComparativoRuta?${params.toString()}`);

  return (await leerRespuesta(response, "Error al calcular el stock")).comparativo;
}

export async function guardarAsignacionRutaEspecial(
  rutaId: string,
  fecha: string,
  asignaciones: { detalle_id: string; cantidad_asignada: number; ajustado_manual: boolean }[]
): Promise<{ pedidos_actualizados: number; lineas_actualizadas: number }> {
  return enviar(
    "/pedidoEspecial/guardarAsignacionRuta",
    { ruta_id: rutaId, fecha, asignaciones },
    "Error al guardar la asignación"
  );
}

// Cambiar fecha y cancelar (mismas reglas que en Pollo).
export function cambiarFechaPedidoEspecial(
  pedidoId: string,
  fecha: string
): Promise<{ numero_pedido: string; fecha_requerida: string; asignacion_reiniciada: boolean }> {
  return enviar("/pedidoEspecial/cambiarFecha", { pedido_id: pedidoId, fecha_requerida: fecha }, "Error al cambiar la fecha de entrega");
}

export function cancelarPedidoEspecial(pedidoId: string, motivo: string): Promise<{ numero_pedido: string }> {
  return enviar("/pedidoEspecial/cancelar", { pedido_id: pedidoId, motivo }, "Error al cancelar el pedido");
}

// Reportes (mismos de Pollo, solo especiales). PDF: URL de objeto para un iframe; Excel: se descarga.
export interface OpcionesReporteEspecial {
  division?: string;
  muelles?: string[];
  fechaHasta?: string;
  productos?: string[];
}

function paramsReporteEspecial(fecha: string | null, opciones: OpcionesReporteEspecial, formato: "pdf" | "excel"): URLSearchParams {
  const params = new URLSearchParams({ formato });
  if (fecha) params.set("fecha", fecha);
  if (opciones.division) params.set("division", opciones.division);
  if (opciones.muelles && opciones.muelles.length > 0) params.set("muelles", opciones.muelles.join(","));
  if (opciones.fechaHasta) params.set("fecha_hasta", opciones.fechaHasta);
  if (opciones.productos && opciones.productos.length > 0) params.set("productos", opciones.productos.join(","));
  return params;
}

async function reporteEspecial(ruta: string, params: URLSearchParams): Promise<Blob> {
  const response = await authFetch(`/pedidoEspecial/${ruta}?${params.toString()}`);

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.details || data.error || "Error al generar el reporte");
  }

  return response.blob();
}

function guardarArchivo(blob: Blob, nombre: string) {
  const url = window.URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}

export async function previsualizarReporteDetalleEspecial(fecha: string, opciones: OpcionesReporteEspecial = {}): Promise<string> {
  return window.URL.createObjectURL(await reporteEspecial("generarReporteDetalle", paramsReporteEspecial(fecha, opciones, "pdf")));
}

export async function descargarExcelReporteDetalleEspecial(fecha: string, opciones: OpcionesReporteEspecial = {}): Promise<void> {
  const rango = opciones.fechaHasta && opciones.fechaHasta > fecha ? `_a_${opciones.fechaHasta}` : "";
  guardarArchivo(
    await reporteEspecial("generarReporteDetalle", paramsReporteEspecial(fecha, opciones, "excel")),
    `detalle_pedidos_especiales_${fecha}${rango}.xlsx`
  );
}

export async function previsualizarReporteEnTransitoEspecial(division?: string): Promise<string> {
  return window.URL.createObjectURL(await reporteEspecial("generarReporteEnTransito", paramsReporteEspecial(null, { division }, "pdf")));
}

export async function descargarExcelReporteEnTransitoEspecial(division?: string): Promise<void> {
  guardarArchivo(
    await reporteEspecial("generarReporteEnTransito", paramsReporteEspecial(null, { division }, "excel")),
    "pedidos_especiales_en_transito.xlsx"
  );
}

// ---------------------------------------------------------------------------
// Pollo artesano
// ---------------------------------------------------------------------------

export async function getProductosArtesano(): Promise<ProductoArtesano[]> {
  const response = await authFetch("/pedidoArtesano/getProductos");

  return (await leerRespuesta(response, "Error al obtener los productos")).productos;
}

// Precio por código de producto para un cliente; null = el producto no tiene precio.
export async function getPreciosArtesano(clienteId: string): Promise<Record<string, number | null>> {
  const params = new URLSearchParams({ cliente_id: clienteId });
  const response = await authFetch(`/pedidoArtesano/getPrecios?${params.toString()}`);

  return (await leerRespuesta(response, "Error al obtener los precios")).precios;
}

export async function getClientesConPedidosArtesano(): Promise<ClienteConPedidos[]> {
  const response = await authFetch("/pedidoArtesano/getClientesPedidos");

  return (await leerRespuesta(response, "Error al obtener los clientes")).clientes;
}

export async function getPedidosArtesano(filtros: FiltrosPedidosArtesano = {}): Promise<PaginaPedidos<PedidoArtesano>> {
  const params = new URLSearchParams();
  if (filtros.clienteId) params.set("cliente_id", filtros.clienteId);
  if (filtros.estados && filtros.estados.length > 0) params.set("estado", filtros.estados.join(","));
  if (filtros.numero) params.set("numero", filtros.numero);
  if (filtros.fechaDesde) params.set("fecha_desde", filtros.fechaDesde);
  if (filtros.fechaHasta) params.set("fecha_hasta", filtros.fechaHasta);
  if (filtros.page) params.set("page", String(filtros.page));

  const response = await authFetch(`/pedidoArtesano/getPedidos?${params.toString()}`);
  const data = await leerRespuesta(response, "Error al obtener los pedidos de pollo artesano");

  return { pedidos: data.pedidos, paginacion: data.paginacion };
}

export async function buscarClientesAvicola(texto: string): Promise<ClienteAvicola[]> {
  const params = new URLSearchParams({ texto });
  const response = await authFetch(`/pedidoArtesano/buscarClientes?${params.toString()}`);

  return (await leerRespuesta(response, "Error al buscar los clientes")).clientes;
}

export async function crearClienteAvicola(payload: CrearClienteAvicolaPayload): Promise<ClienteAvicola> {
  return (await enviar("/pedidoArtesano/crearCliente", payload, "Error al crear el cliente")).cliente;
}

export async function crearPedidoArtesano(payload: CrearPedidoArtesanoPayload): Promise<PedidoArtesano> {
  return (await enviar("/pedidoArtesano/crearPedido", payload, "Error al crear el pedido")).pedido;
}

// Registra el pago de un pedido que estaba pendiente.
export async function completarPagoArtesano(
  id: string,
  condicionPago: "DEPOSITO" | "PLANILLA",
  deposito: DatosDeposito | null
): Promise<PedidoArtesano> {
  return (
    await enviar("/pedidoArtesano/completarPago", { id, condicion_pago: condicionPago, deposito }, "Error al completar el pago del pedido")
  ).pedido;
}

export async function registrarDepositoArtesano(id: string, deposito: DatosDeposito): Promise<PedidoArtesano> {
  return (await enviar("/pedidoArtesano/registrarDeposito", { id, deposito }, "Error al registrar el depósito")).pedido;
}

export async function editarDepositoArtesano(id: string, idDeposito: string, deposito: DatosDeposito): Promise<PedidoArtesano> {
  return (await enviar("/pedidoArtesano/editarDeposito", { id, id_deposito: idDeposito, deposito }, "Error al modificar el depósito")).pedido;
}

export async function eliminarDepositoArtesano(id: string, idDeposito: string): Promise<PedidoArtesano> {
  return (await enviar("/pedidoArtesano/eliminarDeposito", { id, id_deposito: idDeposito }, "Error al quitar el depósito")).pedido;
}

export async function editarPedidoArtesano(payload: EditarPedidoArtesanoPayload): Promise<PedidoArtesano> {
  return (await enviar("/pedidoArtesano/editarPedido", payload, "Error al modificar el pedido")).pedido;
}

// Rastro: pedidos CREADO (por cargar) o EN_TRANSITO, los de entrega más próxima primero.
export async function getPedidosPendientesArtesano(
  fechaDesde?: string,
  fechaHasta?: string,
  estado: "CREADO" | "EN_TRANSITO" = "CREADO"
): Promise<PedidoArtesano[]> {
  const params = new URLSearchParams({ estado });
  if (fechaDesde) params.set("fecha_desde", fechaDesde);
  if (fechaHasta) params.set("fecha_hasta", fechaHasta);

  const response = await authFetch(`/pedidoArtesano/getPendientes?${params.toString()}`);

  return (await leerRespuesta(response, "Error al obtener los pedidos")).pedidos;
}

// Stock de la bodega del artesano; lanza error si SAP no responde.
export async function getStockArtesano(): Promise<StockArtesano[]> {
  const response = await authFetch("/pedidoArtesano/getStock");

  return (await leerRespuesta(response, "Error al consultar el stock")).stock;
}

export async function rechazarPedidoArtesano(id: string, motivo: string): Promise<PedidoArtesano> {
  return (await enviar("/pedidoArtesano/rechazar", { id, motivo }, "Error al rechazar el pedido")).pedido;
}

// La asistente cancela un pedido que sigue CREADO.
export async function cancelarPedidoArtesano(id: string, motivo: string): Promise<PedidoArtesano> {
  return (await enviar("/pedidoArtesano/cancelar", { id, motivo }, "Error al cancelar el pedido")).pedido;
}

// Resultado de cargar o entregar: pedidos procesados y errores del resto.
export interface ResultadoLoteArtesano {
  pedidos: PedidoArtesano[];
  errores: string[];
}

function resultadoLote(data: { pedidos: PedidoArtesano[]; errores?: { mensaje: string }[] }): ResultadoLoteArtesano {
  return { pedidos: data.pedidos, errores: (data.errores ?? []).map((e) => e.mensaje) };
}

export async function getPilotosArtesano(): Promise<PilotoArtesano[]> {
  const response = await authFetch("/pedidoArtesano/getPilotos");

  return (await leerRespuesta(response, "Error al obtener los pilotos")).pilotos;
}

// Carga los pedidos CREADOS (incluye la autorización). Devuelve los cargados y los errores por ruta.
export async function cargarPedidosArtesano(
  ids: string[],
  codigoPiloto: number,
  ajustes: Record<string, { codigo_producto: string; cantidad: number }[]> = {},
  versiones: Record<string, string> = {}
): Promise<ResultadoLoteArtesano> {
  return resultadoLote(
    await enviar("/pedidoArtesano/cargar", { ids, codigo_piloto: codigoPiloto, ajustes, versiones }, "Error al cargar los pedidos")
  );
}

export async function cambiarPilotoArtesano(ids: string[], codigoPiloto: number): Promise<PedidoArtesano[]> {
  return (await enviar("/pedidoArtesano/cambiarPiloto", { ids, codigo_piloto: codigoPiloto }, "Error al cambiar el piloto")).pedidos;
}

// Descarga el PDF del envío y devuelve una URL local para mostrarlo (hay que
// liberarla con URL.revokeObjectURL cuando ya no se use).
// conCuadro: la versión de Pollo Artesano, que incluye el cuadro de cobro.
export async function getPdfEnviosArtesano(ids: string[], conCuadro = false): Promise<string> {
  const params = new URLSearchParams({ ids: ids.join(",") });
  if (conCuadro) params.set("cuadro", "1");
  const response = await authFetch(`/pedidoArtesano/pdf?${params.toString()}`);

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.details || data.error || "Error al generar el PDF del envío");
  }

  return window.URL.createObjectURL(await response.blob());
}

// Entrega los pedidos cargados (una entrega en SAP por pedido). Devuelve los entregados y los errores.
export async function entregarPedidosArtesano(ids: string[]): Promise<ResultadoLoteArtesano> {
  return resultadoLote(await enviar("/pedidoArtesano/entregar", { ids }, "Error al entregar los pedidos"));
}

// Foto (o PDF) de la hoja firmada; si ya había una, la reemplaza.
export async function subirEvidenciaArtesano(id: string, archivo: File): Promise<PedidoArtesano> {
  const formData = new FormData();
  formData.append("id", id);
  formData.append("foto", archivo);

  const response = await authFetch("/pedidoArtesano/subirEvidencia", { method: "POST", body: formData });

  return (await leerRespuesta(response, "Error al adjuntar la evidencia de entrega")).pedido;
}

// URL firmada (válida 1 hora) para ver la evidencia.
export async function getUrlEvidenciaArtesano(id: string): Promise<string> {
  const params = new URLSearchParams({ id });
  const response = await authFetch(`/pedidoArtesano/getEvidencia?${params.toString()}`);

  return (await leerRespuesta(response, "Error al obtener la evidencia de entrega")).url;
}

function paramsBusqueda(filtros: FiltrosPedidosArtesano): URLSearchParams {
  const params = new URLSearchParams();
  if (filtros.clienteId) params.set("cliente_id", filtros.clienteId);
  if (filtros.estados && filtros.estados.length > 0) params.set("estado", filtros.estados.join(","));
  if (filtros.numero) params.set("numero", filtros.numero);
  if (filtros.fechaDesde) params.set("fecha_desde", filtros.fechaDesde);
  if (filtros.fechaHasta) params.set("fecha_hasta", filtros.fechaHasta);

  return params;
}

async function descargarExcelArtesano(ruta: string, prefijoArchivo: string, filtros: FiltrosPedidosArtesano, errorPorDefecto: string): Promise<void> {
  const response = await authFetch(`${ruta}?${paramsBusqueda(filtros).toString()}`);

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.details || data.error || errorPorDefecto);
  }

  const url = window.URL.createObjectURL(await response.blob());
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = `${prefijoArchivo}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}

// Excel de los pedidos que cumplen los filtros de la búsqueda (una fila por producto).
export async function exportarPedidosArtesano(filtros: FiltrosPedidosArtesano = {}): Promise<void> {
  await descargarExcelArtesano("/pedidoArtesano/exportarPedidos", "pollo_artesano", filtros, "Error al exportar los pedidos");
}

// Excel con una hoja por cliente, con el formato del control de contabilidad.
export async function exportarPedidosArtesanoPorCliente(filtros: FiltrosPedidosArtesano = {}): Promise<void> {
  await descargarExcelArtesano("/pedidoArtesano/exportarPorCliente", "pollo_artesano_clientes", filtros, "Error al exportar el reporte por cliente");
}
