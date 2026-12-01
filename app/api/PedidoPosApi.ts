import { PedidosPosResponse, PedidosPosInsumosResponse, TipoPedidoPos } from '../types/PedidoPosModel';
import { ComparativoStockPolloResponse } from '../types//StockModel';
import { authFetch } from '../utils/auth-fetch';

interface FiltrosPedidosPos {
    codigo_bodega?: string;
    codigo_tienda?: string;
    ruta_id?: string;
    fecha_requerida?: string;
}

// Overload: pedir 'INSUMOS' devuelve la forma fusionada (insumos + activo
// fijo por tienda); pedir 'POLLO' devuelve la forma original sin fusionar.
export async function getPedidosPos(
    tipoPedido: 'INSUMOS',
    filtros?: FiltrosPedidosPos
): Promise<PedidosPosInsumosResponse>;
export async function getPedidosPos(
    tipoPedido: 'POLLO',
    filtros?: FiltrosPedidosPos
): Promise<PedidosPosResponse>;
export async function getPedidosPos(
    tipoPedido: TipoPedidoPos,
    filtros: FiltrosPedidosPos = {}
): Promise<PedidosPosResponse | PedidosPosInsumosResponse> {
    const paramsObj: Record<string, string> = { tipo_pedido: tipoPedido };

    if (filtros.codigo_bodega) paramsObj.codigo_bodega = filtros.codigo_bodega;
    if (filtros.codigo_tienda) paramsObj.codigo_tienda = filtros.codigo_tienda;
    if (filtros.ruta_id) paramsObj.ruta_id = filtros.ruta_id;
    if (filtros.fecha_requerida) paramsObj.fecha_requerida = filtros.fecha_requerida;

    const params = new URLSearchParams(paramsObj);

    const response = await authFetch(`/pedido/getPedidosPos?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error desconocido en el servidor al obtener los pedidos POS");
    }

    return response.json();
}

// Igual que getPedidosPos, pero filtrado en el backend por división (usa
// dbo.tTienda.StoreNumberSimphony para saber qué tiendas pertenecen a esa
// división) en vez de traer todo el día y filtrar en el frontend. La usan
// las vistas de solo lectura (PedidosLecturaBase).
export async function getPedidosPorDivision(
    tipoPedido: 'INSUMOS',
    fechaRequerida: string,
    division: '1' | '2'
): Promise<PedidosPosInsumosResponse>;
export async function getPedidosPorDivision(
    tipoPedido: 'POLLO',
    fechaRequerida: string,
    division: '1' | '2'
): Promise<PedidosPosResponse>;
export async function getPedidosPorDivision(
    tipoPedido: TipoPedidoPos,
    fechaRequerida: string,
    division: '1' | '2'
): Promise<PedidosPosResponse | PedidosPosInsumosResponse> {
    const params = new URLSearchParams({
        tipo_pedido: tipoPedido,
        fecha_requerida: fechaRequerida,
        division,
    });

    const response = await authFetch(`/pedido/getPedidosPorDivision?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al obtener los pedidos por división");
    }

    return response.json();
}

export interface CrearPedidoActivoFijoPayload {
    id_tienda: number;
    codigo_tienda: string;
    nombre_tienda: string;
    codigo_empresa: string;
    fecha_requerida: string;
    items: {
        codigo_articulo: string;
        nombre_articulo: string;
        unidad_medida: string;
        cantidad: number;
    }[];
}

export interface CrearPedidoActivoFijoResponse {
    success: boolean;
    id_pedido: string;
    numero_pedido: string;
    estado: string;
}

export async function crearPedidoActivoFijo(payload: CrearPedidoActivoFijoPayload): Promise<CrearPedidoActivoFijoResponse> {
    const response = await authFetch(`/pedido/crearPedidoActivoFijo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.details || data.error || "Error al crear el pedido de activo fijo");
    }
    return data;
}

export interface PedidoActivoFijoItemApi {
    id: string;
    codigo_producto: string;
    descripcion_producto: string;
    unidad_medida: string;
    cantidad_solicitada: string;
    cantidad_asignada: string;
    cantidad_recibida: string | null;
    estado_linea: string;
}

export interface PedidoActivoFijoApi {
    pedido_id: string;
    numero_pedido: string;
    codigo_tienda: string;
    nombre_tienda: string;
    fecha_pedido: string;
    fecha_requerida: string;
    estado: string;
    items: PedidoActivoFijoItemApi[];
}

export interface BuscarPedidosActivoFijoResponse {
    success: boolean;
    data: PedidoActivoFijoApi[];
    pagination: {
        page: number;
        pageSize: number;
        total: number;
        totalPages: number;
    };
}

export interface BuscarPedidosActivoFijoFiltros {
    id_tienda?: string | number;
    codigo_tienda: string;
    fecha?: string;
    fecha_inicio?: string;
    fecha_fin?: string;
    page?: number;
    pageSize?: number;
}

export async function buscarPedidosActivoFijo(filtros: BuscarPedidosActivoFijoFiltros): Promise<BuscarPedidosActivoFijoResponse> {
    const paramsObj: Record<string, string> = { codigo_tienda: filtros.codigo_tienda };

    if (filtros.id_tienda) paramsObj.id_tienda = String(filtros.id_tienda);
    if (filtros.fecha) paramsObj.fecha = filtros.fecha;
    if (filtros.fecha_inicio) paramsObj.fecha_inicio = filtros.fecha_inicio;
    if (filtros.fecha_fin) paramsObj.fecha_fin = filtros.fecha_fin;
    if (filtros.page) paramsObj.page = String(filtros.page);
    if (filtros.pageSize) paramsObj.pageSize = String(filtros.pageSize);

    const params = new URLSearchParams(paramsObj);
    const response = await authFetch(`/pedido/buscarPedidosActivoFijo?${params.toString()}`);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.details || data.error || "Error al buscar los pedidos de activo fijo");
    }
    return data;
}

export async function getComparativoStockPollo(fecha: string, rutaId: string): Promise<ComparativoStockPolloResponse> {
    const params = new URLSearchParams({ fecha, ruta_id: rutaId });
    const response = await authFetch(`/pedido/getComparativoStockPollo?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al obtener el comparativo de stock");
    }
    return response.json();
}

export async function getComparativoStockInsumos(fecha: string, rutaId: string): Promise<ComparativoStockPolloResponse> {
    const params = new URLSearchParams({ fecha, ruta_id: rutaId });
    const response = await authFetch(`/pedido/getComparativoStockInsumos?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al obtener el comparativo de stock");
    }
    return response.json();
}

export interface EnviarTransferenciaResponse {
    success: boolean;
    sap_docentry: number;
    sap_docnum: number;
    pedidos_actualizados: number;
}

export async function enviarTransferenciaPollo(rutaId: string, fecha: string): Promise<EnviarTransferenciaResponse> {
    const response = await authFetch(`/pedido/enviarTransferenciaPollo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ruta_id: rutaId, fecha })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.details || data.error || "Error al enviar la transferencia a SAP");
    }
    return data;
}

export async function enviarTransferenciaInsumos(rutaId: string, fecha: string): Promise<EnviarTransferenciaResponse> {
    const response = await authFetch(`/pedido/enviarTransferenciaInsumos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ruta_id: rutaId, fecha })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.details || data.error || "Error al enviar la transferencia a SAP");
    }
    return data;
}

async function descargarBlobComoArchivo(response: Response, nombreArchivo: string): Promise<void> {
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreArchivo;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
}

export async function descargarTicketPollo(rutaId: string, fecha: string): Promise<void> {
    const params = new URLSearchParams({ ruta_id: rutaId, fecha });
    const response = await authFetch(`/pedido/generarTicketPollo?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al generar el ticket");
    }
    await descargarBlobComoArchivo(response, `ticket_pollo_${fecha}.pdf`);
}

export async function descargarTicketInsumos(rutaId: string, fecha: string): Promise<void> {
    const params = new URLSearchParams({ ruta_id: rutaId, fecha });
    const response = await authFetch(`/pedido/generarTicketInsumos?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al generar el ticket");
    }
    await descargarBlobComoArchivo(response, `ticket_insumos_${fecha}.pdf`);
}

export async function previsualizarTicketPollo(rutaId: string, fecha: string): Promise<string> {
    const params = new URLSearchParams({ ruta_id: rutaId, fecha });
    const response = await authFetch(`/pedido/generarTicketPollo?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al generar el ticket");
    }
    const blob = await response.blob();
    return window.URL.createObjectURL(blob);
}

export async function previsualizarTicketInsumos(rutaId: string, fecha: string): Promise<string> {
    const params = new URLSearchParams({ ruta_id: rutaId, fecha });
    const response = await authFetch(`/pedido/generarTicketInsumos?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al generar el ticket");
    }
    const blob = await response.blob();
    return window.URL.createObjectURL(blob);
}

export async function previsualizarResumenRutaInsumos(rutaId: string, fecha: string): Promise<string> {
    const params = new URLSearchParams({ ruta_id: rutaId, fecha });
    const response = await authFetch(`/pedido/generarResumenRutaInsumos?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al generar el resumen de ruta");
    }
    const blob = await response.blob();
    return window.URL.createObjectURL(blob);
}

// incluirClientes: suma las columnas de los clientes externos de pollo artesano de la misma ruta.
export async function previsualizarResumenRutaPollo(rutaId: string, fecha: string, incluirClientes = false): Promise<string> {
    const params = new URLSearchParams({ ruta_id: rutaId, fecha });
    if (incluirClientes) params.set('incluir_clientes', '1');
    const response = await authFetch(`/pedido/generarResumenRutaPollo?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al generar el resumen de ruta");
    }
    const blob = await response.blob();
    return window.URL.createObjectURL(blob);
}

export async function previsualizarQrsRutaPollo(rutaId: string, fecha: string, incluirClientes = false): Promise<string> {
    const params = new URLSearchParams({ ruta_id: rutaId, fecha });
    if (incluirClientes) params.set('incluir_clientes', '1');
    const response = await authFetch(`/pedido/generarQrsRutaPollo?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al generar los códigos QR");
    }
    const blob = await response.blob();
    return window.URL.createObjectURL(blob);
}

export async function previsualizarQrsRutaInsumos(rutaId: string, fecha: string): Promise<string> {
    const params = new URLSearchParams({ ruta_id: rutaId, fecha });
    const response = await authFetch(`/pedido/generarQrsRutaInsumos?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al generar los códigos QR");
    }
    const blob = await response.blob();
    return window.URL.createObjectURL(blob);
}

// Reporte de TODAS las rutas de la fecha, sin importar el estado ni si ya
// se procesó algo — solo el detalle de lo que pide cada tienda, agrupado
// por ruta, sin QR. Se puede generar en cualquier momento.
// '1,2' = las dos divisiones. muelles vacío/omitido = todos los muelles
// (incluye pedidos aún sin ruta); solo aplica a Pollo.
export type DivisionReporte = '1' | '2' | '1,2';

// Reportes de la vista de insumos: INSUMOS (insumos + activo fijo) o VERDURA.
// Nunca se mezclan; sin categoría el backend asume INSUMOS.
export type CategoriaReporteInsumos = 'INSUMOS' | 'VERDURA';

const PREFIJO_CATEGORIA: Record<CategoriaReporteInsumos, string> = {
    INSUMOS: 'insumos',
    VERDURA: 'verduras',
};

export interface OpcionesReporteDetalle {
    division?: DivisionReporte;
    categoria?: CategoriaReporteInsumos;
    muelles?: string[];
    // Búsqueda avanzada. `fecha` es el inicio; fechaHasta (si es posterior)
    // genera el reporte por rango, distinto al de una sola fecha. productos
    // vacío/omitido = todos.
    fechaHasta?: string;
    productos?: string[];
    // Pollo: incluye los pedidos de clientes externos (pollo artesano) junto a los de tienda.
    incluirClientes?: boolean;
    // Pollo: incluye los pedidos especiales (vendor PE AVICOLA). incluirTiendas = false los deja fuera a las tiendas.
    incluirEspeciales?: boolean;
    incluirTiendas?: boolean;
}

export interface ProductoReporte {
    codigo_producto: string;
    descripcion_producto: string;
    unidad_medida: string | null;
}

// Productos que han aparecido en pedidos de ese tipo (INSUMOS incluye Activo
// Fijo; VERDURA solo verduras), para elegir cuáles incluir en la búsqueda
// avanzada del reporte. incluirClientes suma los productos de clientes externos (pollo artesano).
export async function getProductosReporte(tipoPedido: 'POLLO' | 'INSUMOS' | 'VERDURA', incluirClientes = false): Promise<ProductoReporte[]> {
    const params = new URLSearchParams({ tipo_pedido: tipoPedido });
    if (incluirClientes) params.set('incluir_clientes', '1');
    const response = await authFetch(`/pedido/getProductosReporte?${params.toString()}`);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.details || data.error || "Error al obtener los productos");
    }
    return data.productos;
}

export async function previsualizarReporteDetallePollo(fecha: string, opciones: OpcionesReporteDetalle = {}): Promise<string> {
    const params = paramsReporteDetalle(fecha, opciones);
    const response = await authFetch(`/pedido/generarReporteDetallePollo?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al generar el reporte");
    }
    const blob = await response.blob();
    return window.URL.createObjectURL(blob);
}

export async function previsualizarReporteDetalleInsumos(fecha: string, opciones: Omit<OpcionesReporteDetalle, 'muelles'> = {}): Promise<string> {
    const params = paramsReporteDetalle(fecha, opciones);
    const response = await authFetch(`/pedido/generarReporteDetalleInsumos?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al generar el reporte");
    }
    const blob = await response.blob();
    return window.URL.createObjectURL(blob);
}

// Pedidos EN_TRANSITO (aún sin entregar) de cualquier fecha, por división.
// Sin `division` trae las dos divisiones, cada una en su sección; con una
// sola (usuarios lectura_division) solo esa.
async function descargarReporteEnTransito(ruta: string, division?: '1' | '2', categoria?: CategoriaReporteInsumos, incluirClientes = false, incluirEspeciales = false): Promise<string> {
    const params = new URLSearchParams();
    if (division) params.set('division', division);
    if (categoria) params.set('categoria', categoria);
    if (incluirClientes) params.set('incluir_clientes', '1');
    if (incluirEspeciales) params.set('incluir_especiales', '1');

    const response = await authFetch(`${ruta}?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al generar el reporte de pedidos en tránsito");
    }
    const blob = await response.blob();
    return window.URL.createObjectURL(blob);
}

// incluirEspeciales: los pedidos especiales en tránsito van con las tiendas de su división, rotulados.
export function previsualizarReporteEnTransitoPollo(division?: '1' | '2', incluirClientes = false, incluirEspeciales = false): Promise<string> {
    return descargarReporteEnTransito('/pedido/generarReporteEnTransitoPollo', division, undefined, incluirClientes, incluirEspeciales);
}

export function previsualizarReporteEnTransitoInsumos(division?: '1' | '2', categoria: CategoriaReporteInsumos = 'INSUMOS'): Promise<string> {
    return descargarReporteEnTransito('/pedido/generarReporteEnTransitoInsumos', division, categoria);
}

// ---- Versión en Excel de los mismos reportes (misma información que el PDF) ----
// El nombre del archivo se arma aquí (no se lee de Content-Disposition porque
// el navegador no expone ese header en peticiones entre orígenes distintos).
export type FormatoReporte = 'pdf' | 'excel';

function guardarArchivo(blob: Blob, nombre: string) {
    const url = window.URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}

async function descargarExcel(ruta: string, params: URLSearchParams, nombre: string): Promise<void> {
    params.set('formato', 'excel');

    const response = await authFetch(`${ruta}?${params.toString()}`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Error al generar el Excel");
    }

    guardarArchivo(await response.blob(), nombre);
}

function paramsReporteDetalle(fecha: string, opciones: OpcionesReporteDetalle): URLSearchParams {
    const params = new URLSearchParams({ fecha });
    if (opciones.division) params.set('division', opciones.division);
    if (opciones.categoria) params.set('categoria', opciones.categoria);
    if (opciones.muelles && opciones.muelles.length > 0) params.set('muelles', opciones.muelles.join(','));
    if (opciones.fechaHasta) params.set('fecha_hasta', opciones.fechaHasta);
    if (opciones.productos && opciones.productos.length > 0) params.set('productos', opciones.productos.join(','));
    if (opciones.incluirClientes) params.set('incluir_clientes', '1');
    if (opciones.incluirEspeciales) params.set('incluir_especiales', '1');
    if (opciones.incluirTiendas === false) params.set('incluir_tiendas', '0');
    return params;
}

// Mismo criterio que el backend: el sufijo de rango solo va si el fin es
// posterior al inicio.
function sufijoRango(fecha: string, opciones: OpcionesReporteDetalle): string {
    return opciones.fechaHasta && opciones.fechaHasta > fecha ? `_a_${opciones.fechaHasta}` : '';
}

export function descargarExcelReporteDetallePollo(fecha: string, opciones: OpcionesReporteDetalle = {}): Promise<void> {
    return descargarExcel(
        '/pedido/generarReporteDetallePollo',
        paramsReporteDetalle(fecha, opciones),
        `detalle_pedidos_pollo_${fecha}${sufijoRango(fecha, opciones)}.xlsx`
    );
}

export function descargarExcelReporteDetalleInsumos(fecha: string, opciones: Omit<OpcionesReporteDetalle, 'muelles'> = {}): Promise<void> {
    return descargarExcel(
        '/pedido/generarReporteDetalleInsumos',
        paramsReporteDetalle(fecha, opciones),
        `detalle_pedidos_${PREFIJO_CATEGORIA[opciones.categoria ?? 'INSUMOS']}_${fecha}${sufijoRango(fecha, opciones)}.xlsx`
    );
}

export function descargarExcelReporteEnTransitoPollo(division?: '1' | '2', incluirClientes = false, incluirEspeciales = false): Promise<void> {
    const params = new URLSearchParams();
    if (division) params.set('division', division);
    if (incluirClientes) params.set('incluir_clientes', '1');
    if (incluirEspeciales) params.set('incluir_especiales', '1');
    return descargarExcel('/pedido/generarReporteEnTransitoPollo', params, 'pedidos_pollo_en_transito.xlsx');
}

export function descargarExcelReporteEnTransitoInsumos(division?: '1' | '2', categoria: CategoriaReporteInsumos = 'INSUMOS'): Promise<void> {
    const params = new URLSearchParams();
    if (division) params.set('division', division);
    params.set('categoria', categoria);
    return descargarExcel('/pedido/generarReporteEnTransitoInsumos', params, `pedidos_${PREFIJO_CATEGORIA[categoria]}_en_transito.xlsx`);
}

export interface FirmarTicketResponse {
    success: boolean;
    ticket_id: string;
    estado: string;
}

export async function firmarTicketPollo(rutaId: string, fecha: string): Promise<FirmarTicketResponse> {
    const response = await authFetch(`/pedido/firmarTicketPollo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ruta_id: rutaId, fecha })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.details || data.error || "Error al firmar el ticket");
    }
    return data;
}

export async function firmarTicketInsumos(rutaId: string, fecha: string): Promise<FirmarTicketResponse> {
    const response = await authFetch(`/pedido/firmarTicketInsumos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ruta_id: rutaId, fecha })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.details || data.error || "Error al firmar el ticket");
    }
    return data;
}
export interface CambiarFechaPedidoResponse {
    success: boolean;
    pedido_id: string;
    numero_pedido: string;
    fecha_anterior: string;
    fecha_requerida: string;
    estado: string;
    asignacion_reiniciada: boolean;
}

// Cambia la fecha de entrega de un pedido (cabecera y detalle).
export async function cambiarFechaRequeridaPedido(pedidoId: string, fechaRequerida: string): Promise<CambiarFechaPedidoResponse> {
    const response = await authFetch(`/pedido/cambiarFechaRequerida`, {
        method: 'POST',
        body: JSON.stringify({ pedido_id: pedidoId, fecha_requerida: fechaRequerida })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.details || data.error || "Error al cambiar la fecha de entrega");
    }
    return data;
}

// Cancela un pedido (pasa a CANCELADO; no se borra). El motivo es obligatorio.
export async function cancelarPedido(pedidoId: string, motivo: string): Promise<{ success: boolean; pedido_id: string; numero_pedido: string }> {
    const response = await authFetch(`/pedido/cancelarPedido`, {
        method: 'POST',
        body: JSON.stringify({ pedido_id: pedidoId, motivo })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.details || data.error || "Error al cancelar el pedido");
    }
    return data;
}
